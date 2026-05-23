/**
 * 화면 표시용 포맷터.
 */

/**
 * 유사도(0~1)를 사용자에게 보여줄 %로 변환합니다.
 *
 * - 기본 자릿수: 소수 둘째 자리 (예: 0.9231 → "92.31%")
 * - 0 미만/1 초과는 [0, 1] 로 clamp
 * - NaN/±Infinity 는 "-" 로 폴백 (잘못된 값을 UI 가 그대로 노출하지 않도록)
 */
export function formatSimilarity(
  similarity: number,
  options?: { fractionDigits?: number },
): string {
  if (!Number.isFinite(similarity)) return "-";

  const digits = options?.fractionDigits ?? 2;
  const clamped = Math.max(0, Math.min(1, similarity));
  return `${(clamped * 100).toFixed(digits)}%`;
}
