"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { consumeFlash } from "@/lib/flash";

/** Returns `value` once it has stayed unchanged for `delay` ms. */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/** Ticking clock (ms since epoch) that only runs while `active` is true. */
export function useNow(active: boolean, intervalMs = 1000): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const kick = window.setTimeout(() => setNow(Date.now()), 0);
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
    };
  }, [active, intervalMs]);
  return now;
}

/** Reads the one-shot flash message left by the previous page. */
export function useFlash(): string | null {
  const [flash, setFlash] = useState<string | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const message = consumeFlash();
      if (message) setFlash(message);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  return flash;
}

/* ── Countdown ───────────────────────────────────────────────────────────── */

export interface CountdownState {
  msLeft: number | null;
  expired: boolean;
  /** True once the first client-side tick has arrived. */
  ready: boolean;
}

export function useCountdown(target: string | null | undefined): CountdownState {
  const targetTime = target ? new Date(target).getTime() : Number.NaN;
  const valid = Number.isFinite(targetTime);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!valid) return;
    const kick = window.setTimeout(() => setNow(Date.now()), 0);
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(id);
    };
  }, [valid, target]);

  if (!valid) return { msLeft: null, expired: false, ready: false };
  if (now === null) return { msLeft: null, expired: false, ready: false };
  const msLeft = Math.max(0, targetTime - now);
  return { msLeft, expired: msLeft <= 0, ready: true };
}

/* ── Data fetching ───────────────────────────────────────────────────────── */

export interface ApiDataResult<T> {
  data: T | null;
  error: unknown;
  loading: boolean;
  /** Re-runs the loader while keeping the current data on screen. */
  refetch: () => void;
  setData: (updater: T | ((previous: T | null) => T | null)) => void;
}

interface InternalState<T> {
  key: string | null;
  data: T | null;
  error: unknown;
  loading: boolean;
}

/**
 * Small client-side data hook:
 * - `key` identifies the request. Changing it shows the loading state and
 *   drops the stale payload; pass `null` to pause fetching.
 * - The latest `loader` closure is always used, so callers don't need memoised
 *   fetchers.
 * - Stale responses from previous keys are ignored.
 */
export function useApiData<T>(key: string | null, loader: () => Promise<T>): ApiDataResult<T> {
  const [state, setState] = useState<InternalState<T>>({
    key: null,
    data: null,
    error: null,
    loading: false,
  });
  const [nonce, setNonce] = useState(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    if (key === null) return;
    let active = true;
    const run = loaderRef.current;
    run().then(
      (data) => {
        if (active) setState({ key, data, error: null, loading: false });
      },
      (error) => {
        if (active) {
          setState((previous) => ({
            key,
            data: previous.key === key ? previous.data : null,
            error,
            loading: false,
          }));
        }
      },
    );
    return () => {
      active = false;
    };
  }, [key, nonce]);

  const refetch = useCallback(() => {
    setState((previous) =>
      previous.key === key && key !== null ? { ...previous, loading: true, error: null } : previous,
    );
    setNonce((value) => value + 1);
  }, [key]);

  const setData = useCallback(
    (updater: T | ((previous: T | null) => T | null)) => {
      setState((previous) => {
        if (previous.key !== key || key === null) return previous;
        const next =
          typeof updater === "function"
            ? (updater as (value: T | null) => T | null)(previous.data)
            : updater;
        return { ...previous, data: next };
      });
    },
    [key],
  );

  const current = key !== null && state.key === key;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: key === null ? false : current ? state.loading : true,
    refetch,
    setData,
  };
}
