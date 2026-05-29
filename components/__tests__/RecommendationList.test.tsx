import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { RecommendationList } from "@/components/RecommendationList";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { RecommendationItem } from "@/types/api";

const items: RecommendationItem[] = [
  {
    id: "1",
    title: "Song A",
    artist: "Artist A",
    timbre_label: "Husky",
    similarity: 0.95,
  },
  {
    id: "2",
    title: "Song B",
    artist: "Artist B",
    timbre_label: "Clear",
    similarity: 0.9,
  },
];

beforeEach(() => {
  useRecommendationStore.getState().reset();
});

describe("RecommendationList", () => {
  it("renders nothing when recommendations are empty", () => {
    const { container } = render(<RecommendationList />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders the predicted timbre label and song cards", () => {
    useRecommendationStore.setState({
      recommendations: items,
      predictedTimbreLabel: "Husky",
      phase: "result",
    });

    render(<RecommendationList />);

    expect(
      screen.getByRole("heading", { name: "음색 분석 및 추천 곡" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/「Husky」/)).toBeInTheDocument();
    expect(screen.getByText("Song A")).toBeInTheDocument();
    expect(screen.getByText("Song B")).toBeInTheDocument();
  });

  it("shows applied filter chips when gender or genre are set", () => {
    useRecommendationStore.setState({
      recommendations: items,
      predictedTimbreLabel: "Husky",
      gender: "female",
      genre: "Ballad",
      phase: "result",
    });

    render(<RecommendationList />);

    expect(screen.getByText("적용된 옵션:")).toBeInTheDocument();
    expect(screen.getByText("여성")).toBeInTheDocument();
    expect(screen.getByText("Ballad")).toBeInTheDocument();
  });

  it("resets the flow when '다시 분석하기' is clicked", async () => {
    useRecommendationStore.setState({
      recommendations: items,
      predictedTimbreLabel: "Husky",
      phase: "result",
    });

    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    render(<RecommendationList />);

    await user.click(screen.getByRole("button", { name: /다시 분석하기/ }));

    const store = useRecommendationStore.getState();
    expect(store.recommendations).toEqual([]);
    expect(store.phase).toBe("idle");
  });
});
