import { create } from "zustand";

import type { RecommendationItem } from "@/types/api";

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
  gender: string | null;
  vocalRange: string | null;
  genre: string | null;
  topK: number;
  uploadProgress: number;
  recommendations: RecommendationItem[];
  errorMessage: string | null;
  errorCode: string | null;

  setPhase: (phase: RecommendationPhase) => void;
  setAudioBlob: (blob: Blob | null) => void;
  setS3Key: (key: string | null) => void;
  setPredictedTimbreLabel: (label: string | null) => void;
  setGender: (gender: string | null) => void;
  setVocalRange: (range: string | null) => void;
  setGenre: (genre: string | null) => void;
  setTopK: (k: number) => void;
  setUploadProgress: (progress: number) => void;
  /**
   * 추천 결과를 갱신합니다.
   *
   * 주의: 이 액션은 `phase` 를 변경하지 않습니다.
   * 호출자가 의도에 맞춰 `setPhase("result")` 등을 명시적으로 호출하세요.
   */
  setRecommendations: (items: RecommendationItem[]) => void;
  /** 추천 결과만 비웁니다. `phase` 등 다른 필드는 건드리지 않습니다. */
  clearRecommendations: () => void;
  /**
   * 에러 슬라이스(code/message)를 갱신합니다.
   *
   * 주의: 이 액션은 `phase` 를 변경하지 않습니다 (`setRecommendations` 와 대칭).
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
  gender: null,
  vocalRange: null,
  genre: null,
  topK: 10,
  uploadProgress: 0,
  recommendations: [],
  errorMessage: null,
  errorCode: null,
};

export const useRecommendationStore = create<RecommendationState>((set) => ({
  ...initialState,

  setPhase: (phase) => set({ phase }),
  setAudioBlob: (audioBlob) => set({ audioBlob }),
  setS3Key: (s3Key) => set({ s3Key }),
  setPredictedTimbreLabel: (predictedTimbreLabel) => set({ predictedTimbreLabel }),
  setGender: (gender) => set({ gender }),
  setVocalRange: (vocalRange) => set({ vocalRange }),
  setGenre: (genre) => set({ genre }),
  setTopK: (topK) => set({ topK }),
  setUploadProgress: (uploadProgress) => set({ uploadProgress }),
  setRecommendations: (recommendations) => set({ recommendations }),
  clearRecommendations: () => set({ recommendations: [] }),
  setError: (errorCode, errorMessage) => set({ errorCode, errorMessage }),
  reset: () => set(initialState),
}));
