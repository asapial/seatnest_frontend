import Link from "next/link";
import { Logo } from "./logo";

// Kept static so the footer can prerender under Cache Components.
const COPYRIGHT_YEAR = 2026;

const COLUMNS: Array<{ title: string; links: Array<{ href: string; label: string }> }> = [
  {
    title: "Explore",
    links: [
      { href: "/rooms", label: "Browse rooms" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/why-seatnest", label: "Why SeatNest" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create account" },
      { href: "/dashboard/student", label: "Student dashboard" },
      { href: "/dashboard/manager", label: "Manager dashboard" },
    ],
  },
  {
    title: "Support & Legal",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/terms", label: "Terms of service" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-pine-deep text-paper">
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-paper/70">
              Find your seat without the group-chat chase. Verified hostel rooms, a short hold while you decide, and
              one clear status from application to move-in.
            </p>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/45">
              Dhaka · Bangladesh
            </p>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-marigold">{column.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.href}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="text-sm text-paper/75 transition-colors hover:text-paper"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-paper/10 pt-6 text-xs text-paper/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {COPYRIGHT_YEAR} SeatNest. Built for calmer move-ins.</p>
          <p>Listings are reviewed by hostel managers before they go live.</p>
        </div>
      </div>
    </footer>
  );
}
