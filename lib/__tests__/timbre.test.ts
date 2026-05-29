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
    expect(TIMBRE_LABELS).toEqual(["Husky", "Normal", "Clear"]);
  });

  it("returns metadata aligned with TIMBRE_LABELS order", () => {
    expect(TIMBRE_META_LIST.map((m) => m.label)).toEqual([
      "Husky",
      "Normal",
      "Clear",
    ]);
    for (const meta of TIMBRE_META_LIST) {
      expect(meta.displayName.length).toBeGreaterThan(0);
      expect(meta.description.length).toBeGreaterThan(0);
    }
  });

  it("getTimbreMeta returns the right entry", () => {
    expect(getTimbreMeta("Husky").displayName).toBe("허스키");
    expect(getTimbreMeta("Normal").displayName).toBe("노멀");
    expect(getTimbreMeta("Clear").displayName).toBe("클리어");
  });

  it("isTimbreLabel narrows valid strings", () => {
    expect(isTimbreLabel("Husky")).toBe(true);
    expect(isTimbreLabel("Normal")).toBe(true);
    expect(isTimbreLabel("Clear")).toBe(true);
  });

  it("isTimbreLabel rejects everything else", () => {
    expect(isTimbreLabel("warm")).toBe(false);
    expect(isTimbreLabel("HUSKY")).toBe(false);
    expect(isTimbreLabel("")).toBe(false);
    expect(isTimbreLabel(null)).toBe(false);
    expect(isTimbreLabel(undefined)).toBe(false);
    expect(isTimbreLabel(123)).toBe(false);
    expect(isTimbreLabel({})).toBe(false);
  });

  it("mock-data items use canonical timbre labels", () => {
    const res = createMockRecommendationsResponse("female", "soprano", "Ballad", 5);
    expect(isTimbreLabel(res.query.predicted_timbre_label)).toBe(true);
    for (const item of res.items) {
      expect(isTimbreLabel(item.timbre_label)).toBe(true);
    }
  });
});
