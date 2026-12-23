"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
  disabled?: boolean;
}

function pageWindow(page: number, totalPages: number): number[] {
  const size = Math.min(5, totalPages);
  const start = Math.min(Math.max(1, page - 2), Math.max(1, totalPages - size + 1));
  return Array.from({ length: size }, (_, index) => start + index);
}

export function Pagination({ page, totalPages, onPageChange, className, disabled = false }: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  if (safeTotal <= 1) return null;
  const current = Math.min(Math.max(1, page), safeTotal);
  const pages = pageWindow(current, safeTotal);

  return (
    <nav aria-label="Pagination" className={cn("flex flex-wrap items-center justify-between gap-3 pt-2", className)}>
      <p className="text-[13px] text-ink-muted">
        Page <span className="font-semibold text-ink">{current}</span> of {safeTotal}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={disabled || current <= 1}
          aria-label="Previous page"
          className="grid h-9 w-9 place-items-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:border-pine hover:bg-mist disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        {pages.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            disabled={disabled}
            aria-current={item === current ? "page" : undefined}
            aria-label={`Page ${item}`}
            className={cn(
              "h-9 min-w-9 rounded-full px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              item === current
                ? "bg-pine text-paper"
                : "border border-transparent text-ink-soft hover:border-line-strong hover:bg-card",
            )}
          >
            {item}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onPageChange(current + 1)}
          disabled={disabled || current >= safeTotal}
          aria-label="Next page"
          className="grid h-9 w-9 place-items-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:border-pine hover:bg-mist disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </nav>
  );
}
