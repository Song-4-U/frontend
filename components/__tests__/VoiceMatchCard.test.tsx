import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { VoiceMatchCard } from "@/components/VoiceMatchCard";
import type { VoiceMatch } from "@/types/api";

const baseMatch: VoiceMatch = {
  id: "abc",
  display_name: "Aria",
  timbre_label: "Husky",
  similarity: 0.9231,
};

describe("VoiceMatchCard", () => {
  it("renders display name and similarity formatted to 2 decimals", () => {
    render(<VoiceMatchCard match={baseMatch} rank={1} />);
    expect(screen.getByText("Aria")).toBeInTheDocument();
    expect(screen.getByText("92.31%")).toBeInTheDocument();
  });

  it("shows the Korean timbre display name when label is known", () => {
    render(<VoiceMatchCard match={baseMatch} rank={1} />);
    expect(screen.getByText(/음색 · 허스키/)).toBeInTheDocument();
  });

  it("hides timbre row when label is not in the canonical enum", () => {
    render(
      <VoiceMatchCard
        match={{ ...baseMatch, timbre_label: "unknown_label" }}
        rank={2}
      />,
    );
    expect(screen.queryByText(/음색 ·/)).not.toBeInTheDocument();
  });

  it("renders the rank badge with the given rank", () => {
    render(<VoiceMatchCard match={baseMatch} rank={7} />);
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("exposes a descriptive aria-label combining rank/display name", () => {
    render(<VoiceMatchCard match={baseMatch} rank={1} />);
    expect(
      screen.getByLabelText("1위 음색 트윈: Aria"),
    ).toBeInTheDocument();
  });

  it("clamps similarity above 1 to 100%", () => {
    render(<VoiceMatchCard match={{ ...baseMatch, similarity: 1.5 }} rank={1} />);
    expect(screen.getByText("100.00%")).toBeInTheDocument();
  });

  it("renders '-' for non-finite similarity", () => {
    render(
      <VoiceMatchCard match={{ ...baseMatch, similarity: Number.NaN }} rank={1} />,
    );
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});
