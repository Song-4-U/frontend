/**
 * 음색(timbre) 라벨 단일 진실의 원천.
 *
 * - 백엔드 enum 합의가 끝나면 이 파일만 갱신해 전 화면에 반영합니다.
 *   참고: docs/FRONTEND_TODO.md "백엔드와 합의 필요한 항목"
 * - 현재 값은 `lib/mock-data.ts` 의 `MOCK_TRACKS` 에서 사용 중인 라벨과 정렬되어 있습니다.
 */

export const TIMBRE_LABELS = ["warm", "bright", "airy"] as const;

export type TimbreLabel = (typeof TIMBRE_LABELS)[number];

export interface TimbreMeta {
  label: TimbreLabel;
  /** 사용자에게 보여줄 한국어 이름 */
  displayName: string;
  /** 한 줄 설명 (선택 카드/툴팁용) */
  description: string;
}

const META: Record<TimbreLabel, TimbreMeta> = {
  warm: {
    label: "warm",
    displayName: "따뜻한",
    description: "부드럽고 포근한 중저음. 감성 발라드에 어울려요",
  },
  bright: {
    label: "bright",
    displayName: "밝은",
    description: "또렷하고 청량한 고음. 팝/시티팝과 잘 맞아요",
  },
  airy: {
    label: "airy",
    displayName: "공기감 있는",
    description: "부드럽게 흩어지는 호흡감. 어쿠스틱·재즈에 어울려요",
  },
};

export const TIMBRE_META_LIST: readonly TimbreMeta[] = TIMBRE_LABELS.map(
  (label) => META[label],
);

export function getTimbreMeta(label: TimbreLabel): TimbreMeta {
  return META[label];
}

export function isTimbreLabel(value: unknown): value is TimbreLabel {
  return (
    typeof value === "string" &&
    (TIMBRE_LABELS as readonly string[]).includes(value)
  );
}
