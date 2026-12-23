"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { fetchMe, logoutSession } from "@/lib/api/auth";
import { SESSION_EXPIRED_EVENT, resetSessionExpiryGuard } from "@/lib/api/core";
import { readDemoAdminFlag, setDemoAdminFlag } from "@/lib/flash";
import { loginHref } from "@/lib/next-path";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ── Toasts ──────────────────────────────────────────────────────────────── */

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  push: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <Providers>.");
  return context;
}

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (message: string, tone: ToastTone = "info") => {
      if (!message) return;
      nextId.current += 1;
      const id = nextId.current;
      setToasts((previous) => [...previous.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), tone === "error" ? 6000 : 4500);
    },
    [dismiss],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      push,
      success: (message: string) => push(message, "success"),
      error: (message: string) => push(message, "error"),
      info: (message: string) => push(message, "info"),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end sm:px-0"
      >
        {toasts.map((toast) => {
          const Icon = toast.tone === "success" ? CheckCircle2 : toast.tone === "error" ? XCircle : Info;
          return (
            <div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : "status"}
              className={cn(
                "animate-toast-in pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl border bg-card px-3.5 py-3 text-sm shadow-lift",
                toast.tone === "success" && "border-success/25",
                toast.tone === "error" && "border-brick/30",
                toast.tone === "info" && "border-line-strong",
              )}
            >
              <Icon
                aria-hidden
                className={cn(
                  "mt-0.5 h-4.5 w-4.5 shrink-0",
                  toast.tone === "success" && "text-success",
                  toast.tone === "error" && "text-danger",
                  toast.tone === "info" && "text-pine",
                )}
              />
              <p className="flex-1 leading-snug text-ink">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="-mr-1 rounded-lg p-1 text-ink-muted transition-colors hover:bg-mist hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

/* ── Auth ────────────────────────────────────────────────────────────────── */

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  isDemoAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <Providers>.");
  return context;
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [demoFlag, setDemoFlag] = useState(false);
  const inFlight = useRef<Promise<User | null> | null>(null);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    if (!inFlight.current) {
      inFlight.current = fetchMe()
        .then((me) => {
          setUserState(me);
          setStatus("authenticated");
          return me;
        })
        .catch(() => {
          setUserState(null);
          setStatus("unauthenticated");
          return null;
        })
        .finally(() => {
          inFlight.current = null;
        });
    }
    return inFlight.current;
  }, []);

  const setUser = useCallback((next: User | null) => {
    setUserState(next);
    setStatus(next ? "authenticated" : "unauthenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      // Even if the network call fails, client state is cleared below.
    }
    setUserState(null);
    setStatus("unauthenticated");
    setDemoFlag(false);
    setDemoAdminFlag(false);
    resetSessionExpiryGuard();
    // Hard navigation on purpose: it wipes all client state and lets the proxy
    // re-evaluate the (now absent) session cookie from a clean slate.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }, []);

  // Initial session probe: GET /api/v1/auth/me.
  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // sessionStorage is only readable after mount.
  useEffect(() => {
    const id = window.setTimeout(() => setDemoFlag(readDemoAdminFlag()), 0);
    return () => window.clearTimeout(id);
  }, []);

  // When a protected call cannot refresh the 15-minute access token, the API
  // client fires this event; send the visitor to sign in and come back after.
  useEffect(() => {
    const onSessionExpired = () => {
      setUserState(null);
      setStatus("unauthenticated");
      setDemoFlag(false);
      setDemoAdminFlag(false);
      const nextPath = `${window.location.pathname}${window.location.search}`;
      window.location.replace(loginHref(nextPath));
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      refreshUser,
      setUser,
      logout,
      isDemoAdmin: Boolean(user && user.role === "ADMIN" && (user.isDemo || demoFlag)),
    }),
    [user, status, refreshUser, setUser, logout, demoFlag],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* ── Password reset flow state (memory only; never in the URL) ───────────── */

export const RESET_MESSAGE = "If an account exists for that email, we've sent a 6-digit reset code.";

interface ResetPasswordContextValue {
  email: string | null;
  otp: string | null;
  message: string;
  startReset: (email: string) => void;
  verifyOtp: (otp: string) => void;
  clearReset: () => void;
}

const ResetPasswordContext = createContext<ResetPasswordContextValue | null>(null);

export function useResetPassword(): ResetPasswordContextValue {
  const context = useContext(ResetPasswordContext);
  if (!context) throw new Error("useResetPassword must be used inside <Providers>.");
  return context;
}

function ResetPasswordProvider({ children }: { children: ReactNode }) {
  const [reset, setReset] = useState<{ email: string; otp: string | null } | null>(null);

  const startReset = useCallback((email: string) => {
    setReset({ email: email.trim(), otp: null });
  }, []);

  const verifyOtp = useCallback((otp: string) => {
    setReset((previous) => (previous ? { ...previous, otp } : previous));
  }, []);

  const clearReset = useCallback(() => setReset(null), []);

  const value = useMemo<ResetPasswordContextValue>(
    () => ({
      email: reset?.email ?? null,
      otp: reset?.otp ?? null,
      message: RESET_MESSAGE,
      startReset,
      verifyOtp,
      clearReset,
    }),
    [reset, startReset, verifyOtp, clearReset],
  );

  return <ResetPasswordContext.Provider value={value}>{children}</ResetPasswordContext.Provider>;
}

/* ── Root providers ──────────────────────────────────────────────────────── */

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ResetPasswordProvider>
        <AuthProvider>{children}</AuthProvider>
      </ResetPasswordProvider>
    </ToastProvider>
  );
}
