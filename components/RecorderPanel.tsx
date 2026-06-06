"use client";

/**
 * 녹음/재녹음/업로드 및 자동 분석 흐름을 처리하는 도메인 컴포넌트.
 *
 * 상태는 `useRecorder`, `useUpload` 두 훅에서 관리하며,
 * 업로드 완료 즉시 AI 음색 분석 및 음색 트윈 매칭을 자동 트리거합니다.
 */

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mic,
  RefreshCw,
  Square,
  Upload,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { UploadProgress } from "@/components/UploadProgress";
import { useRecorder } from "@/hooks/use-recorder";
import { useUpload } from "@/hooks/use-upload";
import { useRecommendationStore } from "@/lib/store/recommendation";
import { getVoiceMatches, ApiError } from "@/lib/api";

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function RecorderPanel() {
  const recorder = useRecorder();
  const upload = useUpload();
  const store = useRecommendationStore();

  const isRequesting = recorder.status === "requesting";
  const isRecording = recorder.status === "recording";
  const isRecorded = recorder.status === "recorded";
  const isUploading =
    upload.status === "presigning" || upload.status === "uploading";
  const isUploadDone = upload.status === "done";
  const isAnalyzing = store.phase === "analyzing";
  const canUpload = Boolean(recorder.audioBlob && recorder.contentType);

  const handleStart = () => {
    upload.reset();
    store.setMatches([]);
    void recorder.start();
  };

  const handleStop = () => {
    recorder.stop();
  };

  const handleReRecord = () => {
    upload.reset();
    recorder.reset();
    store.setMatches([]);
    void recorder.start();
  };

  const handleUpload = async () => {
    if (!recorder.audioBlob || !recorder.contentType) return;
    if (store.saveProfile && !store.displayName?.trim()) {
      store.setError(
        "DISPLAY_NAME_REQUIRED",
        "프로필을 저장하려면 표시 이름을 입력해주세요.",
      );
      return;
    }
    const res = await upload.upload(recorder.audioBlob, recorder.contentType);
    if (res && res.s3Key) {
      await handleMatch(res.s3Key);
    }
  };

  const handleMatch = async (s3Key: string) => {
    store.setPhase("analyzing");
    try {
      const response = await getVoiceMatches({
        s3_key: s3Key,
        display_name: store.displayName || undefined,
        save_profile: store.saveProfile || undefined,
        gender: store.gender || undefined,
        vocal_range: store.vocalRange || undefined,
        top_k: store.topK,
      });
      store.setPredictedTimbreLabel(response.query.predicted_timbre_label);
      store.setSavedProfileId(response.saved_profile_id);
      store.setMatches(response.matches);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "VOICE_MATCH_FAILED";
      const msg =
        err instanceof Error
          ? err.message
          : "음색 트윈을 찾는 중 오류가 발생했습니다.";
      store.setError(code, msg);
    }
  };

  return (
    <section
      aria-label="음성 녹음 패널"
      className="w-full max-w-xl rounded-2xl border border-border/60 bg-card/60 p-6 shadow-sm backdrop-blur md:p-8"
    >
      <div className="flex flex-col items-center gap-6 text-center">
        {/* Status indicator */}
        <StatusLine
          isRequesting={isRequesting}
          isRecording={isRecording}
          isRecorded={isRecorded}
          isAnalyzing={isAnalyzing}
          durationMs={recorder.durationMs}
        />

        {/* Dynamic Controls based on State */}
        {isAnalyzing ? (
          <div className="flex flex-col items-center justify-center py-6 gap-3">
            <Loader2 className="h-12 w-12 text-brand-500 animate-spin" />
            <div className="flex items-center gap-1.5 text-sm font-medium text-brand-600 animate-pulse">
              <Sparkles className="h-4 w-4" />
              <span>목소리에서 음색을 추출하고 있습니다…</span>
            </div>
          </div>
        ) : !isRecorded ? (
          <div className="w-full flex flex-col items-center gap-6">
            {/* Matching Options */}
            <div className="w-full space-y-4 rounded-xl border border-border/40 bg-muted/30 p-4 text-left">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                ⚙️ 매칭 필터 옵션 (선택)
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-medium text-muted-foreground mb-1">
                    성별
                  </label>
                  <select
                    value={store.gender || ""}
                    onChange={(e) => store.setGender(e.target.value || null)}
                    className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="">선택 안함</option>
                    <option value="male">남성</option>
                    <option value="female">여성</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-muted-foreground mb-1">
                    음역대
                  </label>
                  <select
                    value={store.vocalRange || ""}
                    onChange={(e) => store.setVocalRange(e.target.value || null)}
                    className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm focus:border-brand-500 focus:outline-none"
                  >
                    <option value="">선택 안함</option>
                    <option value="soprano">Soprano</option>
                    <option value="alto">Alto</option>
                    <option value="tenor">Tenor</option>
                    <option value="baritone">Baritone</option>
                    <option value="bass">Bass</option>
                  </select>
                </div>
              </div>

              {/* Profile save (consent) */}
              <div className="space-y-2 border-t border-border/40 pt-3">
                <div>
                  <label
                    htmlFor="display-name"
                    className="block text-[10px] font-medium text-muted-foreground mb-1"
                  >
                    표시 이름
                  </label>
                  <input
                    id="display-name"
                    type="text"
                    value={store.displayName || ""}
                    onChange={(e) => store.setDisplayName(e.target.value || null)}
                    placeholder="예: Alex"
                    className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs shadow-sm focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <label className="flex items-start gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={store.saveProfile}
                    onChange={(e) => store.setSaveProfile(e.target.checked)}
                    className="mt-0.5 size-3.5 rounded border-input accent-brand-600"
                  />
                  <span>
                    내 음색을 프로필로 저장(동의)하고 다른 사용자의 음색 트윈 후보로
                    공개합니다.
                  </span>
                </label>
              </div>
            </div>

            <RecordButton
              isRecording={isRecording}
              isRequesting={isRequesting}
              disabled={isUploading}
              onStart={handleStart}
              onStop={handleStop}
            />
          </div>
        ) : (
          <PlaybackControls
            audioUrl={recorder.audioUrl}
            isUploading={isUploading}
            isUploadDone={isUploadDone}
            canUpload={canUpload}
            onReRecord={handleReRecord}
            onUpload={handleUpload}
          />
        )}

        {(isUploading || isUploadDone) && !isAnalyzing && (
          <UploadProgress
            progress={upload.progress}
            done={isUploadDone}
            label={
              upload.status === "presigning"
                ? "업로드 준비 중…"
                : upload.status === "done"
                  ? "S3 업로드 완료"
                  : "S3 업로드 중"
            }
          />
        )}

        {recorder.error ? <ErrorLine message={recorder.error} /> : null}
        {upload.errorMessage ? (
          <ErrorLine
            message={
              upload.errorCode
                ? `업로드 실패 (${upload.errorCode}): ${upload.errorMessage}`
                : `업로드 실패: ${upload.errorMessage}`
            }
          />
        ) : null}
        {store.errorMessage ? <ErrorLine message={store.errorMessage} /> : null}

        <p className="text-xs text-muted-foreground">
          포맷: {recorder.contentType ?? "audio/webm (자동 선택)"} · 마이크 권한이 필요합니다.
        </p>
      </div>
    </section>
  );
}

