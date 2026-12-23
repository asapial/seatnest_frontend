import type { ChartDatum } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

/* ── Horizontal bars ─────────────────────────────────────────────────────── */

export interface HorizontalBarItem {
  label: string;
  value: number;
  /** Optional right-hand caption, e.g. "12/20 seats". */
  secondary?: string;
  /** Explicit width 0–100 (e.g. an occupancy percentage). */
  percent?: number;
  tone?: "pine" | "marigold" | "brick";
}

const BAR_TONES = {
  pine: "bg-pine",
  marigold: "bg-marigold-deep",
  brick: "bg-brick",
} as const;

export function HorizontalBars({
  items,
  formatValue = formatNumber,
  emptyLabel = "Nothing to chart yet.",
  className,
}: {
  items: HorizontalBarItem[];
  formatValue?: (value: number) => string;
  emptyLabel?: string;
  className?: string;
}) {
  if (items.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong bg-paper/60 px-4 py-8 text-center text-sm text-ink-muted">
        {emptyLabel}
      </p>
    );
  }

  const max = Math.max(...items.map((item) => item.value), 0);

  return (
    <ul className={cn("space-y-4", className)}>
      {items.map((item, index) => {
        const raw = item.percent ?? (max > 0 ? (item.value / max) * 100 : 0);
        const width = item.value <= 0 && !item.percent ? 0 : Math.min(100, Math.max(3, raw));
        return (
          <li key={`${item.label}-${index}`}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-ink">{item.label}</span>
              <span className="shrink-0 font-mono text-[13px] tabular text-ink-soft">
                {item.secondary ?? formatValue(item.value)}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper-deep">
              <div
                className={cn("h-full rounded-full transition-[width] duration-500", BAR_TONES[item.tone ?? "pine"])}
                style={{ width: `${width}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Column chart ────────────────────────────────────────────────────────── */

export function ColumnChart({
  data,
  formatValue = formatNumber,
  emptyLabel = "Nothing to chart yet.",
  className,
}: {
  data: ChartDatum[];
  formatValue?: (value: number) => string;
  emptyLabel?: string;
  className?: string;
}) {
  const visible = data.filter((item) => Number.isFinite(item.value));
  const max = Math.max(...visible.map((item) => item.value), 0);

  if (visible.length === 0 || max <= 0) {
    return (
      <p className="rounded-2xl border border-dashed border-line-strong bg-paper/60 px-4 py-8 text-center text-sm text-ink-muted">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div
      role="img"
      aria-label={visible.map((item) => `${item.label}: ${formatValue(item.value)}`).join(", ")}
      className={cn("flex h-56 items-stretch gap-2 sm:gap-3", className)}
    >
      {visible.map((item, index) => {
        const percent = Math.max(4, (Math.max(0, item.value) / max) * 100);
        return (
          <div
            key={`${item.label}-${index}`}
            title={`${item.label}: ${formatValue(item.value)}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5"
          >
            <span className="shrink-0 font-mono text-[11px] tabular text-ink-muted">{formatValue(item.value)}</span>
            <div className="relative w-full flex-1">
              <div
                className="absolute bottom-0 left-1/2 w-full max-w-10 -translate-x-1/2 rounded-t-lg bg-pine/85 transition-[height] duration-500"
                style={{ height: `${percent}%` }}
              />
            </div>
            <span className="w-full shrink-0 truncate text-center text-[11px] text-ink-muted">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ── Segmented bar (share of total) ──────────────────────────────────────── */

export interface Segment {
  label: string;
  value: number;
  barClassName: string;
  dotClassName: string;
}

export function SegmentedBar({
  segments,
  formatValue = formatNumber,
  className,
}: {
  segments: Segment[];
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const total = segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);

  return (
    <div className={className}>
      <div
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${formatValue(segment.value)}`).join(", ")}
        className="flex h-3.5 w-full overflow-hidden rounded-full bg-paper-deep"
      >
        {total > 0
          ? segments
              .filter((segment) => segment.value > 0)
              .map((segment) => (
                <div
                  key={segment.label}
                  className={cn("h-full", segment.barClassName)}
                  style={{ width: `${(segment.value / total) * 100}%` }}
                />
              ))
          : null}
      </div>
      <ul className="mt-4 space-y-2.5">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-ink-soft">
              <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", segment.dotClassName)} />
              {segment.label}
            </span>
            <span className="font-mono text-[13px] tabular text-ink">
              <span className="font-semibold">{formatValue(segment.value)}</span>
              <span className="ml-2 text-ink-muted">
                {total > 0 ? `${Math.round((segment.value / total) * 100)}%` : "0%"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
