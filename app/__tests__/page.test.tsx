import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Home from "@/app/page";
import { useRecommendationStore } from "@/lib/store/recommendation";

vi.mock("@/components/RecorderPanel", () => ({
  RecorderPanel: () => (
    <div data-testid="mock-recorder-panel">RECORDER_PANEL_MOCK</div>
  ),
}));

vi.mock("@/components/RecommendationList", () => ({
  RecommendationList: () => (
    <div data-testid="mock-recommendation-list">RECOMMENDATION_LIST_MOCK</div>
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
      "노래를 찾아드릴게요",
    );
  });

  it("renders the service badge", () => {
    render(<Home />);
    expect(
      screen.getByText(/AI 음색 기반 개인화 추천 서비스/),
    ).toBeInTheDocument();
  });

  it("renders the hero description copy", () => {
    render(<Home />);
    expect(
      screen.getByText(/잠시 노래를 흥얼거려 보세요\./),
    ).toBeInTheDocument();
  });

  it("mounts the RecorderPanel when there are no results yet", () => {
    render(<Home />);
    expect(screen.getByTestId("mock-recorder-panel")).toBeInTheDocument();
    expect(
      screen.queryByTestId("mock-recommendation-list"),
    ).not.toBeInTheDocument();
  });

  it("mounts the RecommendationList when phase is 'result'", () => {
    useRecommendationStore.getState().setPhase("result");
    render(<Home />);
    expect(screen.getByTestId("mock-recommendation-list")).toBeInTheDocument();
    expect(
      screen.queryByTestId("mock-recorder-panel"),
    ).not.toBeInTheDocument();
  });
});
