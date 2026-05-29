"use client";

import { useRecommendationStore } from "@/lib/store/recommendation";
import { SongCard } from "@/components/ui/SongCard";
import { Button } from "@/components/ui/button";
import { RotateCcw, Sparkles } from "lucide-react";

export function RecommendationList() {
  const recommendations = useRecommendationStore((s) => s.recommendations);
  const predictedTimbreLabel = useRecommendationStore((s) => s.predictedTimbreLabel);
  const reset = useRecommendationStore((s) => s.reset);
  const gender = useRecommendationStore((s) => s.gender);
  const vocalRange = useRecommendationStore((s) => s.vocalRange);
  const genre = useRecommendationStore((s) => s.genre);

  if (recommendations.length === 0) return null;

  return (
    <section className="w-full max-w-2xl space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 border-b border-border/60 pb-5 md:flex-row md:items-center">
        <div className="text-left">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-500 animate-pulse" />
            <h2 className="text-2xl font-bold tracking-tight">음색 분석 및 추천 곡</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            당신의 목소리에서{" "}
            <span className="font-semibold text-brand-600 dark:text-brand-400">
              「{predictedTimbreLabel}」
            </span>{" "}
            음색이 감지되었습니다. 어울리는 곡들을 감상해 보세요.
          </p>

          {/* Applied filters summary */}
          {(gender || vocalRange || genre) && (
            <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-muted-foreground items-center">
              <span>적용된 옵션:</span>
              {gender && <span className="bg-muted px-2 py-0.5 rounded-full">{gender === "male" ? "남성" : "여성"}</span>}
              {vocalRange && <span className="bg-muted px-2 py-0.5 rounded-full">{vocalRange}</span>}
              {genre && <span className="bg-muted px-2 py-0.5 rounded-full">{genre}</span>}
            </div>
          )}
        </div>

        <Button
          onClick={reset}
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          다시 분석하기
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2">
        {recommendations.map((song) => (
          <SongCard key={song.id} item={song} />
        ))}
      </div>
    </section>
  );
}
