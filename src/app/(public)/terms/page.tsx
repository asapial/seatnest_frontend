import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "SeatNest terms of service for students, managers, and visitors.",
};

const SECTIONS = [
  {
    title: "1. Accounts and eligibility",
    body: "You must provide accurate name, email, phone, and gender information when applying for a seat. You are responsible for keeping your password and authenticator codes secure.",
  },
  {
    title: "2. Seat holds and bookings",
    body: "Creating a booking holds the selected seat for 30 minutes. Unpaid holds expire automatically and release the seat for other students. Students may hold only one active booking at a time.",
  },
  {
    title: "3. Payments and refunds",
    body: "Payments are processed securely via Stripe PaymentIntents. If a paid booking is cancelled or rejected by a hostel manager, the refund is flagged as pending and completed manually by an administrator.",
  },
  {
    title: "4. Hostel listings",
    body: "Managers must list accurate rent, gender eligibility, and facilities. SeatNest administrators may deactivate listings that violate platform standards.",
  },
  {
    title: "5. Acceptable use",
    body: "Do not attempt to bypass authentication, scrape private user data, or disrupt seat availability locks. Accounts violating these terms may be suspended.",
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">Legal</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Terms of service
        </h1>
        <p className="mt-3 text-sm text-ink-muted">Last updated: December 24, 2026</p>

        <div className="mt-8 space-y-6">
          {SECTIONS.map((section) => (
            <section key={section.title} className="rounded-3xl border border-line bg-card p-6 shadow-card">
              <h2 className="font-display text-lg font-semibold text-ink">{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{section.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
