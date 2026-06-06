"use client";

/**
 * 음색 트윈 1명을 표시하는 콤팩트 카드.
 *
 * - 순위(rank), 표시 이름, 음색 라벨, 유사도 % 를 한 줄에 보여줍니다.
 * - 표시 규칙: 유사도는 소수 둘째 자리 % (`lib/format.ts`)
 */

import { Mic2 } from "lucide-react";

import { formatSimilarity } from "@/lib/format";
import { getTimbreMeta, isTimbreLabel } from "@/lib/timbre";
import { cn } from "@/lib/utils";
import type { VoiceMatch } from "@/types/api";

interface VoiceMatchCardProps {
  match: VoiceMatch;
  rank: number;
  className?: string;
}

export function VoiceMatchCard({ match, rank, className }: VoiceMatchCardProps) {
  const timbre = isTimbreLabel(match.timbre_label)
    ? getTimbreMeta(match.timbre_label)
    : null;

  return (
    <article
      className={cn(
        "flex items-center gap-4 rounded-xl border border-border/60 bg-card/60 p-4 shadow-sm",
        className,
      )}
      aria-label={`${rank}위 음색 트윈: ${match.display_name}`}
    >
      <RankBadge rank={rank} />

      <div className="flex min-w-0 flex-1 flex-col">
        <p className="truncate text-sm font-semibold text-foreground">
          {match.display_name}
        </p>
        {timbre ? (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Mic2 className="size-3" aria-hidden="true" />
            <span>음색 · {timbre.displayName}</span>
          </p>
        ) : null}
      </div>

      <SimilarityBadge value={match.similarity} />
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
