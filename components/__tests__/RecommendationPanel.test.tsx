import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RecommendationPanel } from "@/components/RecommendationPanel";
import type { UseRecommendationsResult } from "@/hooks/use-recommendations";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { RecommendationItem } from "@/types/api";

vi.mock("@/hooks/use-recommendations", () => ({
  useRecommendations: vi.fn(),
}));

const { useRecommendations } = await import("@/hooks/use-recommendations");
const mockHook = vi.mocked(useRecommendations);

const baseHook = (
  overrides: Partial<UseRecommendationsResult> = {},
): UseRecommendationsResult => ({
  status: "idle",
  items: [],
  errorCode: null,
  errorMessage: null,
  request: vi.fn().mockResolvedValue(null),
  reset: vi.fn(),
  ...overrides,
});

const items: RecommendationItem[] = [
  {
    id: "1",
    title: "Song A",
    artist: "Artist A",
    timbre_label: "warm",
    similarity: 0.93,
  },
];

describe("RecommendationPanel", () => {
  beforeEach(() => {
    useRecommendationStore.getState().reset();
    mockHook.mockReset();
  });

  it("shows the pending hint and disables the CTA when no upload has occurred", () => {
    mockHook.mockReturnValue(baseHook());

    render(<RecommendationPanel />);

    expect(
      screen.getByText(/먼저 위에서 녹음을 마치고 업로드/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /추천 받기/ })).toBeDisabled();
  });

  it("renders the timbre selector once an s3Key is available", () => {
    useRecommendationStore.getState().setS3Key("uploads/abc.webm");
    mockHook.mockReturnValue(baseHook());

    render(<RecommendationPanel />);

    expect(screen.getByRole("radiogroup")).toBeInTheDocument();
    expect(
      screen.queryByText(/먼저 위에서 녹음을 마치고 업로드/),
    ).not.toBeInTheDocument();
  });

  it("keeps CTA disabled until a timbre is selected", async () => {
    useRecommendationStore.getState().setS3Key("uploads/abc.webm");
    mockHook.mockReturnValue(baseHook());
    const user = userEvent.setup();

    render(<RecommendationPanel />);

    const cta = screen.getByRole("button", { name: /추천 받기/ });
    expect(cta).toBeDisabled();

    await user.click(screen.getByRole("radio", { name: "따뜻한" }));
    expect(cta).toBeEnabled();
  });

  it("calls request with the uploaded s3Key and selected label", async () => {
    useRecommendationStore.getState().setS3Key("uploads/xyz.webm");
    const request = vi.fn().mockResolvedValue(null);
    mockHook.mockReturnValue(baseHook({ request }));
    const user = userEvent.setup();

    render(<RecommendationPanel />);

    await user.click(screen.getByRole("radio", { name: "밝은" }));
    await user.click(screen.getByRole("button", { name: /추천 받기/ }));

    expect(request).toHaveBeenCalledWith({
      s3Key: "uploads/xyz.webm",
      timbreLabel: "bright",
    });
  });

  it("resets selection and recommendations when s3Key changes (re-upload)", async () => {
    useRecommendationStore.getState().setS3Key("uploads/first.webm");
    const reset = vi.fn();
    mockHook.mockReturnValue(baseHook({ reset }));
    const user = userEvent.setup();

    const { rerender } = render(<RecommendationPanel />);

    await user.click(screen.getByRole("radio", { name: "따뜻한" }));
    expect(screen.getByRole("radio", { name: "따뜻한" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    // Simulate a new upload completing: s3Key changes.
    act(() => {
      useRecommendationStore.getState().setS3Key("uploads/second.webm");
    });
    rerender(<RecommendationPanel />);

    expect(reset).toHaveBeenCalled();
    for (const r of screen.getAllByRole("radio")) {
      expect(r).toHaveAttribute("aria-checked", "false");
    }
  });

  it("shows a loading CTA and disables the selector while analyzing", () => {
    useRecommendationStore.getState().setS3Key("uploads/abc.webm");
    mockHook.mockReturnValue(baseHook({ status: "analyzing" }));

    render(<RecommendationPanel />);

    expect(
      screen.getByRole("button", { name: /추천 분석 중/ }),
    ).toBeDisabled();
    // selector disabled prop adds disabled attr to each radio
    for (const r of screen.getAllByRole("radio")) {
      expect(r).toBeDisabled();
    }
  });

  it("renders the result list when status is result", () => {
    useRecommendationStore.getState().setS3Key("uploads/abc.webm");
    mockHook.mockReturnValue(baseHook({ status: "result", items }));

    render(<RecommendationPanel />);

    expect(
      screen.getByRole("list", { name: "추천 곡 목록" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Song A")).toBeInTheDocument();
    expect(screen.getByText("93.00%")).toBeInTheDocument();
  });

  it("shows the error line with code + message when status is error", () => {
    useRecommendationStore.getState().setS3Key("uploads/abc.webm");
    mockHook.mockReturnValue(
      baseHook({
        status: "error",
        errorCode: "EMBEDDING_TIMEOUT",
        errorMessage: "Inference timed out",
      }),
    );

    render(<RecommendationPanel />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("추천 실패 (EMBEDDING_TIMEOUT)");
    expect(alert).toHaveTextContent("Inference timed out");
  });

  it("shows error line without code prefix when code is missing", () => {
    useRecommendationStore.getState().setS3Key("uploads/abc.webm");
    mockHook.mockReturnValue(
      baseHook({
        status: "error",
        errorCode: null,
        errorMessage: "network down",
      }),
    );

    render(<RecommendationPanel />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("추천 실패: network down");
  });
});
