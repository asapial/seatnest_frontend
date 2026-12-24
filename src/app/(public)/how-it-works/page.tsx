import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How it works",
  description: "Four simple steps to book a verified hostel seat on SeatNest.",
};

const STEPS = [
  {
    step: "01",
    title: "Search & filter rooms",
    body: "Filter by area, gender, monthly rent, and AC availability. Every card displays live free seat counts.",
  },
  {
    step: "02",
    title: "Pick your seat & hold it",
    body: "Choose an exact seat from the room grid, set your move-in date and stay length, and lock it with a 30-minute hold.",
  },
  {
    step: "03",
    title: "Pay securely before the timer ends",
    body: "Complete checkout via Stripe PaymentIntent directly inside your dashboard. Your booking moves immediately to Awaiting approval.",
  },
  {
    step: "04",
    title: "Manager review & move-in",
    body: "The hostel manager reviews and approves your application. You track every update and receipt from one place.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">How it works</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Four steps from search to settled in.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft">
          No middlemen, no unconfirmed transfers. SeatNest keeps every step visible so both students and managers stay aligned.
        </p>
      </div>

      <ol className="mt-10 grid gap-5 sm:grid-cols-2">
        {STEPS.map((item) => (
          <li key={item.step} className="rounded-3xl border border-line bg-card p-6 shadow-card">
            <span className="font-mono text-xs font-semibold tracking-[0.18em] text-marigold-deep">
              STEP {item.step}
            </span>
            <h2 className="mt-3 font-display text-xl font-semibold text-ink">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.body}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
          Explore available rooms
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href="/why-seatnest" className={buttonClasses({ variant: "outline", size: "md" })}>
          Why SeatNest
        </Link>
      </div>
    </div>
  );
}
