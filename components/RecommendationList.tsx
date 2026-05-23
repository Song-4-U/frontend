"use client";

/**
 * 추천 결과 리스트.
 *
 * - 응답으로 받은 순서를 그대로 유지하고, 위에서부터 1위, 2위... 로 라벨링합니다.
 * - 빈 배열은 명시적 empty state로 표시합니다.
 */

import { Inbox } from "lucide-react";

import { SongCard } from "@/components/SongCard";
import { cn } from "@/lib/utils";
import type { RecommendationItem } from "@/types/api";

interface RecommendationListProps {
  items: RecommendationItem[];
  className?: string;
  /** SR 사용자용 보조 라벨 */
  ariaLabel?: string;
}

export function RecommendationList({
  items,
  className,
  ariaLabel = "추천 곡 목록",
}: RecommendationListProps) {
  if (items.length === 0) {
    return <EmptyState className={className} />;
  }

  return (
    <ul
      aria-label={ariaLabel}
      className={cn("flex flex-col gap-2.5", className)}
    >
      {items.map((item, idx) => (
        <li key={item.id}>
          <SongCard item={item} rank={idx + 1} />
        </li>
      ))}
    </ul>
  );
}

function EmptyState({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center gap-2 rounded-xl border border-dashed border-border/60 bg-card/40 p-8 text-center",
        className,
      )}
    >
      <Inbox className="size-6 text-muted-foreground" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">
        아직 추천 결과가 없습니다.
      </p>
    </div>
  );
}
