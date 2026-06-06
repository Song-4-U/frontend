"use client";

import { Play, Pause, Mic2 } from "lucide-react";
import { useState, useRef } from "react";
import type { VoiceMatch } from "@/types/api";

export function VoiceMatchCard({ match }: { match: VoiceMatch }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
  };

  const formattedSimilarity = (match.similarity * 100).toFixed(1);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-card/45 p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-500/30 hover:bg-card/70 hover:shadow-md md:p-6">
      {/* Background Gradient decoration */}
      <div className="absolute -right-16 -top-16 h-36 w-36 rounded-full bg-brand-500/5 blur-3xl" />

      <div className="flex items-center gap-4">
        {/* Playback Trigger (Left) */}
        {match.audio_url ? (
          <button
            onClick={togglePlay}
            aria-label={isPlaying ? "일시정지" : "재생"}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white shadow transition-transform active:scale-95 hover:bg-brand-600"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 fill-current translate-x-0.5" />
            )}
          </button>
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Mic2 className="h-5 w-5" />
          </div>
        )}

        {/* Info (Center) */}
        <div className="flex-1 min-w-0 text-left">
          <h3 className="truncate text-base font-semibold tracking-tight text-foreground">
            {match.display_name}
          </h3>
          <p className="truncate text-sm text-muted-foreground">음색 트윈</p>
        </div>

        {/* Similarity Score (Right) */}
        <div className="text-right">
          <span className="text-lg font-bold text-brand-600 tabular-nums">
            {formattedSimilarity}%
          </span>
          <p className="text-[10px] text-muted-foreground tracking-wide uppercase">
            Similarity
          </p>
        </div>
      </div>

      {/* Badges (Timbre, Vocal Range, etc.) */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        <span className="inline-flex items-center rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-inset ring-brand-700/10 dark:bg-brand-900/20 dark:text-brand-300 dark:ring-brand-500/20">
          🎙️ {match.timbre_label}
        </span>
        {match.gender && (
          <span className="inline-flex items-center rounded-md bg-neutral-50 px-2 py-0.5 text-xs font-medium text-neutral-600 ring-1 ring-inset ring-neutral-500/10 dark:bg-neutral-900/20 dark:text-neutral-400 dark:ring-neutral-400/20">
            {match.gender === "male" ? "♂ 남성" : "♀ 여성"}
          </span>
        )}
        {match.vocal_range && (
          <span className="inline-flex items-center rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-700/10 dark:bg-purple-900/20 dark:text-purple-300 dark:ring-purple-500/20">
            🎼 {match.vocal_range}
          </span>
        )}
      </div>

      {/* Hidden audio element */}
      {match.audio_url && (
        <audio
          ref={audioRef}
          src={match.audio_url}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          preload="none"
        />
      )}
    </div>
  );
}
