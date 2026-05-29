import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SongCard } from "@/components/SongCard";
import type { RecommendationItem } from "@/types/api";

const baseItem: RecommendationItem = {
  id: "abc",
  title: "Ocean Drift",
  artist: "Lull",
  timbre_label: "Husky",
  similarity: 0.9231,
};

describe("SongCard", () => {
  it("renders title, artist, and similarity formatted to 2 decimals", () => {
    render(<SongCard item={baseItem} rank={1} />);
    expect(screen.getByText("Ocean Drift")).toBeInTheDocument();
    expect(screen.getByText("Lull")).toBeInTheDocument();
    expect(screen.getByText("92.31%")).toBeInTheDocument();
  });

  it("shows the Korean timbre display name when label is known", () => {
    render(<SongCard item={baseItem} rank={1} />);
    expect(screen.getByText(/음색 · 허스키/)).toBeInTheDocument();
  });

  it("hides timbre row when label is not in the canonical enum", () => {
    render(
      <SongCard
        item={{ ...baseItem, timbre_label: "unknown_label" }}
        rank={2}
      />,
    );
    expect(screen.queryByText(/음색 ·/)).not.toBeInTheDocument();
  });

  it("renders the rank badge with the given rank", () => {
    render(<SongCard item={baseItem} rank={7} />);
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("exposes a descriptive aria-label combining rank/title/artist", () => {
    render(<SongCard item={baseItem} rank={1} />);
    expect(
      screen.getByLabelText("1위 추천 곡: Ocean Drift — Lull"),
    ).toBeInTheDocument();
  });

  it("clamps similarity above 1 to 100%", () => {
    render(<SongCard item={{ ...baseItem, similarity: 1.5 }} rank={1} />);
    expect(screen.getByText("100.00%")).toBeInTheDocument();
  });

  it("renders '-' for non-finite similarity", () => {
    render(
      <SongCard item={{ ...baseItem, similarity: Number.NaN }} rank={1} />,
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});
