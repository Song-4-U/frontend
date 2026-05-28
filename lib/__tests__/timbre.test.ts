import { describe, expect, it } from "vitest";

import { createMockRecommendationsResponse } from "@/lib/mock-data";
import {
  TIMBRE_LABELS,
  TIMBRE_META_LIST,
  getTimbreMeta,
  isTimbreLabel,
} from "@/lib/timbre";

describe("timbre", () => {
  it("exposes the canonical label list", () => {
    expect(TIMBRE_LABELS).toEqual(["warm", "bright", "airy"]);
  });

  it("returns metadata aligned with TIMBRE_LABELS order", () => {
    expect(TIMBRE_META_LIST.map((m) => m.label)).toEqual([
      "warm",
      "bright",
      "airy",
    ]);
    for (const meta of TIMBRE_META_LIST) {
      expect(meta.displayName.length).toBeGreaterThan(0);
      expect(meta.description.length).toBeGreaterThan(0);
    }
  });

  it("getTimbreMeta returns the right entry", () => {
    expect(getTimbreMeta("warm").displayName).toBe("따뜻한");
    expect(getTimbreMeta("bright").displayName).toBe("밝은");
    expect(getTimbreMeta("airy").displayName).toBe("공기감 있는");
  });

  it("isTimbreLabel narrows valid strings", () => {
    expect(isTimbreLabel("warm")).toBe(true);
    expect(isTimbreLabel("bright")).toBe(true);
    expect(isTimbreLabel("airy")).toBe(true);
  });

  it("isTimbreLabel rejects everything else", () => {
    expect(isTimbreLabel("dark")).toBe(false);
    expect(isTimbreLabel("WARM")).toBe(false);
    expect(isTimbreLabel("")).toBe(false);
    expect(isTimbreLabel(null)).toBe(false);
    expect(isTimbreLabel(undefined)).toBe(false);
    expect(isTimbreLabel(123)).toBe(false);
    expect(isTimbreLabel({})).toBe(false);
  });

  it("mock-data tracks only use canonical TIMBRE_LABELS values", () => {
    // 백엔드 enum 변경 시 mock 데이터가 isTimbreLabel 가드를 우회하지 않도록 잠금.
    for (const label of TIMBRE_LABELS) {
      const res = createMockRecommendationsResponse(label, 50);
      for (const item of res.items) {
        expect(isTimbreLabel(item.timbre_label)).toBe(true);
      }
    }
  });
});
