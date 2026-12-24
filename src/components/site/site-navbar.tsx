"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Menu, X } from "lucide-react";
import { useAuth } from "@/components/providers";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/rooms", label: "Rooms" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/why-seatnest", label: "Why SeatNest" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteNavbar() {
  const { user, status } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4">
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex">
          {LINKS.map((link) => {
            const isActive = link.href === "/rooms" && pathname.startsWith("/rooms");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-mist text-pine-deep" : "text-ink-soft hover:bg-mist/70 hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {status === "loading" ? (
            <div aria-hidden className="skeleton h-9 w-24 rounded-full" />
          ) : user ? (
            <Link href="/dashboard" className={buttonClasses({ variant: "primary", size: "sm" })}>
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm" })}>
                Sign in
              </Link>
              <Link href="/register" className={buttonClasses({ variant: "primary", size: "sm" })}>
                Get started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            className="grid h-10 w-10 place-items-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:border-pine"
          >
            {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>

        {open ? (
          <div
            id="mobile-nav"
            className="animate-fade-in absolute inset-x-0 top-full border-b border-line bg-paper px-4 pb-5 pt-1 shadow-lift md:hidden"
          >
            <nav aria-label="Mobile" className="mx-auto flex w-full max-w-5xl flex-col">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={close}
                  className="rounded-xl px-3 py-3 text-[15px] font-medium text-ink-soft transition-colors hover:bg-mist hover:text-ink"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="mx-auto mt-3 flex w-full max-w-5xl flex-col gap-2 border-t border-line pt-4">
              {status === "loading" ? (
                <div aria-hidden className="skeleton h-10 w-full rounded-full" />
              ) : user ? (
                <Link href="/dashboard" onClick={close} className={buttonClasses({ variant: "primary", size: "md", className: "w-full" })}>
                  <LayoutDashboard className="h-4 w-4" aria-hidden />
                  Go to dashboard
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/login" onClick={close} className={buttonClasses({ variant: "outline", size: "md" })}>
                    Sign in
                  </Link>
                  <Link href="/register" onClick={close} className={buttonClasses({ variant: "primary", size: "md" })}>
                    Get started
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
