"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Clock3, ShieldCheck, Wallet } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Logo } from "@/components/site/logo";
import { FullPageLoader } from "@/components/ui/states";
import { safeNextOrFallback } from "@/lib/next-path";

const POINTS = [
  {
    icon: ShieldCheck,
    title: "Verified rooms",
    text: "Every listing is published by a hostel manager on SeatNest.",
  },
  {
    icon: Clock3,
    title: "A short hold while you pay",
    text: "Pick a seat, hold it, then pay before the countdown ends.",
  },
  {
    icon: Wallet,
    title: "One clear status",
    text: "Follow your application from payment to approval and move-in.",
  },
];

export function AuthShell({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  // Signed-in visitors never need to see sign-in forms.
  useEffect(() => {
    if (status !== "authenticated") return;
    window.location.replace(safeNextOrFallback(nextParam));
  }, [status, nextParam]);

  if (status !== "unauthenticated") {
    return (
      <FullPageLoader
        label={status === "authenticated" ? "Taking you to your dashboard…" : "Checking your session…"}
      />
    );
  }

  return (
    <div className="grid min-h-dvh bg-paper lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-pine-deep p-10 text-paper lg:flex xl:p-12">
        <div aria-hidden className="hero-dots pointer-events-none absolute inset-0 opacity-70" />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 -right-24 h-80 w-80 rounded-full bg-marigold/15 blur-3xl"
        />

        <div className="relative">
          <Logo tone="light" />
        </div>

        <div className="relative my-10 max-w-md">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-marigold">
            Your next stay starts here
          </p>
          <h2 className="mt-3 text-balance font-display text-4xl font-semibold leading-[1.08] tracking-tight">
            Find the seat. Hold it. Move in.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-paper/70">
            No endless group chats or unclear deposits. SeatNest keeps your hostel search and application in one calm
            place.
          </p>

          <ul className="mt-8 space-y-5">
            {POINTS.map((point) => (
              <li key={point.title} className="flex items-start gap-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-paper/10 text-marigold">
                  <point.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-semibold text-paper">{point.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-paper/65">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between border-t border-paper/10 pt-5 text-xs text-paper/50">
          <span>Dhaka · Bangladesh</span>
          <span className="font-mono uppercase tracking-[0.18em]">SeatNest</span>
        </div>
      </aside>

      <main className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-8 lg:hidden">
          <Logo />
          <Link href="/" className="text-sm font-medium text-ink-soft transition-colors hover:text-pine">
            ← Back to site
          </Link>
        </header>

        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>

        <footer className="hidden items-center justify-between px-8 py-5 text-xs text-ink-muted sm:flex lg:px-12">
          <span>© SeatNest</span>
          <Link href="/" className="rounded-md font-medium transition-colors hover:text-pine">
            ← Back to home
          </Link>
        </footer>
      </main>
    </div>
  );
}
