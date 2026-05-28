"use client";

/**
 * 음색 선택 → 추천 요청 → 결과 렌더링 오케스트레이션 컴포넌트.
 *
 * - `useRecommendationStore` 의 `s3Key` / `phase` 를 구독해 활성화 시점을 결정합니다.
 * - 실제 요청 흐름은 `useRecommendations` 훅이 책임집니다 (이 컴포넌트는 UI만 담당).
 */

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";

import { RecommendationList } from "@/components/RecommendationList";
import { TimbreSelector } from "@/components/TimbreSelector";
import { Button } from "@/components/ui/button";
import { useRecommendations } from "@/hooks/use-recommendations";
import { useRecommendationStore } from "@/lib/store/recommendation";
import type { TimbreLabel } from "@/lib/timbre";

export function RecommendationPanel() {
  const s3Key = useRecommendationStore((s) => s.s3Key);
  const recommendations = useRecommendations();
  const resetRecommendations = recommendations.reset;

  const [selected, setSelected] = useState<TimbreLabel | null>(null);

  // 새 업로드(=s3Key 변경) 가 들어오면 이전 결과/선택을 초기화합니다.
  // 첫 마운트 시점에는 아직 의미 있는 값이 없으므로 1회 skip.
  const prevS3KeyRef = useRef<string | null>(s3Key);
  useEffect(() => {
    if (prevS3KeyRef.current === s3Key) return;
    prevS3KeyRef.current = s3Key;
    setSelected(null);
    resetRecommendations();
  }, [s3Key, resetRecommendations]);

  const hasUpload = Boolean(s3Key);
  const isAnalyzing = recommendations.status === "analyzing";
  const isResult = recommendations.status === "result";
  const isError = recommendations.status === "error";
  const canRequest = hasUpload && selected !== null && !isAnalyzing;

  const handleRequest = async () => {
    if (!s3Key || !selected) return;
    await recommendations.request({ s3Key, timbreLabel: selected });
  };

  return (
    <section
      aria-label="음색 기반 추천 패널"
      className="w-full max-w-xl rounded-2xl border border-border/60 bg-card/60 p-6 shadow-sm backdrop-blur md:p-8"
    >
      <div className="flex flex-col gap-5">
        <header className="text-left">
          <h2 className="text-lg font-semibold">음색을 골라보세요</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            업로드한 목소리와 가장 어울리는 음색 분위기를 선택하면, 비슷한
            곡을 추천해드려요.
          </p>
        </header>

        {!hasUpload ? (
          <PendingHint />
        ) : (
          <TimbreSelector
            value={selected}
            onChange={setSelected}
            disabled={isAnalyzing}
          />
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            size="lg"
            onClick={handleRequest}
            disabled={!canRequest}
            className="bg-brand-600 text-white hover:bg-brand-700"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                추천 분석 중…
              </>
            ) : (
              <>
                <Sparkles className="size-4" />
                추천 받기
              </>
            )}
          </Button>
        </div>

        {isError && recommendations.errorMessage ? (
          <ErrorLine
            message={
              recommendations.errorCode
                ? `추천 실패 (${recommendations.errorCode}): ${recommendations.errorMessage}`
                : `추천 실패: ${recommendations.errorMessage}`
            }
          />
        ) : null}

        {isResult ? (
          <RecommendationList items={recommendations.items} />
        ) : null}
      </div>
    </section>
  );
}

function PendingHint() {
  return (
    <p
      role="status"
      className="rounded-xl border border-dashed border-border/60 bg-card/40 p-4 text-sm text-muted-foreground"
    >
      먼저 위에서 녹음을 마치고 업로드해주세요. 업로드가 끝나면 음색 선택이
      활성화됩니다.
    </p>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400"
    >
      <AlertCircle className="size-4 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
