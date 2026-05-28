import { describe, expect, it } from "vitest";

import { formatSimilarity } from "@/lib/format";

describe("formatSimilarity", () => {
  it("formats a typical similarity to 2 decimal place percent", () => {
    expect(formatSimilarity(0.9231)).toBe("92.31%");
    expect(formatSimilarity(0.5)).toBe("50.00%");
  });

  it("clamps values below 0 to 0", () => {
    expect(formatSimilarity(-0.5)).toBe("0.00%");
  });

  it("clamps values above 1 to 100", () => {
    expect(formatSimilarity(1.5)).toBe("100.00%");
  });

  it("supports a custom number of fraction digits", () => {
    expect(formatSimilarity(0.9876, { fractionDigits: 0 })).toBe("99%");
    expect(formatSimilarity(0.9876, { fractionDigits: 4 })).toBe("98.7600%");
  });

  it("falls back to '-' for non-finite numbers", () => {
    expect(formatSimilarity(Number.NaN)).toBe("-");
    expect(formatSimilarity(Number.POSITIVE_INFINITY)).toBe("-");
    expect(formatSimilarity(Number.NEGATIVE_INFINITY)).toBe("-");
  });

  it("handles exact boundaries", () => {
    expect(formatSimilarity(0)).toBe("0.00%");
    expect(formatSimilarity(1)).toBe("100.00%");
  });
});
