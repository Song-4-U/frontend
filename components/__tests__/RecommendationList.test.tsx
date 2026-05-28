import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RecommendationList } from "@/components/RecommendationList";
import type { RecommendationItem } from "@/types/api";

const items: RecommendationItem[] = [
  {
    id: "1",
    title: "Song A",
    artist: "Artist A",
    timbre_label: "warm",
    similarity: 0.95,
  },
  {
    id: "2",
    title: "Song B",
    artist: "Artist B",
    timbre_label: "bright",
    similarity: 0.9,
  },
  {
    id: "3",
    title: "Song C",
    artist: "Artist C",
    timbre_label: "airy",
    similarity: 0.85,
  },
];

describe("RecommendationList", () => {
  it("renders the empty state when items are empty", () => {
    render(<RecommendationList items={[]} />);
    expect(
      screen.getByText("아직 추천 결과가 없습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("renders one list item per recommendation in order", () => {
    render(<RecommendationList items={items} />);
    const list = screen.getByRole("list", { name: "추천 곡 목록" });
    const listItems = within(list).getAllByRole("listitem");
    expect(listItems).toHaveLength(3);

    expect(
      within(listItems[0]).getByText("Song A"),
    ).toBeInTheDocument();
    expect(
      within(listItems[1]).getByText("Song B"),
    ).toBeInTheDocument();
    expect(
      within(listItems[2]).getByText("Song C"),
    ).toBeInTheDocument();
  });

  it("assigns rank starting at 1 by display order", () => {
    render(<RecommendationList items={items} />);
    expect(
      screen.getByLabelText("1위 추천 곡: Song A — Artist A"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("2위 추천 곡: Song B — Artist B"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("3위 추천 곡: Song C — Artist C"),
    ).toBeInTheDocument();
  });

  it("accepts a custom aria-label", () => {
    render(<RecommendationList items={items} ariaLabel="유사곡 결과" />);
    expect(screen.getByRole("list")).toHaveAttribute(
      "aria-label",
      "유사곡 결과",
    );
  });
});
