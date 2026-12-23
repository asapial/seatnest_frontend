import Link from "next/link";
import { Compass, Home } from "lucide-react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center">
        <section className="w-full bg-paper">
          <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-20 text-center sm:py-28">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-mist text-pine">
              <Compass className="h-8 w-8" aria-hidden />
            </div>
            <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
              Error 404
            </p>
            <h1 className="mt-2 max-w-xl text-balance font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              We couldn&apos;t find that page
            </h1>
            <p className="mt-3 max-w-lg text-pretty text-[15px] leading-relaxed text-ink-muted">
              The link may be outdated, or the room might have been taken off the market. Head back to the listings
              and find a seat that&apos;s still free.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
              <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
                <Compass className="h-4 w-4" aria-hidden />
                Browse rooms
              </Link>
              <Link href="/" className={buttonClasses({ variant: "outline", size: "md" })}>
                <Home className="h-4 w-4" aria-hidden />
                Back to home
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
