"use client";

/**
 * 음색 라벨 선택 라디오 그룹.
 *
 * - 단일 선택 (시각적으로는 카드, 의미적으로는 radio group)
 * - WAI-ARIA radio group 규칙 준수:
 *   - 그룹 안에서 tabbable 한 라디오는 하나만 (roving tabindex)
 *   - ArrowLeft/Up = 이전, ArrowRight/Down = 다음, Home/End = 양 끝
 *   - 화살표로 이동 시 즉시 선택을 변경
 * - shadcn 외부 의존성 없이 button + role=radio 로 구현
 */

import { useRef, type KeyboardEvent } from "react";

import { cn } from "@/lib/utils";
import {
  TIMBRE_META_LIST,
  type TimbreLabel,
  type TimbreMeta,
} from "@/lib/timbre";

interface TimbreSelectorProps {
  value: TimbreLabel | null;
  onChange: (label: TimbreLabel) => void;
  disabled?: boolean;
  className?: string;
}

export function TimbreSelector({
  value,
  onChange,
  disabled = false,
  className,
}: TimbreSelectorProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // roving tabindex: 선택된 항목 1개만 tab 진입점. 선택 없으면 첫 번째.
  const focusableIndex =
    value !== null
      ? TIMBRE_META_LIST.findIndex((m) => m.label === value)
      : 0;

  const moveFocus = (nextIndex: number) => {
    const total = TIMBRE_META_LIST.length;
    const wrapped = ((nextIndex % total) + total) % total;
    const next = TIMBRE_META_LIST[wrapped];
    onChange(next.label);
    buttonRefs.current[wrapped]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (disabled) return;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        moveFocus(idx + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        moveFocus(idx - 1);
        break;
      case "Home":
        event.preventDefault();
        moveFocus(0);
        break;
      case "End":
        event.preventDefault();
        moveFocus(TIMBRE_META_LIST.length - 1);
        break;
      default:
        break;
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="음색 선택"
      className={cn(
        "grid w-full gap-3 sm:grid-cols-3",
        disabled && "opacity-60",
        className,
      )}
    >
      {TIMBRE_META_LIST.map((meta, idx) => (
        <TimbreOption
          key={meta.label}
          ref={(el) => {
            buttonRefs.current[idx] = el;
          }}
          meta={meta}
          selected={value === meta.label}
          disabled={disabled}
          tabIndex={idx === focusableIndex ? 0 : -1}
          onSelect={() => onChange(meta.label)}
          onKeyDown={(e) => handleKeyDown(e, idx)}
        />
      ))}
    </div>
  );
}

interface TimbreOptionProps {
  ref: (el: HTMLButtonElement | null) => void;
  meta: TimbreMeta;
  selected: boolean;
  disabled: boolean;
  tabIndex: number;
  onSelect: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

function TimbreOption({
  ref,
  meta,
  selected,
  disabled,
  tabIndex,
  onSelect,
  onKeyDown,
}: TimbreOptionProps) {
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={meta.displayName}
      tabIndex={tabIndex}
      disabled={disabled}
      onClick={onSelect}
      onKeyDown={onKeyDown}
      className={cn(
        "group flex w-full flex-col items-start gap-1 rounded-xl border p-4 text-left transition",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300",
        "disabled:cursor-not-allowed",
        selected
          ? "border-brand-500 bg-brand-50/70 shadow-sm ring-1 ring-brand-200 dark:bg-brand-900/30 dark:ring-brand-800"
          : "border-border/60 bg-card/60 hover:border-brand-300/70 hover:bg-brand-50/40 dark:hover:bg-brand-900/20",
      )}
    >
      <span
        className={cn(
          "text-sm font-semibold",
          selected
            ? "text-brand-700 dark:text-brand-300"
            : "text-foreground",
        )}
      >
        {meta.displayName}
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground">
        {meta.description}
      </span>
    </button>
  );
}
