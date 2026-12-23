"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  BedDouble,
  Building2,
  Check,
  ChevronDown,
  Clock3,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { RoomCard } from "@/components/rooms/room-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, RoomCardsSkeleton, Skeleton } from "@/components/ui/states";
import { getPublicSummary, listRooms } from "@/lib/api/public";
import { useApiData } from "@/lib/hooks";
import type { PublicSummary } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

const FALLBACK_AREAS = ["Mohammadpur", "Mirpur", "Dhanmondi", "Uttara"];

/* ── Hero ────────────────────────────────────────────────────────────────── */

const HERO_SEATS: Array<{ label: string; state: "free" | "held" | "taken" }> = [
  { label: "A1", state: "taken" },
  { label: "A2", state: "free" },
  { label: "A3", state: "free" },
  { label: "A4", state: "taken" },
  { label: "B1", state: "free" },
  { label: "B2", state: "held" },
  { label: "B3", state: "free" },
  { label: "B4", state: "free" },
  { label: "C1", state: "taken" },
  { label: "C2", state: "free" },
  { label: "C3", state: "free" },
  { label: "C4", state: "taken" },
];

function HeroSeatPreview() {
  return (
    <div className="relative mx-auto w-full max-w-sm pb-8 lg:max-w-none lg:pb-0">
      <div className="rounded-[28px] border border-paper/15 bg-paper/[0.07] p-5 shadow-[0_32px_64px_-32px_rgba(0,0,0,0.65)] backdrop-blur-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-marigold">Room A-204</p>
            <p className="mt-1 font-display text-lg font-semibold leading-tight text-paper">
              Sunrise Hostel · Mohammadpur
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-paper/10 px-2.5 py-1 font-mono text-[11px] text-paper/85">
            ৳8,500/mo
          </span>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2.5">
          {HERO_SEATS.map((seat) => (
            <div
              key={seat.label}
              className={cn(
                "flex h-14 flex-col items-center justify-center rounded-xl border",
                seat.state === "taken" && "border-paper/10 bg-paper/5 text-paper/35",
                seat.state === "free" && "border-marigold/40 bg-marigold/10 text-paper",
                seat.state === "held" &&
                  "border-marigold bg-marigold text-ink shadow-[0_0_0_3px_rgba(242,181,68,0.25)]",
              )}
            >
              <span className="font-mono text-[9px] uppercase tracking-wider opacity-70">Seat</span>
              <span className={cn("font-mono text-[13px] font-semibold", seat.state === "taken" && "line-through")}>
                {seat.label}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-paper/65">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-marigold/20 ring-1 ring-marigold/50" /> Free
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-marigold" /> On hold
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-paper/15" /> Taken
          </span>
        </div>
      </div>

      <div className="absolute -bottom-1 -left-2 w-56 rounded-2xl border border-line bg-paper p-3.5 text-ink shadow-lift sm:-left-5 lg:-bottom-7">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-warning">
          <Clock3 className="h-3.5 w-3.5" aria-hidden />
          Seat held for you
        </div>
        <p className="mt-1 font-mono text-2xl font-semibold tabular text-ink">14:52</p>
        <p className="text-[11.5px] text-ink-muted">left to pay · Seat B2</p>
      </div>
    </div>
  );
}

function Hero({
  query,
  onQueryChange,
  onSearch,
  popularAreas,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
  popularAreas: string[];
}) {
  return (
    <section className="relative overflow-hidden bg-pine-deep text-paper">
      <div aria-hidden className="hero-dots pointer-events-none absolute inset-0 opacity-60" />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 top-8 h-80 w-80 rounded-full bg-marigold/15 blur-3xl"
      />
      <div className="relative mx-auto w-full max-w-5xl px-4 pb-16 pt-12 sm:pb-20 sm:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-paper/15 bg-paper/10 px-3 py-1 text-xs font-medium text-paper/85">
              <span className="h-1.5 w-1.5 rounded-full bg-marigold" aria-hidden />
              Verified hostel seats · No group-chat chase
            </span>
            <h1 className="mt-5 font-display text-[2.5rem] font-bold leading-[1.04] tracking-[-0.03em] text-balance sm:text-5xl lg:text-[3.4rem]">
              Find your seat.
              <br />
              <span className="text-marigold">Skip the chase.</span>
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-paper/75 sm:text-base">
              SeatNest shows you which hostel rooms actually have room — real seat counts, transparent rent and a
              15-minute hold while you make up your mind.
            </p>

            <form onSubmit={onSearch} role="search" className="mt-7 flex flex-col gap-2 sm:flex-row">
              <label htmlFor="hero-search" className="sr-only">
                Search rooms by area, hostel or room
              </label>
              <div className="relative flex-1">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id="hero-search"
                  value={query}
                  onChange={(event) => onQueryChange(event.target.value)}
                  placeholder="Try “Mohammadpur”, “Mirpur”, “single room”"
                  className="h-12 w-full rounded-full border border-transparent bg-paper pl-11 pr-4 text-[15px] text-ink shadow-lift placeholder:text-ink-muted/70 focus:border-marigold focus:outline-none focus:ring-2 focus:ring-marigold/40"
                />
              </div>
              <button type="submit" className={buttonClasses({ variant: "accent", size: "lg", className: "shrink-0" })}>
                Search rooms
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-paper/60">
              <span>Popular:</span>
              {(popularAreas.length > 0 ? popularAreas : FALLBACK_AREAS).slice(0, 4).map((area) => (
                <Link
                  key={area}
                  href={`/rooms?q=${encodeURIComponent(area)}`}
                  className="rounded-full border border-paper/15 px-2.5 py-1 text-paper/85 transition-colors hover:border-marigold hover:text-marigold"
                >
                  {area}
                </Link>
              ))}
            </div>

            <p className="mt-6 flex items-center gap-2 text-[13px] text-paper/65">
              <ShieldCheck className="h-4 w-4 shrink-0 text-marigold" aria-hidden />
              Hold a seat for 15 minutes before you pay. No double bookings, ever.
            </p>
          </div>

          <HeroSeatPreview />
        </div>
      </div>
    </section>
  );
}

/* ── Live numbers ────────────────────────────────────────────────────────── */

const NUMBER_TONES = {
  pine: "bg-mist text-pine",
  marigold: "bg-marigold-soft text-warning",
  info: "bg-info-soft text-info",
  success: "bg-success-soft text-success",
} as const;

function NumberCard({
  icon,
  value,
  label,
  hint,
  tone,
}: {
  icon: ReactNode;
  value: string;
  label: string;
  hint: string;
  tone: keyof typeof NUMBER_TONES;
}) {
  return (
    <div className="rounded-3xl border border-line bg-card p-5 shadow-card">
      <div className={cn("grid h-10 w-10 place-items-center rounded-xl [&>svg]:h-5 [&>svg]:w-5", NUMBER_TONES[tone])}>
        {icon}
      </div>
      <p className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{value}</p>
      <p className="mt-1 text-sm font-semibold text-ink-soft">{label}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{hint}</p>
    </div>
  );
}

function LiveNumbers({
  summary,
  loading,
  error,
  onRetry,
}: {
  summary: PublicSummary | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <section aria-labelledby="live-numbers-heading" className="py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine">Live on SeatNest</p>
            <h2 id="live-numbers-heading" className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Real numbers, updated as seats move.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              Counted straight from live listings and seat maps — not a marketing estimate.
            </p>
          </div>
          <Link
            href="/rooms"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-pine hover:text-pine-deep"
          >
            Browse rooms <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-hidden>
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="rounded-3xl border border-line bg-card p-5 shadow-card">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <Skeleton className="mt-4 h-9 w-20" />
                  <Skeleton className="mt-3 h-4 w-28" />
                  <Skeleton className="mt-2 h-3 w-36" />
                </div>
              ))}
            </div>
          ) : error ? (
            <ErrorState
              compact
              message="We couldn't load the live numbers just now."
              onRetry={onRetry}
            />
          ) : !summary || (summary.hostels === 0 && summary.rooms === 0 && summary.freeSeats === 0 && summary.students === 0) ? (
            <EmptyState
              compact
              icon={<Sparkles className="h-5 w-5" aria-hidden />}
              title="The first listings are on their way"
              description="As soon as hostel managers publish their rooms, live seat counts will show up right here."
              action={
                <Link href="#for-managers" className={buttonClasses({ variant: "outline", size: "sm" })}>
                  List your hostel
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <NumberCard
                icon={<Building2 aria-hidden />}
                value={formatNumber(summary.hostels)}
                label="Verified hostels"
                hint="Reviewed before going live"
                tone="pine"
              />
              <NumberCard
                icon={<BedDouble aria-hidden />}
                value={formatNumber(summary.rooms)}
                label="Rooms listed"
                hint="Across every area on SeatNest"
                tone="marigold"
              />
              <NumberCard
                icon={<BadgeCheck aria-hidden />}
                value={formatNumber(summary.freeSeats)}
                label="Free seats right now"
                hint="Straight from live seat maps"
                tone="success"
              />
              <NumberCard
                icon={<Users aria-hidden />}
                value={formatNumber(summary.students)}
                label="Students housed"
                hint="Booked and approved here"
                tone="info"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ── Featured rooms ──────────────────────────────────────────────────────── */

function FeaturedRooms({
  rooms,
  loading,
  error,
  onRetry,
}: {
  rooms: Awaited<ReturnType<typeof listRooms>>["rooms"] | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <section aria-labelledby="featured-heading" className="border-y border-line bg-paper-deep/45 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine">Fresh listings</p>
            <h2 id="featured-heading" className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Featured rooms
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              The newest rooms on SeatNest, with rent and seats shown before you click.
            </p>
          </div>
          <Link
            href="/rooms"
            className={buttonClasses({ variant: "outline", size: "sm", className: "shrink-0 self-start sm:self-auto" })}
          >
            View all rooms <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <RoomCardsSkeleton count={6} />
          ) : error ? (
            <ErrorState title="Rooms didn't load" message="We couldn't fetch the latest rooms." onRetry={onRetry} />
          ) : !rooms || rooms.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="No rooms listed yet"
              description="New rooms show up here the moment hostel managers publish them. Try browsing everything, or bring a hostel you know onto SeatNest."
              action={
                <>
                  <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "sm" })}>
                    Browse all rooms
                  </Link>
                  <Link href="#for-managers" className={buttonClasses({ variant: "outline", size: "sm" })}>
                    For hostel managers
                  </Link>
                </>
              }
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rooms.slice(0, 6).map((room) => (
                  <RoomCard key={room.id} room={room} />
                ))}
              </div>
              <div className="mt-8 flex justify-center">
                <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
                  See all rooms <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* ── Browse by area ──────────────────────────────────────────────────────── */

