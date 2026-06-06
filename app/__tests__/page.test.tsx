import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { useRecommendationStore } from "@/lib/store/recommendation";

vi.mock("@/components/RecorderPanel", () => ({
  RecorderPanel: () => (
    <div data-testid="mock-recorder-panel">RECORDER_PANEL_MOCK</div>
  ),
}));

vi.mock("@/components/MatchList", () => ({
  MatchList: () => (
    <div data-testid="mock-match-list">MATCH_LIST_MOCK</div>
  ),
}));

beforeEach(() => {
  useRecommendationStore.getState().reset();
});

afterEach(() => {
  useRecommendationStore.getState().reset();
});

describe("Home page", () => {
  it("renders the hero heading", () => {
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "당신의 목소리와 닮은",
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "음색 트윈을 찾아드릴게요",
    );
  });

  it("renders the service badge", () => {
    render(<Home />);
    expect(
      screen.getByText(/AI 음색 기반 음색 트윈 매칭 서비스/),
    ).toBeInTheDocument();
  });

  it("renders the hero description copy", () => {
    render(<Home />);
    expect(
      screen.getByText(/잠시 목소리를 들려주세요\./),
    ).toBeInTheDocument();
  });

  it("mounts the RecorderPanel when there are no results yet", () => {
    render(<Home />);
    expect(screen.getByTestId("mock-recorder-panel")).toBeInTheDocument();
    expect(
      screen.queryByTestId("mock-match-list"),
    ).not.toBeInTheDocument();
  });

  it("mounts the MatchList when phase is 'result'", () => {
    useRecommendationStore.getState().setPhase("result");
    render(<Home />);
    expect(screen.getByTestId("mock-match-list")).toBeInTheDocument();
    expect(
      screen.queryByTestId("mock-recorder-panel"),
    ).not.toBeInTheDocument();
  });
});
