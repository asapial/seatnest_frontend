import { Suspense } from "react";
import { Logo } from "./logo";
import { SiteNavbar } from "./site-navbar";

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-3 px-4">
        <div className="inline-flex items-center gap-2.5">
          <span aria-hidden className="skeleton h-9 w-9 rounded-[11px]" />
          <span className="font-display text-[1.3rem] font-bold leading-none tracking-[-0.03em] text-ink">SeatNest</span>
        </div>
        <div aria-hidden className="skeleton h-9 w-24 rounded-full" />
      </div>
    </header>
  );
}

/** Adds the Suspense boundary Next 16 needs around usePathname in the navbar. */
export function SiteHeader() {
  return (
    <Suspense fallback={<NavbarFallback />}>
      <SiteNavbar />
    </Suspense>
  );
}

export { Logo };
