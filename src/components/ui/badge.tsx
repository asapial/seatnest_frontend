import type { ReactNode } from "react";
import type { Tone } from "@/lib/types";
import { cn } from "@/lib/utils";

const TONES: Record<Tone, string> = {
  success: "border-success/25 bg-success-soft text-success",
  warning: "border-marigold-deep/30 bg-warning-soft text-warning",
  danger: "border-brick/25 bg-danger-soft text-danger",
  info: "border-info/20 bg-info-soft text-info",
  neutral: "border-line bg-paper-deep text-ink-soft",
  accent: "border-marigold-deep/35 bg-marigold-soft text-warning",
};

const DOTS: Record<Tone, string> = {
  success: "bg-success",
  warning: "bg-marigold-deep",
  danger: "bg-brick",
  info: "bg-info",
  neutral: "bg-ink-muted",
  accent: "bg-marigold-deep",
};

export interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = "neutral", dot = false, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", DOTS[tone])} /> : null}
      {children}
    </span>
  );
}