function StatusLine({
  isRequesting,
  isRecording,
  isRecorded,
  isAnalyzing,
  durationMs,
}: {
  isRequesting: boolean;
  isRecording: boolean;
  isRecorded: boolean;
  isAnalyzing: boolean;
  durationMs: number;
}) {
  if (isAnalyzing) {
    return (
      <div className="flex items-center gap-2 text-sm text-brand-600 dark:text-brand-400 font-medium">
        <Loader2 className="size-4 animate-spin text-brand-500" />
        AI 음색 분류 모델 분석 중…
      </div>
    );
  }

  if (isRecording) {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-red-600 dark:text-red-400">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
        </span>
        <span className="tabular-nums">녹음 중 · {formatDuration(durationMs)}</span>
      </div>
    );
  }

  if (isRequesting) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        마이크 권한 요청 중…
      </div>
    );
  }

  if (isRecorded) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
        <span className="tabular-nums">
          녹음 완료 · {formatDuration(durationMs)}
        </span>
      </div>
    );
  }

  return (
    <p className="text-sm text-muted-foreground">
      아래 버튼을 눌러 녹음을 시작하세요.
    </p>
  );
}

function RecordButton({
  isRecording,
  isRequesting,
  disabled,
  onStart,
  onStop,
}: {
  isRecording: boolean;
  isRequesting: boolean;
  disabled: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  return (
    <button
      type="button"
      onClick={isRecording ? onStop : onStart}
      disabled={isRequesting || disabled}
      aria-label={isRecording ? "녹음 정지" : "녹음 시작"}
      className={[
        "grid h-20 w-20 place-items-center rounded-full text-white shadow-lg transition-all",
        "focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
        "disabled:cursor-not-allowed disabled:opacity-60",
        isRecording
          ? "scale-105 bg-red-500 hover:bg-red-600"
          : "bg-brand-600 hover:bg-brand-700",
      ].join(" ")}
    >
      {isRequesting ? (
        <Loader2 className="size-8 animate-spin" />
      ) : isRecording ? (
        <Square className="size-7 fill-current" />
      ) : (
        <Mic className="size-8" />
      )}
    </button>
  );
}

function PlaybackControls({
  audioUrl,
  isUploading,
  isUploadDone,
  canUpload,
  onReRecord,
  onUpload,
}: {
  audioUrl: string | null;
  isUploading: boolean;
  isUploadDone: boolean;
  canUpload: boolean;
  onReRecord: () => void;
  onUpload: () => void;
}) {
  return (
    <div className="w-full space-y-4">
      {audioUrl ? (
        <audio
          controls
          src={audioUrl}
          preload="metadata"
          className="w-full"
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={onReRecord}
          disabled={isUploading}
        >
          <RefreshCw className="size-4" />
          다시 녹음
        </Button>
        <Button
          type="button"
          size="lg"
          onClick={onUpload}
          disabled={isUploading || isUploadDone || !canUpload}
          className="bg-brand-600 text-white hover:bg-brand-700"
        >
          {isUploading ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              업로드 중…
            </>
          ) : isUploadDone ? (
            <>
              <CheckCircle2 className="size-4" />
              업로드 완료
            </>
          ) : (
            <>
              <Upload className="size-4" />
              음색 트윈 찾기
            </>
          )}
        </Button>
      </div>
    </div>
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
