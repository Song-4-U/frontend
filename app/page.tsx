"use client";

import { RecorderPanel } from "@/components/RecorderPanel";
import { MatchList } from "@/components/MatchList";
import { useRecommendationStore } from "@/lib/store/recommendation";

export default function Home() {
  const phase = useRecommendationStore((s) => s.phase);
  const showResults = phase === "result";

  return (
    <section className="flex w-full max-w-3xl flex-col items-center justify-center px-4 py-12 text-center md:py-16">
      <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-300">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
        AI 음색 기반 음색 트윈 매칭 서비스
      </span>

      <h1 className="text-balance text-4xl font-bold tracking-tight md:text-5xl">
        당신의 목소리와 닮은
        <br />
        <span className="bg-gradient-to-r from-brand-500 to-brand-700 bg-clip-text text-transparent">
          음색 트윈을 찾아드릴게요
        </span>
      </h1>

      <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
        잠시 목소리를 들려주세요. 음색을 분석해 나와 가장 닮은 음색을 가진 듀엣
        파트너를 찾아드립니다.
      </p>

      <div className="mt-10 w-full flex justify-center">
        {!showResults ? <RecorderPanel /> : <MatchList />}
      </div>
    </section>
  );
}
