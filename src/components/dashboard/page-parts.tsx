import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── Page header ─────────────────────────────────────────────────────────── */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-pine">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1.5 text-balance font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/* ── Back link ───────────────────────────────────────────────────────────── */

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-lg text-sm font-medium text-ink-soft transition-colors hover:text-pine"
    >
      <ChevronLeft className="h-4 w-4" aria-hidden />
      {children}
    </Link>
  );
}

/* ── Card ────────────────────────────────────────────────────────────────── */

export function DashCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  const hasHeader = Boolean(title || action || description);
  return (
    <section className={cn("rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6", className)}>
      {hasHeader ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">{title}</h2>
            ) : null}
            {description ? <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p> : null}
          </div>
          {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn(hasHeader ? "mt-4" : "", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ── Stat card ───────────────────────────────────────────────────────────── */

export type StatTone = "pine" | "marigold" | "brick" | "info";

const STAT_TONES: Record<StatTone, string> = {
  pine: "bg-mist text-pine",
  marigold: "bg-marigold-soft text-warning",
  brick: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "pine",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
}) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium leading-snug text-ink-muted">{label}</p>
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", STAT_TONES[tone])}>
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </span>
      </div>
      <p className="mt-2.5 break-words font-display text-2xl font-semibold tracking-tight text-ink sm:text-[1.7rem]">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs leading-relaxed text-ink-muted">{hint}</p> : null}
    </div>
  );
}

/* ── Detail rows ─────────────────────────────────────────────────────────── */

export function DetailItem({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}
