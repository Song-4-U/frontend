"use client";

/**
 * 추천 곡 1건을 표시하는 카드.
 *
 * - 순위(rank), 제목/아티스트, 음색 라벨, 유사도 % 를 한 줄에 보여줍니다.
 * - 표시 규칙: 유사도는 소수 둘째 자리 % (`lib/format.ts`)
 */

import { Music2 } from "lucide-react";

import { formatSimilarity } from "@/lib/format";
import { getTimbreMeta, isTimbreLabel } from "@/lib/timbre";
import { cn } from "@/lib/utils";
import type { RecommendationItem } from "@/types/api";

interface SongCardProps {
  item: RecommendationItem;
  rank: number;
  className?: string;
}

export function SongCard({ item, rank, className }: SongCardProps) {
  const timbre = isTimbreLabel(item.timbre_label)
    ? getTimbreMeta(item.timbre_label)
    : null;

  return (
    <article
      className={cn(
        "flex items-center gap-4 rounded-xl border border-border/60 bg-card/60 p-4 shadow-sm",
        className,
      )}
      aria-label={`${rank}위 추천 곡: ${item.title} — ${item.artist}`}
    >
      <RankBadge rank={rank} />

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-semibold text-foreground">
          {item.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">{item.artist}</p>
        {timbre ? (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Music2 className="size-3" aria-hidden="true" />
            <span>음색 · {timbre.displayName}</span>
          </p>
        ) : null}
      </div>

      <SimilarityBadge value={item.similarity} />
    </article>
  );
}

function RankBadge({ rank }: { rank: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full font-semibold tabular-nums",
        rank <= 3
          ? "bg-brand-600 text-white"
          : "bg-muted text-muted-foreground",
      )}
    >
      {rank}
    </span>
  );
}

function SimilarityBadge({ value }: { value: number }) {
  const display = formatSimilarity(value);
  return (
    <span
      className="inline-flex shrink-0 items-center rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
      aria-label={`유사도 ${display}`}
    >
      {display}
    </span>
  );
}
