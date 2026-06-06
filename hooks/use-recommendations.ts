"use client";

/**
 * 음색 기반 매칭(음색 트윈/듀엣 파트너) 요청 통합 훅.
 *
 * 흐름:
 *   idle
 *     → analyzing  (POST /matches/by-voice)
 *     → result
 *     | error      (요청 실패 시)
 *     | idle       (사용자 취소 / 새 요청으로 대체)
 *
 * 책임:
 * - `lib/api.ts` 의 `getVoiceMatches` 만 호출 (직접 fetch 금지)
 * - zustand store(`useRecommendationStore`)와 동기화
 *   (phase, matches, predictedTimbreLabel, filters, topK, savedProfileId, error)
 * - 동시/연속 요청에 대한 stale-completion 가드
 *
 * 사용 예:
 *   const { request, status, matches } = useVoiceMatches();
 *   await request({ s3Key: "uploads/...", gender: "female", saveProfile: true, displayName: "Alex" });
 */

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, TimeoutError, getVoiceMatches } from "@/lib/api";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { VoiceMatch, VoiceMatchResponse } from "@/types/api";

export type VoiceMatchStatus = "idle" | "analyzing" | "result" | "error";

export interface RequestVoiceMatchInput {
  s3Key: string;
  displayName?: string | null;
  saveProfile?: boolean;
  gender?: string | null;
  vocalRange?: string | null;
  /** 기본 10. 백엔드 합의 후 store/훅 양쪽에서 동기화 */
  topK?: number;
  /** 외부에서 요청을 중단할 수 있는 AbortSignal (옵션) */
  signal?: AbortSignal;
}

export interface UseVoiceMatchesResult {
  status: VoiceMatchStatus;
  matches: VoiceMatch[];
  errorCode: string | null;
  errorMessage: string | null;
  request: (
    input: RequestVoiceMatchInput,
  ) => Promise<VoiceMatchResponse | null>;
  /** 진행 중인 요청을 취소하고 로컬 + store 의 매칭 슬라이스만 초기화합니다. */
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

export function useVoiceMatches(): UseVoiceMatchesResult {
  const [status, setStatus] = useState<VoiceMatchStatus>("idle");
  const [matches, setMatchesState] = useState<VoiceMatch[]>([]);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const setPhase = useRecommendationStore((s) => s.setPhase);
  const setStorePredictedTimbreLabel = useRecommendationStore(
    (s) => s.setPredictedTimbreLabel,
  );
  const setStoreDisplayName = useRecommendationStore((s) => s.setDisplayName);
  const setStoreSaveProfile = useRecommendationStore((s) => s.setSaveProfile);
  const setStoreSavedProfileId = useRecommendationStore(
    (s) => s.setSavedProfileId,
  );
  const setStoreGender = useRecommendationStore((s) => s.setGender);
  const setStoreVocalRange = useRecommendationStore((s) => s.setVocalRange);
  const setStoreTopK = useRecommendationStore((s) => s.setTopK);
  const setStoreMatches = useRecommendationStore((s) => s.setMatches);
  const clearStoreMatches = useRecommendationStore((s) => s.clearMatches);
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
    setMatchesState([]);
    setErrorCode(null);
    setErrorMessage(null);
    clearStoreMatches();
    setStoreError(null, null);
    const currentPhase = useRecommendationStore.getState().phase;
    if (
      currentPhase === "analyzing" ||
      currentPhase === "result" ||
      currentPhase === "error"
    ) {
      setPhase("idle");
    }
  }, [clearStoreMatches, setPhase, setStoreError]);

  const request = useCallback(
    async ({
      s3Key,
      displayName,
      saveProfile,
      gender,
      vocalRange,
      topK = DEFAULT_TOP_K,
      signal,
    }: RequestVoiceMatchInput) => {
      currentControllerRef.current?.abort();
      const controller = new AbortController();
      currentControllerRef.current = controller;
      const unlink = linkSignal(controller, signal);

      const requestId = ++latestRequestIdRef.current;
      const isStale = () =>
        requestId !== latestRequestIdRef.current || !isMountedRef.current;

      setErrorCode(null);
      setErrorMessage(null);
      setMatchesState([]);
      setStatus("analyzing");
      setStoreDisplayName(displayName ?? null);
      setStoreSaveProfile(saveProfile ?? false);
      setStoreGender(gender ?? null);
      setStoreVocalRange(vocalRange ?? null);
      setStoreTopK(topK);
      setPhase("analyzing");

      try {
        const response = await getVoiceMatches(
          {
            s3_key: s3Key,
            display_name: displayName ?? undefined,
            save_profile: saveProfile ?? undefined,
            gender: gender ?? undefined,
            vocal_range: vocalRange ?? undefined,
            top_k: topK,
          },
          { signal: controller.signal },
        );

        if (isStale()) return null;

        setMatchesState(response.matches);
        setStoreMatches(response.matches);
        setStorePredictedTimbreLabel(response.query.predicted_timbre_label);
        setStoreSavedProfileId(response.saved_profile_id);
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

        const code = err instanceof ApiError ? err.code : "VOICE_MATCH_FAILED";
        const message =
          err instanceof Error
            ? err.message
            : "음색 트윈을 찾는 중 알 수 없는 오류가 발생했습니다.";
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
      setStoreDisplayName,
      setStoreError,
      setStoreGender,
      setStorePredictedTimbreLabel,
      setStoreMatches,
      setStoreSaveProfile,
      setStoreSavedProfileId,
      setStoreTopK,
      setStoreVocalRange,
    ],
  );

  return {
    status,
    matches,
    errorCode,
    errorMessage,
    request,
    reset,
  };
}
