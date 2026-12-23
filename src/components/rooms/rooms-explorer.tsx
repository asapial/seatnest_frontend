"use client";

import { useEffect, useState, type FormEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BedDouble, RotateCcw, Search, SlidersHorizontal, Snowflake, X } from "lucide-react";
import { RoomCard } from "@/components/rooms/room-card";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, InlineSpinner, RoomCardsSkeleton } from "@/components/ui/states";
import { listRooms } from "@/lib/api/public";
import { getErrorMessage } from "@/lib/api/core";
import { useApiData } from "@/lib/hooks";
import { cn, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 9;

const GENDER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "Any" },
  { value: "MALE", label: "Boys" },
  { value: "FEMALE", label: "Girls" },
];

const RENT_PRESETS: Array<{ value: string; label: string; min?: number; max?: number }> = [
  { value: "", label: "Any rent" },
  { value: "under-6000", label: "Under ৳6,000", max: 6000 },
  { value: "6000-10000", label: "৳6,000 – ৳10,000", min: 6000, max: 10000 },
  { value: "10000-15000", label: "৳10,000 – ৳15,000", min: 10000, max: 15000 },
  { value: "15000-plus", label: "৳15,000+", min: 15000 },
];

const SORT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "rent_asc", label: "Rent: low to high" },
  { value: "rent_desc", label: "Rent: high to low" },
];

function readPage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

