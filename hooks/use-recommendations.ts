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
 *   (phase, recommendations, predictedTimbreLabel, filters, topK, error)
 * - 동시/연속 요청에 대한 stale-completion 가드
 *
 * 사용 예:
 *   const { request, status, items } = useRecommendations();
 *   await request({ s3Key: "uploads/...", gender: "female", genre: "Ballad" });
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, TimeoutError, getRecommendationsByTimbre } from "@/lib/api";
import { useRecommendationStore } from "@/lib/store/recommendation";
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
  gender?: string | null;
  vocalRange?: string | null;
  genre?: string | null;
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
  const setStorePredictedTimbreLabel = useRecommendationStore(
    (s) => s.setPredictedTimbreLabel,
  );
  const setStoreGender = useRecommendationStore((s) => s.setGender);
  const setStoreVocalRange = useRecommendationStore((s) => s.setVocalRange);
  const setStoreGenre = useRecommendationStore((s) => s.setGenre);
  const setStoreTopK = useRecommendationStore((s) => s.setTopK);
  const setStoreRecommendations = useRecommendationStore(
    (s) => s.setRecommendations,
  );
  const clearStoreRecommendations = useRecommendationStore(
    (s) => s.clearRecommendations,
  );
  const setStoreError = useRecommendationStore((s) => s.setError);

  const currentControllerRef = useRef<AbortController | null>(null);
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
    latestRequestIdRef.current += 1;

    setStatus("idle");
    setItems([]);
    setErrorCode(null);
    setErrorMessage(null);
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
      gender,
      vocalRange,
      genre,
      topK = DEFAULT_TOP_K,
      signal,
    }: RequestRecommendationsInput) => {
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
      setStoreGender(gender ?? null);
      setStoreVocalRange(vocalRange ?? null);
      setStoreGenre(genre ?? null);
      setStoreTopK(topK);
      setPhase("analyzing");

      try {
        const response = await getRecommendationsByTimbre(
          {
            s3_key: s3Key,
            gender: gender ?? undefined,
            vocal_range: vocalRange ?? undefined,
            genre: genre ?? undefined,
            top_k: topK,
          },
          { signal: controller.signal },
        );

        if (isStale()) return null;

        setItems(response.items);
        setStoreRecommendations(response.items);
        setStorePredictedTimbreLabel(response.query.predicted_timbre_label);
        setStatus("result");
        setPhase("result");
        return response;
      } catch (err) {
        const aborted =
          controller.signal.aborted ||
          (err instanceof TimeoutError && signal?.aborted === true);
        if (aborted || isStale()) {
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
      setStoreGender,
      setStoreGenre,
      setStorePredictedTimbreLabel,
      setStoreRecommendations,
      setStoreTopK,
      setStoreVocalRange,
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
