import { create } from "zustand";

import type { VoiceMatch } from "@/types/api";

export type RecommendationPhase =
  | "idle"
  | "recording"
  | "recorded"
  | "uploading"
  | "analyzing"
  | "result"
  | "error";

interface RecommendationState {
  phase: RecommendationPhase;
  audioBlob: Blob | null;
  s3Key: string | null;
  predictedTimbreLabel: string | null;
  displayName: string | null;
  saveProfile: boolean;
  savedProfileId: string | null;
  gender: string | null;
  vocalRange: string | null;
  topK: number;
  uploadProgress: number;
  matches: VoiceMatch[];
  errorMessage: string | null;
  errorCode: string | null;

  setPhase: (phase: RecommendationPhase) => void;
  setAudioBlob: (blob: Blob | null) => void;
  setS3Key: (key: string | null) => void;
  setPredictedTimbreLabel: (label: string | null) => void;
  setDisplayName: (name: string | null) => void;
  setSaveProfile: (save: boolean) => void;
  setSavedProfileId: (id: string | null) => void;
  setGender: (gender: string | null) => void;
  setVocalRange: (range: string | null) => void;
  setTopK: (k: number) => void;
  setUploadProgress: (progress: number) => void;
  /**
   * 매칭 결과를 갱신합니다.
   *
   * 주의: 이 액션은 `phase` 를 변경하지 않습니다.
   * 호출자가 의도에 맞춰 `setPhase("result")` 등을 명시적으로 호출하세요.
   */
  setMatches: (matches: VoiceMatch[]) => void;
  /** 매칭 결과만 비웁니다. `phase` 등 다른 필드는 건드리지 않습니다. */
  clearMatches: () => void;
  /**
   * 에러 슬라이스(code/message)를 갱신합니다.
   *
   * 주의: 이 액션은 `phase` 를 변경하지 않습니다 (`setMatches` 와 대칭).
   * 호출자가 의도에 맞춰 `setPhase("error")` 등을 명시적으로 호출하세요.
   */
  setError: (code: string | null, message: string | null) => void;
  reset: () => void;
}

const initialState = {
  phase: "idle" as RecommendationPhase,
  audioBlob: null,
  s3Key: null,
  predictedTimbreLabel: null,
  displayName: null,
  saveProfile: false,
  savedProfileId: null,
  gender: null,
  vocalRange: null,
  topK: 10,
  uploadProgress: 0,
  matches: [],
  errorMessage: null,
  errorCode: null,
};

export const useRecommendationStore = create<RecommendationState>((set) => ({
  ...initialState,

  setPhase: (phase) => set({ phase }),
  setAudioBlob: (audioBlob) => set({ audioBlob }),
  setS3Key: (s3Key) => set({ s3Key }),
  setPredictedTimbreLabel: (predictedTimbreLabel) => set({ predictedTimbreLabel }),
  setDisplayName: (displayName) => set({ displayName }),
  setSaveProfile: (saveProfile) => set({ saveProfile }),
  setSavedProfileId: (savedProfileId) => set({ savedProfileId }),
  setGender: (gender) => set({ gender }),
  setVocalRange: (vocalRange) => set({ vocalRange }),
  setTopK: (topK) => set({ topK }),
  setUploadProgress: (uploadProgress) => set({ uploadProgress }),
  setMatches: (matches) => set({ matches }),
  clearMatches: () => set({ matches: [] }),
  setError: (errorCode, errorMessage) => set({ errorCode, errorMessage }),
  reset: () => set(initialState),
}));