export function RoomsExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlQuery = (searchParams.get("q") ?? "").trim();
  const genderParam = (searchParams.get("gender") ?? "").toUpperCase();
  const gender = GENDER_OPTIONS.some((option) => option.value === genderParam && option.value) ? genderParam : "";
  const rentParam = searchParams.get("rent") ?? "";
  const rentPreset = RENT_PRESETS.find((preset) => preset.value === rentParam && preset.value) ?? RENT_PRESETS[0];
  const acEnabled = searchParams.get("ac") === "1";
  const sortParam = searchParams.get("sort") ?? "";
  const sort = SORT_OPTIONS.some((option) => option.value === sortParam) ? sortParam : "newest";
  const page = readPage(searchParams.get("page"));

  const [searchText, setSearchText] = useState(urlQuery);
  const [knownUrlQuery, setKnownUrlQuery] = useState(urlQuery);

  // Keep the input in sync when the URL changes from outside (back button,
  // landing-page search, "Clear filters").
  if (urlQuery !== knownUrlQuery) {
    setKnownUrlQuery(urlQuery);
    setSearchText(urlQuery);
  }

  function applyParams(updates: Record<string, string | null>, resetPage = true) {
    const next = new URLSearchParams(searchParams.toString());
    if (resetPage) next.delete("page");
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    }
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }

  // Debounced search: push the typed value to the URL 400 ms after typing stops.
  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === urlQuery) return;
    const id = window.setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) next.set("q", trimmed);
      else next.delete("q");
      next.delete("page");
      const queryString = next.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    }, 400);
    return () => window.clearTimeout(id);
  }, [searchText, urlQuery, searchParams, pathname, router]);

  const filters = {
    q: urlQuery || undefined,
    gender: gender || undefined,
    minRent: rentPreset.min,
    maxRent: rentPreset.max,
    ac: acEnabled ? true : undefined,
    sort,
    page,
    limit: PAGE_SIZE,
  };
  const dataKey = `rooms:${urlQuery}|${gender}|${rentPreset.value}|${acEnabled ? "1" : "0"}|${sort}|${page}`;
  const { data, error, loading, refetch } = useApiData(dataKey, () => listRooms(filters));

  const hasActiveFilters = Boolean(urlQuery || gender || rentPreset.value || acEnabled);

  function clearFilters() {
    setSearchText("");
    router.replace(pathname, { scroll: false });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchText.trim();
    if (trimmed === urlQuery) return;
    applyParams({ q: trimmed || null });
  }

  const rooms = data?.rooms ?? [];
  const meta = data?.meta ?? null;
  const rangeStart = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const rangeEnd = meta ? Math.min(meta.total, rangeStart + rooms.length - 1) : 0;

  return (
    <div className="bg-paper">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-pine">
              <BedDouble className="h-3.5 w-3.5" aria-hidden />
              Rooms across Dhaka
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Find a seat that fits
            </h1>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-muted">
              Filter by who the room is for, what you can pay and whether you need AC. Every listing is published by a
              hostel manager on SeatNest.
            </p>
          </div>
        </div>

        {/* Filters */}
        <section aria-label="Filter rooms" className="mt-6 rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <label htmlFor="rooms-search" className="sr-only">
                Search rooms
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden
              />
              <input
                id="rooms-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by hostel, area or room name…"
                autoComplete="off"
                className={cn(inputClasses(false), "h-11 pl-10", searchText ? "pr-10" : "pr-3.5")}
              />
              {searchText ? (
                <button
                  type="button"
                  onClick={() => setSearchText("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-mist hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              ) : null}
            </div>
            <div className="sm:w-48">
              <label htmlFor="rooms-sort" className="sr-only">
                Sort rooms
              </label>
              <select
                id="rooms-sort"
                value={sort}
                onChange={(event) => applyParams({ sort: event.target.value === "newest" ? null : event.target.value })}
                className={cn(inputClasses(false), "h-11 appearance-none pl-3.5 pr-9")}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
          </form>

          <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Room gender"
              className="inline-flex rounded-full border border-line-strong bg-paper p-1"
            >
              {GENDER_OPTIONS.map((option) => {
                const active = gender === option.value;
                return (
                  <button
                    key={option.value || "any"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => applyParams({ gender: option.value || null })}
                    className={cn(
                      "h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors",
                      active ? "bg-pine text-paper shadow-sm" : "text-ink-soft hover:bg-mist hover:text-ink",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="min-w-40 flex-1 sm:flex-none">
              <label htmlFor="rooms-rent" className="sr-only">
                Monthly rent
              </label>
              <select
                id="rooms-rent"
                value={rentPreset.value}
                onChange={(event) => applyParams({ rent: event.target.value || null })}
                className={cn(inputClasses(false), "h-10 appearance-none pl-3.5 pr-9 text-sm")}
              >
                {RENT_PRESETS.map((preset) => (
                  <option key={preset.value || "any"} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-pressed={acEnabled}
              onClick={() => applyParams({ ac: acEnabled ? null : "1" })}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
                acEnabled
                  ? "border-pine bg-pine text-paper"
                  : "border-line-strong bg-card text-ink-soft hover:border-pine hover:text-pine",
              )}
            >
              <Snowflake className="h-4 w-4" aria-hidden />
              AC rooms
            </button>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                Clear filters
              </Button>
            ) : null}

            <span className="ml-auto hidden items-center gap-2 text-[13px] text-ink-muted sm:inline-flex">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              Filters update as you go
            </span>
          </div>
        </section>

        {/* Results */}
        <section aria-label="Room results" className="mt-6">
          {loading && !data ? (
            <RoomCardsSkeleton count={6} />
          ) : error && !data ? (
            <ErrorState
              title="We couldn't load the rooms"
              message={getErrorMessage(error)}
              onRetry={refetch}
            />
          ) : rooms.length === 0 ? (
            <EmptyState
              icon={<BedDouble className="h-5 w-5" aria-hidden />}
              title={hasActiveFilters ? "No rooms match these filters" : "No rooms are listed yet"}
              description={
                hasActiveFilters
                  ? "Try a wider rent range, a different gender option, or clear the filters to see every room."
                  : "Managers are still adding their rooms. Check back soon, or create an account to get your profile ready."
              }
              action={
                hasActiveFilters ? (
                  <Button variant="primary" onClick={clearFilters}>
                    <RotateCcw className="h-4 w-4" aria-hidden />
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-ink-soft">
                  {meta && meta.total > 0 ? (
                    <>
                      Showing <span className="font-semibold text-ink">{formatNumber(rangeStart)}</span>–
                      <span className="font-semibold text-ink">{formatNumber(rangeEnd)}</span> of{" "}
                      <span className="font-semibold text-ink">{formatNumber(meta.total)}</span>{" "}
                      {meta.total === 1 ? "room" : "rooms"}
                    </>
                  ) : (
                    `${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}`
                  )}
                </p>
                {loading ? (
                  <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                    <InlineSpinner />
                    Updating results…
                  </span>
                ) : null}
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rooms.map((room) => (
                  <RoomCard key={room.id || `${room.hostelName}-${room.roomName}`} room={room} />
                ))}
              </div>

              {meta && meta.totalPages > 1 ? (
                <Pagination
                  className="mt-8"
                  page={Math.min(meta.page, meta.totalPages)}
                  totalPages={meta.totalPages}
                  disabled={loading}
                  onPageChange={(nextPage) => applyParams({ page: nextPage > 1 ? String(nextPage) : null }, false)}
                />
              ) : null}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export function RoomsExplorerSkeleton() {
  return (
    <div className="bg-paper">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
        <div className="skeleton h-3 w-32 rounded-md" />
        <div className="skeleton mt-3 h-9 w-72 max-w-full rounded-xl" />
        <div className="skeleton mt-3 h-4 w-full max-w-xl rounded-md" />
        <div className="skeleton mt-6 h-36 w-full rounded-3xl" />
        <div className="mt-6">
          <RoomCardsSkeleton count={6} />
        </div>
      </div>
    </div>
  );
}
