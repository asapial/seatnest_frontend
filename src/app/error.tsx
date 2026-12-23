"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, TriangleAlert } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";

export default function RootError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-paper px-4 py-16 text-center">
      <div className="grid h-16 w-16 place-items-center rounded-2xl bg-danger-soft text-danger">
        <TriangleAlert className="h-8 w-8" aria-hidden />
      </div>
      <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
        Something went wrong
      </p>
      <h1 className="mt-2 max-w-xl text-balance font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        This page hit an unexpected snag
      </h1>
      <p className="mt-3 max-w-md text-pretty text-[15px] leading-relaxed text-ink-muted">
        The trouble is on our side, not yours. Try loading this page again — if it keeps happening, head back home
        and try another route.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
        <Button variant="primary" size="md" onClick={() => retry()}>
          <RefreshCw className="h-4 w-4" aria-hidden />
          Try again
        </Button>
        <Link href="/" className={buttonClasses({ variant: "outline", size: "md" })}>
          <Home className="h-4 w-4" aria-hidden />
          Back to home
        </Link>
      </div>
    </div>
  );
}
