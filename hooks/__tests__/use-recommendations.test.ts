import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useVoiceMatches } from "@/hooks/use-recommendations";
import { ApiError, TimeoutError } from "@/lib/api";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { VoiceMatch, VoiceMatchResponse } from "@/types/api";

vi.mock("@/lib/api", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    getVoiceMatches: vi.fn(),
  };
});

const { getVoiceMatches } = await import("@/lib/api");
const mockGet = vi.mocked(getVoiceMatches);

const matches: VoiceMatch[] = [
  {
    id: "a",
    display_name: "Aria",
    timbre_label: "Husky",
    similarity: 0.93,
  },
  {
    id: "b",
    display_name: "Lull",
    timbre_label: "Husky",
    similarity: 0.88,
  },
];

const successResponse: VoiceMatchResponse = {
  query: {
    predicted_timbre_label: "Husky",
    gender: "female",
    top_k: 10,
  },
  saved_profile_id: null,
  matches,
};

function defer<T>() {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useVoiceMatches", () => {
  beforeEach(() => {
    useRecommendationStore.getState().reset();
    mockGet.mockReset();
  });

  it("starts in idle state", () => {
    const { result } = renderHook(() => useVoiceMatches());
    expect(result.current.status).toBe("idle");
    expect(result.current.matches).toEqual([]);
    expect(result.current.errorCode).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it("completes a successful request and syncs the store", async () => {
    mockGet.mockResolvedValue(successResponse);

    const { result } = renderHook(() => useVoiceMatches());

    await act(async () => {
      await result.current.request({
        s3Key: "key/1",
        gender: "female",
      });
    });

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "key/1",
      gender: "female",
      top_k: 10,
    });
    expect(mockGet.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);

    expect(result.current.status).toBe("result");
    expect(result.current.matches).toEqual(matches);

    const store = useRecommendationStore.getState();
    expect(store.matches).toEqual(matches);
    expect(store.predictedTimbreLabel).toBe("Husky");
    expect(store.gender).toBe("female");
    expect(store.topK).toBe(10);
    expect(store.phase).toBe("result");
  });

  it("forwards displayName/saveProfile and syncs savedProfileId", async () => {
    mockGet.mockResolvedValue({
      ...successResponse,
      saved_profile_id: "saved-uuid",
    });

    const { result } = renderHook(() => useVoiceMatches());

    await act(async () => {
      await result.current.request({
        s3Key: "key/save",
        displayName: "Alex",
        saveProfile: true,
      });
    });

    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "key/save",
      display_name: "Alex",
      save_profile: true,
      top_k: 10,
    });

    const store = useRecommendationStore.getState();
    expect(store.displayName).toBe("Alex");
    expect(store.saveProfile).toBe(true);
    expect(store.savedProfileId).toBe("saved-uuid");
  });

  it("respects an explicit topK", async () => {
    mockGet.mockResolvedValue({
      query: { predicted_timbre_label: "Clear", top_k: 5 },
      saved_profile_id: null,
      matches: [],
    });

    const { result } = renderHook(() => useVoiceMatches());

    await act(async () => {
      await result.current.request({
        s3Key: "key/2",
        vocalRange: "soprano",
        topK: 5,
      });
    });

    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "key/2",
      vocal_range: "soprano",
      top_k: 5,
    });
    expect(useRecommendationStore.getState().topK).toBe(5);
  });

  it("propagates ApiError code and message", async () => {
    mockGet.mockRejectedValue(
      new ApiError({
        status: 504,
        code: "EMBEDDING_TIMEOUT",
        message: "Inference timed out",
      }),
    );

    const { result } = renderHook(() => useVoiceMatches());
    let returned: VoiceMatchResponse | null = null;

    await act(async () => {
      returned = await result.current.request({ s3Key: "key/3" });
    });

    expect(returned).toBeNull();
    expect(result.current.status).toBe("error");
    expect(result.current.errorCode).toBe("EMBEDDING_TIMEOUT");
    expect(result.current.errorMessage).toBe("Inference timed out");

    const store = useRecommendationStore.getState();
    expect(store.errorCode).toBe("EMBEDDING_TIMEOUT");
    expect(store.phase).toBe("error");
  });

  it("falls back to VOICE_MATCH_FAILED for non-ApiError throws", async () => {
    mockGet.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useVoiceMatches());

    await act(async () => {
      await result.current.request({ s3Key: "k" });
    });

    expect(result.current.errorCode).toBe("VOICE_MATCH_FAILED");
    expect(result.current.errorMessage).toBe("network down");
  });

  it("aborts the previous in-flight request when a new one starts (stale guard)", async () => {
    const first = defer<VoiceMatchResponse>();
    const second = defer<VoiceMatchResponse>();
    mockGet
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useVoiceMatches());

    let firstReturn: VoiceMatchResponse | null | undefined;
    let secondReturn: VoiceMatchResponse | null | undefined;

    await act(async () => {
      const a = result.current.request({ s3Key: "k1" });
      const b = result.current.request({ s3Key: "k2", gender: "male" });

      const firstSignal = mockGet.mock.calls[0][1]?.signal;
      const secondSignal = mockGet.mock.calls[1][1]?.signal;
      expect(firstSignal?.aborted).toBe(true);
      expect(secondSignal?.aborted).toBe(false);

      first.resolve({
        query: { predicted_timbre_label: "Husky", top_k: 10 },
        saved_profile_id: null,
        matches: [{ ...matches[0], display_name: "STALE" }],
      });
      second.resolve(successResponse);

      [firstReturn, secondReturn] = await Promise.all([a, b]);
    });

    expect(firstReturn).toBeNull();
    expect(secondReturn).toEqual(successResponse);
    expect(result.current.matches).toEqual(matches);
    expect(
      result.current.matches.find((m) => m.display_name === "STALE"),
    ).toBeUndefined();
  });

  it("does not surface state for an externally-aborted request", async () => {
    const pending = defer<VoiceMatchResponse>();
    mockGet.mockReturnValueOnce(pending.promise);

    const controller = new AbortController();
    const { result } = renderHook(() => useVoiceMatches());

    let returned: VoiceMatchResponse | null | undefined;
    await act(async () => {
      const p = result.current.request({
        s3Key: "k",
        signal: controller.signal,
      });
      controller.abort();
      pending.reject(new TimeoutError("Request timed out"));
      returned = await p;
    });

    expect(returned).toBeNull();
    expect(result.current.errorCode).toBeNull();
    expect(result.current.errorMessage).toBeNull();
    expect(useRecommendationStore.getState().phase).not.toBe("error");
  });

  it("aborts in-flight request on unmount", async () => {
    const pending = defer<VoiceMatchResponse>();
    mockGet.mockReturnValueOnce(pending.promise);

    const { result, unmount } = renderHook(() => useVoiceMatches());
    let p!: Promise<VoiceMatchResponse | null>;
    act(() => {
      p = result.current.request({ s3Key: "k" });
    });

    const signal = mockGet.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);

    unmount();
    expect(signal?.aborted).toBe(true);

    pending.resolve(successResponse);
    await expect(p).resolves.toBeNull();
  });

  it("links an external AbortSignal to the internal one so external abort cascades", async () => {
    const pending = defer<VoiceMatchResponse>();
    mockGet.mockReturnValueOnce(pending.promise);
    const controller = new AbortController();

    const { result } = renderHook(() => useVoiceMatches());
    let p!: Promise<VoiceMatchResponse | null>;
    act(() => {
      p = result.current.request({
        s3Key: "k",
        signal: controller.signal,
      });
    });

    const passedSignal = mockGet.mock.calls[0][1]?.signal;
    expect(passedSignal).toBeInstanceOf(AbortSignal);
    expect(passedSignal).not.toBe(controller.signal);
    expect(passedSignal?.aborted).toBe(false);

    act(() => controller.abort());
    expect(passedSignal?.aborted).toBe(true);

    pending.reject(new DOMException("Aborted", "AbortError"));
    await act(async () => {
      await expect(p).resolves.toBeNull();
    });

    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "k",
      top_k: 10,
    });
    expect(result.current.errorCode).toBeNull();
  });

  it("reset clears local state, store matches, store error, and rolls phase back to idle from matching phases", async () => {
    mockGet.mockResolvedValue(successResponse);
    const { result } = renderHook(() => useVoiceMatches());

    await act(async () => {
      await result.current.request({ s3Key: "k" });
    });
    expect(useRecommendationStore.getState().phase).toBe("result");

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.matches).toEqual([]);

    const store = useRecommendationStore.getState();
    expect(store.matches).toEqual([]);
    expect(store.errorCode).toBeNull();
    expect(store.errorMessage).toBeNull();
    expect(store.phase).toBe("idle");
  });

  it("reset preserves non-matching phases (e.g. 'recorded', 'uploading')", () => {
    useRecommendationStore.getState().setPhase("recorded");
    const { result } = renderHook(() => useVoiceMatches());

    act(() => {
      result.current.reset();
    });

    expect(useRecommendationStore.getState().phase).toBe("recorded");
  });

  it("reset also clears a stale error left on the store", async () => {
    mockGet.mockRejectedValueOnce(
      new ApiError({
        status: 504,
        code: "EMBEDDING_TIMEOUT",
        message: "boom",
      }),
    );
    const { result } = renderHook(() => useVoiceMatches());

    await act(async () => {
      await result.current.request({ s3Key: "k" });
    });
    expect(useRecommendationStore.getState().phase).toBe("error");

    act(() => {
      result.current.reset();
    });

    const store = useRecommendationStore.getState();
    expect(store.errorCode).toBeNull();
    expect(store.errorMessage).toBeNull();
    expect(store.phase).toBe("idle");
  });

  it("reset aborts an in-flight request and ignores its eventual resolution", async () => {
    const pending = defer<VoiceMatchResponse>();
    mockGet.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() => useVoiceMatches());

    let p!: Promise<VoiceMatchResponse | null>;
    act(() => {
      p = result.current.request({ s3Key: "k" });
    });

    act(() => {
      result.current.reset();
    });

    const signal = mockGet.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(true);

    pending.resolve(successResponse);
    await expect(p).resolves.toBeNull();

    expect(result.current.matches).toEqual([]);
    expect(useRecommendationStore.getState().matches).toEqual([]);
  });
});
