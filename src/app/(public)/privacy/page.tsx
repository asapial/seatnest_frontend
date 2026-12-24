import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How SeatNest collects, uses, and protects your personal information.",
};

const SECTIONS = [
  {
    title: "1. Data we collect",
    body: "We collect account details (name, email, hashed password), profile fields needed for bookings (phone, gender, optional photo URL), and booking/payment metadata.",
  },
  {
    title: "2. How we use your data",
    body: "Your information is used to verify accounts via email OTP, enforce gender-matched room eligibility, notify managers of applications, and record payment receipts.",
  },
  {
    title: "3. Security and cookies",
    body: "Sessions use httpOnly cookies with short-lived access tokens and rotating refresh tokens. Optional TOTP two-factor authentication adds an extra layer of protection.",
  },
  {
    title: "4. Payment data",
    body: "SeatNest never stores full card numbers. Card processing is handled by Stripe.",
  },
  {
    title: "5. Your controls",
    body: "You can update your profile, change your password, enable or disable 2FA, or contact support to request account deletion.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-pine">Legal</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Privacy policy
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
