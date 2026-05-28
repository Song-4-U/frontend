"use client";

/**
 * 음색 기반 추천 요청 통합 훅.
 *
 * 흐름:
 *   idle
 *     → analyzing  (POST /recommendations/by-timbre)
 *     → result
 *     | error      (요청 실패 시)
 *     | idle       (사용자 취소 / 새 요청으로 대체)
 *
 * 책임:
 * - `lib/api.ts` 의 `getRecommendationsByTimbre` 만 호출 (직접 fetch 금지)
 * - zustand store(`useRecommendationStore`)와 동기화
 *   (phase, recommendations, timbreLabel, topK, error)
 * - 동시/연속 요청에 대한 stale-completion 가드
 *   (이전 in-flight 요청은 abort + 결과 폐기)
 * - 언마운트 시 in-flight 요청 abort
 * - 외부에서 전달한 AbortSignal로 추론 요청 취소 지원 (내부 컨트롤러와 결합)
 *
 * 사용 예:
 *   const { request, status, items } = useRecommendations();
 *   await request({ s3Key, timbreLabel: "warm" });
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, TimeoutError, getRecommendationsByTimbre } from "@/lib/api";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { TimbreLabel } from "@/lib/timbre";
import type {
  RecommendationItem,
  RecommendationsResponse,
} from "@/types/api";

export type RecommendationsStatus =
  | "idle"
  | "analyzing"
  | "result"
  | "error";

export interface RequestRecommendationsInput {
  s3Key: string;
  timbreLabel: TimbreLabel;
  /** 기본 10. 백엔드 합의 후 store/훅 양쪽에서 동기화 */
  topK?: number;
  /** 외부에서 요청을 중단할 수 있는 AbortSignal (옵션) */
  signal?: AbortSignal;
}

export interface UseRecommendationsResult {
  status: RecommendationsStatus;
  items: RecommendationItem[];
  errorCode: string | null;
  errorMessage: string | null;
  request: (
    input: RequestRecommendationsInput,
  ) => Promise<RecommendationsResponse | null>;
  /** 진행 중인 요청을 취소하고 로컬 + store 의 추천 슬라이스만 초기화합니다. */
  reset: () => void;
}

const DEFAULT_TOP_K = 10;

/** 외부 signal 과 내부 controller 를 묶어, 둘 중 하나라도 abort 되면 함께 abort 시키는 헬퍼. */
function linkSignal(
  controller: AbortController,
  external?: AbortSignal,
): () => void {
  if (!external) return () => {};
  if (external.aborted) {
    controller.abort();
    return () => {};
  }
  const onAbort = () => controller.abort();
  external.addEventListener("abort", onAbort, { once: true });
  return () => external.removeEventListener("abort", onAbort);
}

export function useRecommendations(): UseRecommendationsResult {
  const [status, setStatus] = useState<RecommendationsStatus>("idle");
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setPhase = useRecommendationStore((s) => s.setPhase);
  const setStoreTimbreLabel = useRecommendationStore((s) => s.setTimbreLabel);
  const setStoreTopK = useRecommendationStore((s) => s.setTopK);
  const setStoreRecommendations = useRecommendationStore(
    (s) => s.setRecommendations,
  );
  const clearStoreRecommendations = useRecommendationStore(
    (s) => s.clearRecommendations,
  );
  const setStoreError = useRecommendationStore((s) => s.setError);

  /** 가장 최근 in-flight 요청 controller. 새 요청이 시작되거나 reset/언마운트 시 abort. */
  const currentControllerRef = useRef<AbortController | null>(null);
  /** 단조 증가하는 요청 id. 응답이 도착한 시점에 이 id 가 최신이 아니면 폐기. */
  const latestRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      currentControllerRef.current?.abort();
      currentControllerRef.current = null;
    };
  }, []);

  const reset = useCallback(() => {
    currentControllerRef.current?.abort();
    currentControllerRef.current = null;
    // 진행 중이던 요청이 늦게 응답해도 폐기되도록 id 를 무효화합니다.
    latestRequestIdRef.current += 1;

    setStatus("idle");
    setItems([]);
    setErrorCode(null);
    setErrorMessage(null);
    // 추천 슬라이스(결과 + 직전 에러)를 모두 비웁니다.
    // phase 는 상위 흐름(녹음/업로드)이 관리하므로 여기서 직접 바꾸지 않습니다.
    // 단, 직전 phase 가 추천 단계('analyzing' | 'result' | 'error') 라면
    // 상위 흐름과의 정합성을 위해 'idle' 로 되돌립니다.
    clearStoreRecommendations();
    setStoreError(null, null);
    const currentPhase = useRecommendationStore.getState().phase;
    if (
      currentPhase === "analyzing" ||
      currentPhase === "result" ||
      currentPhase === "error"
    ) {
      setPhase("idle");
    }
  }, [clearStoreRecommendations, setPhase, setStoreError]);

  const request = useCallback(
    async ({
      s3Key,
      timbreLabel,
      topK = DEFAULT_TOP_K,
      signal,
    }: RequestRecommendationsInput) => {
      // 이전 요청이 살아있으면 중단합니다 (stale-completion 가드).
      currentControllerRef.current?.abort();
      const controller = new AbortController();
      currentControllerRef.current = controller;
      const unlink = linkSignal(controller, signal);

      const requestId = ++latestRequestIdRef.current;
      const isStale = () =>
        requestId !== latestRequestIdRef.current || !isMountedRef.current;

      setErrorCode(null);
      setErrorMessage(null);
      setItems([]);
      setStatus("analyzing");
      setStoreTimbreLabel(timbreLabel);
      setStoreTopK(topK);
      setPhase("analyzing");

      try {
        const response = await getRecommendationsByTimbre(
          { s3_key: s3Key, timbre_label: timbreLabel, top_k: topK },
          { signal: controller.signal },
        );

        if (isStale()) return null;

        setItems(response.items);
        setStoreRecommendations(response.items);
        setStatus("result");
        setPhase("result");
        return response;
      } catch (err) {
        // 사용자 / 후속 요청 / 언마운트로 인한 abort 는 에러로 노출하지 않습니다.
        const aborted =
          controller.signal.aborted ||
          (err instanceof TimeoutError && signal?.aborted === true);
        if (aborted || isStale()) {
          // 다음 요청이 자체적으로 상태를 다시 세팅합니다. 여기서는 아무것도 덮어쓰지 않음.
          return null;
        }

        const code =
          err instanceof ApiError ? err.code : "RECOMMENDATIONS_FAILED";
        const message =
          err instanceof Error
            ? err.message
            : "추천 결과를 불러오는 중 알 수 없는 오류가 발생했습니다.";
        setStatus("error");
        setErrorCode(code);
        setErrorMessage(message);
        setStoreError(code, message);
        setPhase("error");
        return null;
      } finally {
        unlink();
        if (currentControllerRef.current === controller) {
          currentControllerRef.current = null;
        }
      }
    },
    [
      setPhase,
      setStoreError,
      setStoreRecommendations,
      setStoreTimbreLabel,
      setStoreTopK,
    ],
  );

  return {
    status,
    items,
    errorCode,
    errorMessage,
    request,
    reset,
  };
}
