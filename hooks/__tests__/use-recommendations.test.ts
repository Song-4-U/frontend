import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRecommendations } from "@/hooks/use-recommendations";
import { ApiError, TimeoutError } from "@/lib/api";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type {
  RecommendationItem,
  RecommendationsResponse,
} from "@/types/api";

vi.mock("@/lib/api", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return {
    ...actual,
    getRecommendationsByTimbre: vi.fn(),
  };
});

const { getRecommendationsByTimbre } = await import("@/lib/api");
const mockGet = vi.mocked(getRecommendationsByTimbre);

const items: RecommendationItem[] = [
  {
    id: "a",
    title: "Song A",
    artist: "Artist A",
    timbre_label: "warm",
    similarity: 0.93,
  },
  {
    id: "b",
    title: "Song B",
    artist: "Artist B",
    timbre_label: "warm",
    similarity: 0.88,
  },
];

const successResponse: RecommendationsResponse = {
  query: { timbre_label: "warm", top_k: 10 },
  items,
};

/** 외부에서 resolve/reject 를 제어할 수 있는 deferred promise. */
function defer<T>() {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("useRecommendations", () => {
  beforeEach(() => {
    useRecommendationStore.getState().reset();
    mockGet.mockReset();
  });

  it("starts in idle state", () => {
    const { result } = renderHook(() => useRecommendations());
    expect(result.current.status).toBe("idle");
    expect(result.current.items).toEqual([]);
    expect(result.current.errorCode).toBeNull();
    expect(result.current.errorMessage).toBeNull();
  });

  it("completes a successful request and syncs the store", async () => {
    mockGet.mockResolvedValue(successResponse);

    const { result } = renderHook(() => useRecommendations());

    await act(async () => {
      await result.current.request({ s3Key: "key/1", timbreLabel: "warm" });
    });

    // payload + options object (signal injected by the hook)
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "key/1",
      timbre_label: "warm",
      top_k: 10,
    });
    expect(mockGet.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);

    expect(result.current.status).toBe("result");
    expect(result.current.items).toEqual(items);

    const store = useRecommendationStore.getState();
    expect(store.recommendations).toEqual(items);
    expect(store.timbreLabel).toBe("warm");
    expect(store.topK).toBe(10);
    expect(store.phase).toBe("result");
  });

  it("respects an explicit topK", async () => {
    mockGet.mockResolvedValue({
      query: { timbre_label: "bright", top_k: 5 },
      items: [],
    });

    const { result } = renderHook(() => useRecommendations());

    await act(async () => {
      await result.current.request({
        s3Key: "key/2",
        timbreLabel: "bright",
        topK: 5,
      });
    });

    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "key/2",
      timbre_label: "bright",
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

    const { result } = renderHook(() => useRecommendations());
    let returned: RecommendationsResponse | null = null;

    await act(async () => {
      returned = await result.current.request({
        s3Key: "key/3",
        timbreLabel: "airy",
      });
    });

    expect(returned).toBeNull();
    expect(result.current.status).toBe("error");
    expect(result.current.errorCode).toBe("EMBEDDING_TIMEOUT");
    expect(result.current.errorMessage).toBe("Inference timed out");

    const store = useRecommendationStore.getState();
    expect(store.errorCode).toBe("EMBEDDING_TIMEOUT");
    expect(store.phase).toBe("error");
  });

  it("falls back to RECOMMENDATIONS_FAILED for non-ApiError throws", async () => {
    mockGet.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useRecommendations());

    await act(async () => {
      await result.current.request({ s3Key: "k", timbreLabel: "warm" });
    });

    expect(result.current.errorCode).toBe("RECOMMENDATIONS_FAILED");
    expect(result.current.errorMessage).toBe("network down");
  });

  it("aborts the previous in-flight request when a new one starts (stale guard)", async () => {
    const first = defer<RecommendationsResponse>();
    const second = defer<RecommendationsResponse>();
    mockGet
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result } = renderHook(() => useRecommendations());

    let firstReturn: RecommendationsResponse | null | undefined;
    let secondReturn: RecommendationsResponse | null | undefined;

    await act(async () => {
      const a = result.current.request({ s3Key: "k1", timbreLabel: "warm" });
      const b = result.current.request({ s3Key: "k2", timbreLabel: "bright" });

      const firstSignal = mockGet.mock.calls[0][1]?.signal;
      const secondSignal = mockGet.mock.calls[1][1]?.signal;
      expect(firstSignal?.aborted).toBe(true);
      expect(secondSignal?.aborted).toBe(false);

      // The late-arriving "first" result must NOT overwrite anything.
      first.resolve({
        query: { timbre_label: "warm", top_k: 10 },
        items: [{ ...items[0], title: "STALE" }],
      });
      // Then the second one resolves with the real result.
      second.resolve(successResponse);

      [firstReturn, secondReturn] = await Promise.all([a, b]);
    });

    expect(firstReturn).toBeNull();
    expect(secondReturn).toEqual(successResponse);
    expect(result.current.items).toEqual(items);
    expect(
      result.current.items.find((i) => i.title === "STALE"),
    ).toBeUndefined();
  });

  it("does not surface state for an externally-aborted request", async () => {
    const pending = defer<RecommendationsResponse>();
    mockGet.mockReturnValueOnce(pending.promise);

    const controller = new AbortController();
    const { result } = renderHook(() => useRecommendations());

    let returned: RecommendationsResponse | null | undefined;
    await act(async () => {
      const p = result.current.request({
        s3Key: "k",
        timbreLabel: "warm",
        signal: controller.signal,
      });
      controller.abort();
      pending.reject(new TimeoutError("Request timed out"));
      returned = await p;
    });

    expect(returned).toBeNull();
    // status remained on the analyzing→idle transition driven by the hook,
    // but importantly: no error surfaced.
    expect(result.current.errorCode).toBeNull();
    expect(result.current.errorMessage).toBeNull();
    expect(useRecommendationStore.getState().phase).not.toBe("error");
  });

  it("aborts in-flight request on unmount", async () => {
    const pending = defer<RecommendationsResponse>();
    mockGet.mockReturnValueOnce(pending.promise);

    const { result, unmount } = renderHook(() => useRecommendations());
    let p!: Promise<RecommendationsResponse | null>;
    act(() => {
      p = result.current.request({ s3Key: "k", timbreLabel: "warm" });
    });

    const signal = mockGet.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);

    unmount();
    expect(signal?.aborted).toBe(true);

    pending.resolve(successResponse);
    await expect(p).resolves.toBeNull();
  });

  it("links an external AbortSignal to the internal one so external abort cascades", async () => {
    const pending = defer<RecommendationsResponse>();
    mockGet.mockReturnValueOnce(pending.promise);
    const controller = new AbortController();

    const { result } = renderHook(() => useRecommendations());
    let p!: Promise<RecommendationsResponse | null>;
    act(() => {
      p = result.current.request({
        s3Key: "k",
        timbreLabel: "warm",
        signal: controller.signal,
      });
    });

    const passedSignal = mockGet.mock.calls[0][1]?.signal;
    expect(passedSignal).toBeInstanceOf(AbortSignal);
    expect(passedSignal).not.toBe(controller.signal);
    expect(passedSignal?.aborted).toBe(false);

    // External abort should propagate to the forwarded internal signal.
    act(() => controller.abort());
    expect(passedSignal?.aborted).toBe(true);

    // Reject the pending mock with AbortError; the hook must not surface error UI.
    pending.reject(new DOMException("Aborted", "AbortError"));
    await act(async () => {
      await expect(p).resolves.toBeNull();
    });

    expect(mockGet.mock.calls[0][0]).toEqual({
      s3_key: "k",
      timbre_label: "warm",
      top_k: 10,
    });
    expect(result.current.errorCode).toBeNull();
  });

  it("reset clears local state, store recommendations, store error, and rolls phase back to idle from recommendation phases", async () => {
    mockGet.mockResolvedValue(successResponse);
    const { result } = renderHook(() => useRecommendations());

    await act(async () => {
      await result.current.request({ s3Key: "k", timbreLabel: "warm" });
    });
    expect(useRecommendationStore.getState().phase).toBe("result");

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.items).toEqual([]);

    const store = useRecommendationStore.getState();
    expect(store.recommendations).toEqual([]);
    expect(store.errorCode).toBeNull();
    expect(store.errorMessage).toBeNull();
    // phase was 'result' (a recommendation phase) → must roll back to 'idle'.
    expect(store.phase).toBe("idle");
  });

  it("reset preserves non-recommendation phases (e.g. 'recorded', 'uploading')", () => {
    useRecommendationStore.getState().setPhase("recorded");
    const { result } = renderHook(() => useRecommendations());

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
    const { result } = renderHook(() => useRecommendations());

    await act(async () => {
      await result.current.request({ s3Key: "k", timbreLabel: "warm" });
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
    const pending = defer<RecommendationsResponse>();
    mockGet.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() => useRecommendations());

    let p!: Promise<RecommendationsResponse | null>;
    act(() => {
      p = result.current.request({ s3Key: "k", timbreLabel: "warm" });
    });

    act(() => {
      result.current.reset();
    });

    const signal = mockGet.mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(true);

    pending.resolve(successResponse);
    await expect(p).resolves.toBeNull();

    expect(result.current.items).toEqual([]);
    expect(useRecommendationStore.getState().recommendations).toEqual([]);
  });
});
