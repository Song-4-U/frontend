import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { MatchList } from "@/components/MatchList";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { VoiceMatch } from "@/types/api";

const matches: VoiceMatch[] = [
  {
    id: "1",
    display_name: "Aria",
    timbre_label: "Husky",
    similarity: 0.95,
  },
  {
    id: "2",
    display_name: "Coda",
    timbre_label: "Clear",
    similarity: 0.9,
  },
];

beforeEach(() => {
  useRecommendationStore.getState().reset();
});

describe("MatchList", () => {
  it("renders nothing when matches are empty", () => {
    const { container } = render(<MatchList />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders the predicted timbre label and match cards", () => {
    useRecommendationStore.setState({
      matches,
      predictedTimbreLabel: "Husky",
      phase: "result",
    });

    render(<MatchList />);

    expect(
      screen.getByRole("heading", { name: "음색 트윈 매칭 결과" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/「Husky」/)).toBeInTheDocument();
    expect(screen.getByText("Aria")).toBeInTheDocument();
    expect(screen.getByText("Coda")).toBeInTheDocument();
  });

  it("shows the saved-profile notice when a profile was saved", () => {
    useRecommendationStore.setState({
      matches,
      predictedTimbreLabel: "Husky",
      savedProfileId: "saved-uuid",
      phase: "result",
    });

    render(<MatchList />);

    expect(
      screen.getByText(/내 음색 프로필이 매칭 풀에 저장되었습니다/),
    ).toBeInTheDocument();
  });

  it("shows applied filter chips when gender or vocal range are set", () => {
    useRecommendationStore.setState({
      matches,
      predictedTimbreLabel: "Husky",
      gender: "female",
      vocalRange: "alto",
      phase: "result",
    });

    render(<MatchList />);

    expect(screen.getByText("적용된 옵션:")).toBeInTheDocument();
    expect(screen.getByText("여성")).toBeInTheDocument();
    expect(screen.getByText("alto")).toBeInTheDocument();
  });

  it("resets the flow when '다시 분석하기' is clicked", async () => {
    useRecommendationStore.setState({
      matches,
      predictedTimbreLabel: "Husky",
      phase: "result",
    });

    const { default: userEvent } = await import("@testing-library/user-event");
    const user = userEvent.setup();
    render(<MatchList />);

    await user.click(screen.getByRole("button", { name: /다시 분석하기/ }));

    const store = useRecommendationStore.getState();
    expect(store.matches).toEqual([]);
    expect(store.phase).toBe("idle");
  });
});
