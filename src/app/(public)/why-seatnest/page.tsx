import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Timer } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Why SeatNest",
  description: "Why students and hostel managers choose SeatNest for verified, double-booking-free seats.",
};

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Verified listings, real seats",
    body: "Every hostel and room is reviewed before it appears in public search. Live seat counts reflect real database state, never stale spreadsheets.",
  },
  {
    icon: Timer,
    title: "Atomic holds, zero double-booking",
    body: "When you pick a seat, SeatNest locks it atomically for 30 minutes while you pay. No two students can claim the same bed.",
  },
  {
    icon: Lock,
    title: "Secure payments & clear refunds",
    body: "Stripe PaymentIntent verification happens directly with Stripe on confirmation. If a booking is cancelled or rejected after payment, refunds are tracked explicitly.",
  },
  {
    icon: CheckCircle2,
    title: "One calm timeline",
    body: "From Hold to Awaiting approval to Approved, every status change is visible to both the student and the manager with optional notes.",
  },
];

export default function WhySeatNestPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">Why SeatNest</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Built to replace the group-chat hostel hunt.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft">
          Finding a student seat should not take ten phone calls, duplicate deposits, or guesswork. SeatNest brings
          discovery, seat holds, payments, and manager approvals into one transparent workflow.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        {PILLARS.map((item) => {
          const Icon = item.icon;
          return (
            <section key={item.title} className="rounded-3xl border border-line bg-card p-6 shadow-card">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-mist text-pine">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 font-display text-xl font-semibold text-ink">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.body}</p>
            </section>
          );
        })}
      </div>

      <div className="mt-12 rounded-3xl border border-line bg-pine-deep p-8 text-paper shadow-lift sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-semibold">Ready to find your room?</h2>
          <p className="mt-1 text-sm text-paper/75">Browse live availability across Dhaka in seconds.</p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3 sm:mt-0">
          <Link href="/rooms" className={buttonClasses({ variant: "accent", size: "md" })}>
            Browse rooms
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/register" className={buttonClasses({ variant: "outline", size: "md", className: "border-paper/25 text-paper hover:bg-paper/10" })}>
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
