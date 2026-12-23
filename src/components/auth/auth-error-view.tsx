"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound, TriangleAlert } from "lucide-react";
import { GoogleButton } from "@/components/auth/auth-parts";
import { buttonClasses } from "@/components/ui/button";
import { loginHref, sanitizeNextPath } from "@/lib/next-path";

export function AuthErrorView() {
  const searchParams = useSearchParams();
  const message =
    searchParams.get("message")?.trim() ||
    searchParams.get("error")?.trim() ||
    "We couldn't finish signing you in with Google. The request may have expired or been cancelled.";
  const nextParam = searchParams.get("next");
  const safeNext = nextParam ? sanitizeNextPath(nextParam, "") : "";

  return (
    <section className="bg-paper">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-16 text-center sm:py-24">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-danger-soft text-danger">
          <TriangleAlert className="h-8 w-8" aria-hidden />
        </div>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
          Sign-in interrupted
        </p>
        <h1 className="mt-2 max-w-xl text-balance font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          That sign-in didn&apos;t go through
        </h1>
        <p className="mt-3 max-w-lg text-pretty text-[15px] leading-relaxed text-ink-muted">{message}</p>

        <div className="mt-8 w-full max-w-sm rounded-3xl border border-line bg-card p-5 text-left shadow-card sm:p-6">
          <p className="text-sm font-medium text-ink">Try one of these instead</p>
          <div className="mt-3 space-y-2.5">
            <GoogleButton next={safeNext || null} />
            <Link
              href={loginHref(safeNext || null)}
              className={buttonClasses({ variant: "primary", size: "md", className: "w-full" })}
            >
              <KeyRound className="h-4 w-4" aria-hidden />
              Sign in with email &amp; password
            </Link>
            <Link
              href="/"
              className={buttonClasses({ variant: "ghost", size: "md", className: "w-full" })}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
