/**
 * 음색(timbre) 라벨 단일 진실의 원천.
 *
 * - AI 분류 모델 출력(Husky / Normal / Clear)과 mock 데이터를 기준으로 합니다.
 * - 백엔드 enum 합의가 끝나면 이 파일만 갱신해 전 화면에 반영합니다.
 */

export const TIMBRE_LABELS = ["Husky", "Normal", "Clear"] as const;

export type TimbreLabel = (typeof TIMBRE_LABELS)[number];

export interface TimbreMeta {
  label: TimbreLabel;
  /** 사용자에게 보여줄 한국어 이름 */
  displayName: string;
  /** 한 줄 설명 (선택 카드/툴팁용) */
  description: string;
}

const META: Record<TimbreLabel, TimbreMeta> = {
  Husky: {
    label: "Husky",
    displayName: "허스키",
    description: "깊고 거칠게 울리는 저음. 감성·발라드에 어울려요",
  },
  Normal: {
    label: "Normal",
    displayName: "노멀",
    description: "균형 잡힌 중성 톤. 다양한 장르에 무난하게 맞아요",
  },
  Clear: {
    label: "Clear",
    displayName: "클리어",
    description: "맑고 투명한 고음. 팝·인디에 잘 어울려요",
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
