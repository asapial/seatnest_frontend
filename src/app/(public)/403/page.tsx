import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LayoutDashboard, ShieldAlert } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Access denied",
  description: "Your account doesn't have access to that part of SeatNest.",
};

export default function ForbiddenPage() {
  return (
    <section className="bg-paper">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-20 text-center sm:py-28">
        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-danger-soft text-danger">
          <ShieldAlert className="h-8 w-8" aria-hidden />
        </div>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">Error 403</p>
        <h1 className="mt-2 max-w-xl text-balance font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          This part of SeatNest isn&apos;t for your account
        </h1>
        <p className="mt-3 max-w-lg text-pretty text-[15px] leading-relaxed text-ink-muted">
          You&apos;re signed in, but this dashboard belongs to a different role. Your own dashboard has everything
          your account can use — student bookings, manager hostels, or the admin console.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <Link href="/dashboard" className={buttonClasses({ variant: "primary", size: "md" })}>
            <LayoutDashboard className="h-4 w-4" aria-hidden />
            Go to my dashboard
          </Link>
          <Link href="/" className={buttonClasses({ variant: "outline", size: "md" })}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to home
          </Link>
        </div>
      </div>
    </section>
  );
}