function BrowseByArea({
  summary,
  loading,
  error,
  onRetry,
}: {
  summary: PublicSummary | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const areas = summary?.areas ?? [];

  return (
    <section aria-labelledby="areas-heading" className="py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine">Browse by area</p>
          <h2 id="areas-heading" className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Start with where you need to be
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Close to campus, close to work, close to home — jump straight into the neighbourhoods with rooms today.
          </p>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" aria-hidden>
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton key={index} className="h-[68px] rounded-2xl" />
              ))}
            </div>
          ) : error ? (
            <ErrorState compact message="Areas couldn't load right now." onRetry={onRetry} />
          ) : areas.length === 0 ? (
            <EmptyState
              compact
              icon={<MapPin className="h-5 w-5" aria-hidden />}
              title="Areas will show up here"
              description="Once rooms are listed across the city, you can jump straight into your neighbourhood."
              action={
                <Link href="/rooms" className={buttonClasses({ variant: "outline", size: "sm" })}>
                  Browse all rooms
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {areas.slice(0, 8).map((area) => (
                <Link
                  key={area.name}
                  href={`/rooms?q=${encodeURIComponent(area.name)}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3.5 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:border-pine/40 hover:shadow-lift"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-pine" aria-hidden />
                      <span className="truncate text-[15px] font-semibold text-ink">{area.name}</span>
                    </span>
                    <span className="mt-0.5 block truncate pl-6 text-xs text-ink-muted">
                      {formatNumber(area.roomCount)} {area.roomCount === 1 ? "room" : "rooms"}
                      {area.freeSeats !== null ? ` · ${formatNumber(area.freeSeats)} seats free` : ""}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-pine"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ── How it works ────────────────────────────────────────────────────────── */

const STEPS = [
  {
    title: "Search what's free",
    body: "Filter by area, budget, AC and gender. Every card shows live seat counts, not stale photos.",
  },
  {
    title: "Pick your seat",
    body: "Open the room, check the seat map and choose a free seat that suits you.",
  },
  {
    title: "Hold it for 15 minutes",
    body: "Your seat is held while you get your payment ready. Nobody else can take it during the hold.",
  },
  {
    title: "Pay & get approved",
    body: "Pay through the gateway, then the manager approves your application. Track every step from your dashboard.",
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-card/60 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine">How it works</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            From searching to settled, in four clear steps.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            No “is this seat still available?” messages. No guessing what happens after you pay.
          </p>
        </div>

        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative flex h-full flex-col rounded-3xl border border-line bg-card p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] font-semibold tracking-wider text-marigold-deep">
                  STEP {String(index + 1).padStart(2, "0")}
                </span>
                <span aria-hidden className="grid h-8 w-8 grid-cols-2 gap-[2px] rounded-lg bg-mist p-[6px]">
                  <span className={cn("rounded-[2px]", index % 2 === 0 ? "bg-marigold" : "bg-pine/25")} />
                  <span className="rounded-[2px] bg-pine/25" />
                  <span className="rounded-[2px] bg-pine/25" />
                  <span className="rounded-[2px] bg-pine/25" />
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold leading-snug tracking-tight text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ── Why SeatNest ────────────────────────────────────────────────────────── */

const REASONS = [
  {
    icon: Wallet,
    title: "Verified payment",
    body: "Payments run through a secure gateway. SeatNest never sees your PIN, and a booking is only marked paid once the payment is confirmed.",
  },
  {
    icon: LockKeyhole,
    title: "No double booking",
    body: "A seat locks the moment you hold it, and only one student can hold a seat at a time. Two people can't pay for the same seat.",
  },
  {
    icon: BadgeCheck,
    title: "Clear status",
    body: "On hold, awaiting approval, approved, or rejected with a reason — you always know exactly where your application stands and what to do next.",
  },
];

function WhySeatNest() {
  return (
    <section id="why-seatnest" className="relative scroll-mt-20 overflow-hidden bg-pine-deep py-12 text-paper sm:py-16">
      <div aria-hidden className="hero-dots pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative mx-auto w-full max-w-5xl px-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-marigold">Why SeatNest</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Renting a hostel seat shouldn&apos;t feel like a gamble.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-paper/70 sm:text-[15px]">
            Three promises sit underneath every booking made here.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {REASONS.map((reason) => {
            const Icon = reason.icon;
            return (
              <div
                key={reason.title}
                className="rounded-3xl border border-paper/12 bg-paper/[0.06] p-6 backdrop-blur-sm"
              >
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-marigold text-ink">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-paper">{reason.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/72">{reason.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── For managers ────────────────────────────────────────────────────────── */

const MANAGER_BENEFITS = [
  "One calm dashboard for every hostel, room and seat",
  "Approve or decline applications with a note — students see why",
  "Live occupancy and monthly revenue without a spreadsheet",
  "Pause a seat in seconds when maintenance comes up",
];

const SNAPSHOT_BARS = [
  { name: "Sunrise Boys Hostel", percent: 86 },
  { name: "Lutfur Girls Hostel", percent: 74 },
  { name: "Green Villa", percent: 58 },
];

function ManagerSnapshot() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-md lg:mx-0">
      <div className="rounded-[28px] border border-line bg-paper p-5 text-ink shadow-lift">
        <div className="flex items-center justify-between gap-3">
          <p className="font-display text-lg font-semibold tracking-tight">Manager snapshot</p>
          <Badge tone="success" dot>
            Live
          </Badge>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-line bg-card p-3">
            <p className="text-[11px] font-medium text-ink-muted">Occupancy</p>
            <p className="mt-1 font-display text-xl font-semibold">82%</p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-3">
            <p className="text-[11px] font-medium text-ink-muted">Pending</p>
            <p className="mt-1 font-display text-xl font-semibold">4</p>
          </div>
          <div className="rounded-2xl border border-line bg-card p-3">
            <p className="text-[11px] font-medium text-ink-muted">This month</p>
            <p className="mt-1 font-display text-xl font-semibold">৳1.2L</p>
          </div>
        </div>

        <div className="mt-5 space-y-3.5">
          {SNAPSHOT_BARS.map((bar) => (
            <div key={bar.name}>
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-ink-soft">{bar.name}</span>
                <span className="font-mono text-ink-muted">{bar.percent}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-deep">
                <div className="h-full rounded-full bg-pine" style={{ width: `${bar.percent}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border border-line bg-card p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[12.5px] font-semibold">Waiting for review</p>
            <span className="rounded-full bg-warning-soft px-2 py-0.5 font-mono text-[11px] text-warning">2 new</span>
          </div>
          <div className="mt-3 space-y-2.5">
            {[
              { initials: "NJ", name: "Nusrat J.", detail: "Room B2 · ৳8,500" },
              { initials: "TR", name: "Tanvir R.", detail: "Room A1 · ৳7,200" },
            ].map((row) => (
              <div key={row.initials} className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-mist text-[11px] font-semibold text-pine">
                  {row.initials}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{row.name}</span>
                  <span className="block truncate text-[11px] text-ink-muted">{row.detail}</span>
                </span>
                <span className="rounded-full bg-info-soft px-2 py-0.5 text-[10.5px] font-medium text-info">
                  Awaiting
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ForManagers() {
  return (
    <section id="for-managers" className="scroll-mt-20 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="grid gap-10 rounded-[32px] border border-line bg-card p-6 shadow-card sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:p-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine">For hostel managers</p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-ink text-balance sm:text-[2.1rem]">
              Fill seats without answering the same phone call fifty times.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              Publish rooms and seats, let students pick and pay, then approve the ones you want — all from one
              dashboard that shows exactly how full each hostel is.
            </p>

            <ul className="mt-6 space-y-3">
              {MANAGER_BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm text-ink-soft">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-marigold text-ink">
                    <Check className="h-3 w-3" aria-hidden />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>

            <div className="mt-7 rounded-2xl border border-line bg-paper p-4">
              <p className="text-[13px] font-semibold text-ink">How to get a manager account</p>
              <ol className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-ink-muted">
                <li>
                  <span className="font-mono text-xs font-semibold text-pine">01</span> Create a normal SeatNest
                  account with your email.
                </li>
                <li>
                  <span className="font-mono text-xs font-semibold text-pine">02</span> Ask the SeatNest admin to
                  switch your account to Manager.
                </li>
                <li>
                  <span className="font-mono text-xs font-semibold text-pine">03</span> Sign in, add your hostel,
                  then add rooms and seats.
                </li>
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/register" className={buttonClasses({ variant: "primary", size: "md" })}>
                Create an account
              </Link>
              <Link href="/login" className={buttonClasses({ variant: "outline", size: "md" })}>
                Manager sign in
              </Link>
            </div>
          </div>

          <ManagerSnapshot />
        </div>
      </div>
    </section>
  );
}

/* ── FAQ + CTA ───────────────────────────────────────────────────────────── */

const FAQS = [
  {
    question: "How does the 15-minute seat hold work?",
    answer:
      "When you apply for a free seat, SeatNest holds it for you for 15 minutes so nobody else can take it. Pay within that window and your application moves to “awaiting approval”. If the hold runs out before payment is confirmed, the seat is released for other students.",
  },
  {
    question: "How do I pay, and is my payment safe?",
    answer:
      "You pay through our payment gateway from your booking page. SeatNest never sees or stores your card PIN. A booking is only marked as paid after the gateway confirms the transaction, so you always see the real status.",
  },
  {
    question: "Can I book a room that doesn't match my gender?",
    answer:
      "No. Boys-only rooms are for male students and girls-only rooms are for female students. Keep your gender and phone number up to date in your profile — you'll need both to apply for a seat.",
  },
  {
    question: "What happens if a manager rejects my application?",
    answer:
      "The manager has to leave a short note explaining why. You'll see it on the booking page, and any payment you made is handled as a refund through the manager. You can then apply for another seat.",
  },
  {
    question: "How do I list my hostel on SeatNest?",
    answer:
      "Register a regular account, then ask the platform admin to give your account the Manager role. Once you're a manager, sign in and add a hostel, its rooms and individual seats from your dashboard.",
  },
  {
    question: "Can I cancel a booking?",
    answer:
      "Yes — while a seat is on hold, awaiting approval or approved, open the booking and choose “Cancel booking”. Cancelling releases the seat; if you've already paid, talk to the hostel manager about a refund.",
  },
];

function FaqAndCta() {
  return (
    <section id="faq" className="scroll-mt-20 border-t border-line bg-paper-deep/40 py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pine">FAQ</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Questions, answered before you commit.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              Still unsure about something? Sign in and check your dashboard — every booking shows exactly what
              happens next.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-line bg-card px-5 py-4 shadow-card open:border-pine/30"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="relative mt-12 overflow-hidden rounded-[32px] bg-pine text-paper">
          <div aria-hidden className="hero-dots pointer-events-none absolute inset-0 opacity-50" />
          <div className="relative flex flex-col gap-6 px-6 py-9 sm:px-10 sm:py-11 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight text-balance sm:text-3xl">
                Your next seat is a search away.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-paper/75 sm:text-[15px]">
                Browse verified rooms with live seat counts, or bring your hostel onto SeatNest and let students
                come to you.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/rooms" className={buttonClasses({ variant: "accent", size: "lg" })}>
                Find a room
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/register" className={buttonClasses({ variant: "lightOutline", size: "lg" })}>
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Page ────────────────────────────────────────────────────────────────── */

export function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const summaryState = useApiData("landing:summary", getPublicSummary);
  const featuredState = useApiData("landing:featured", () => listRooms({ sort: "newest", limit: 6 }));

  const popularAreas = (summaryState.data?.areas ?? []).slice(0, 4).map((area) => area.name);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    router.push(value ? `/rooms?q=${encodeURIComponent(value)}` : "/rooms");
  }

  return (
    <>
      <Hero query={query} onQueryChange={setQuery} onSearch={handleSearch} popularAreas={popularAreas} />
      <LiveNumbers
        summary={summaryState.data}
        loading={summaryState.loading}
        error={summaryState.error}
        onRetry={summaryState.refetch}
      />
      <FeaturedRooms
        rooms={featuredState.data?.rooms ?? null}
        loading={featuredState.loading}
        error={featuredState.error}
        onRetry={featuredState.refetch}
      />
      <BrowseByArea
        summary={summaryState.data}
        loading={summaryState.loading}
        error={summaryState.error}
        onRetry={summaryState.refetch}
      />
      <HowItWorks />
      <WhySeatNest />
      <ForManagers />
      <FaqAndCta />
    </>
  );
}
