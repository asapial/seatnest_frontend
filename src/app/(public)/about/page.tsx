import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "About SeatNest — calmer student housing discovery and management.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">About SeatNest</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Student housing without the stress.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-soft">
          SeatNest started with a simple observation: finding a safe, affordable hostel seat in Dhaka often relies on
          scattered posts, unclear pricing, and manual spreadsheets.
        </p>
        <p className="mt-3 text-base leading-relaxed text-ink-soft">
          We built a single platform where students see real seat availability, managers manage hostels and
          applications calmly, and admins keep the marketplace trustworthy.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-3">
        <div className="rounded-3xl border border-line bg-card p-6 shadow-card">
          <p className="font-display text-3xl font-semibold text-pine">Real-time</p>
          <p className="mt-2 text-sm text-ink-soft">Seat counts and holds update atomically in the database.</p>
        </div>
        <div className="rounded-3xl border border-line bg-card p-6 shadow-card">
          <p className="font-display text-3xl font-semibold text-pine">Role-based</p>
          <p className="mt-2 text-sm text-ink-soft">Dedicated workspaces for students, managers, and admins.</p>
        </div>
        <div className="rounded-3xl border border-line bg-card p-6 shadow-card">
          <p className="font-display text-3xl font-semibold text-pine">Transparent</p>
          <p className="mt-2 text-sm text-ink-soft">Clear rent breakdown, payment receipts, and review notes.</p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
          Browse rooms
        </Link>
        <Link href="/contact" className={buttonClasses({ variant: "outline", size: "md" })}>
          Contact us
        </Link>
      </div>
    </div>
  );
}
