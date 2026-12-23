import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ResultTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONES: Record<ResultTone, { badge: string; border: string }> = {
  success: { badge: "bg-success-soft text-success", border: "border-success/25" },
  warning: { badge: "bg-warning-soft text-warning", border: "border-marigold-deep/30" },
  danger: { badge: "bg-danger-soft text-danger", border: "border-brick/25" },
  info: { badge: "bg-info-soft text-info", border: "border-line" },
  neutral: { badge: "bg-mist text-pine", border: "border-line" },
};

/** Centered outcome panel used by payment result and checkout state pages. */
export function ResultPanel({
  icon,
  tone = "info",
  eyebrow,
  title,
  description,
  children,
  actions,
  footer,
  className,
}: {
  icon: ReactNode;
  tone?: ResultTone;
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const palette = TONES[tone];
  return (
    <section className={cn("rounded-3xl border bg-card p-5 shadow-card sm:p-7", palette.border, className)}>
      <div className="flex flex-col items-center text-center">
        <span className={cn("grid h-14 w-14 place-items-center rounded-2xl", palette.badge)}>
          {icon}
        </span>
        {eyebrow ? (
          <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-1.5 text-balance font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">
          {title}
        </h2>
        {description ? (
          <p className="mt-2.5 max-w-xl text-pretty text-sm leading-relaxed text-ink-soft sm:text-[15px]">
            {description}
          </p>
        ) : null}
        {children ? <div className="mt-5 w-full max-w-md text-left">{children}</div> : null}
        {actions ? (
          <div className="mt-6 flex w-full flex-wrap items-center justify-center gap-2.5">{actions}</div>
        ) : null}
      </div>
      {footer ? <div className="mt-6 border-t border-line/70 pt-5">{footer}</div> : null}
    </section>
  );
}
