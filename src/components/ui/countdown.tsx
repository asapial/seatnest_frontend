"use client";

import { useEffect, useRef } from "react";
import { useCountdown } from "@/lib/hooks";
import { cn, formatCountdown } from "@/lib/utils";

export interface CountdownProps {
  expiresAt: string | null | undefined;
  onExpire?: () => void;
  className?: string;
  expiredLabel?: string;
}

/** Ticking mm:ss / h m countdown for booking holds. */
export function Countdown({ expiresAt, onExpire, className, expiredLabel = "Expired" }: CountdownProps) {
  const { msLeft, expired, ready } = useCountdown(expiresAt);
  const firedRef = useRef(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  useEffect(() => {
    if (!expired || firedRef.current) return;
    firedRef.current = true;
    const id = window.setTimeout(() => onExpireRef.current?.(), 0);
    return () => window.clearTimeout(id);
  }, [expired]);

  if (!expiresAt || !ready || msLeft === null) {
    return (
      <span className={cn("font-mono tabular text-ink-muted", className)} aria-label="Time remaining loading">
        --:--
      </span>
    );
  }

  if (expired) {
    return <span className={cn("font-medium text-danger", className)}>{expiredLabel}</span>;
  }

  return (
    <span className={cn("font-mono tabular font-semibold text-ink", className)}>
      {formatCountdown(msLeft)}
    </span>
  );
}
