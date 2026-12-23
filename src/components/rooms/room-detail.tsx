"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  CircleAlert,
  MapPin,
  ShieldCheck,
  Snowflake,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/field";
import { SmartImage } from "@/components/ui/media";
import { EmptyState, ErrorState, Skeleton, SkeletonText } from "@/components/ui/states";
import { useAuth, useToast } from "@/components/providers";
import { ApiError, getErrorMessage } from "@/lib/api/core";
import { createBooking } from "@/lib/api/bookings";
import { getRoom } from "@/lib/api/public";
import { useApiData } from "@/lib/hooks";
import { genderLabelOf, genderMatchesRoom, normalizeGender } from "@/lib/identity";
import type { RoomDetail } from "@/lib/types";
import { cn, formatBDT, formatNumber, todayISO } from "@/lib/utils";

function registerHref(next: string): string {
  return `/register?next=${encodeURIComponent(next)}`;
}

function seatStateLabel(status: string, available: boolean): string {
  if (available) return "Free";
  const token = status.toUpperCase();
  if (token === "BOOKED" || token === "OCCUPIED" || token === "TAKEN") return "Taken";
  if (token === "MAINTENANCE") return "Repair";
  if (token === "BLOCKED") return "Blocked";
  return "Held";
}

/* ── Gallery ─────────────────────────────────────────────────────────────── */

function Gallery({ room }: { room: RoomDetail }) {
  const images = room.images.length > 0 ? room.images : room.image ? [room.image] : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const current = images[safeIndex] ?? null;

  return (
    <div>
      <div className="overflow-hidden rounded-3xl border border-line bg-card shadow-card">
        <SmartImage
          src={current}
          alt={`${room.roomName} at ${room.hostelName}`}
          className="aspect-[16/10] w-full"
        />
      </div>
      {images.length > 1 ? (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={`${image.slice(0, 48)}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={index === safeIndex}
              className={cn(
                "h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-colors",
                index === safeIndex ? "border-pine" : "border-transparent hover:border-line-strong",
              )}
            >
              <SmartImage src={image} alt="" className="h-full w-full" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ── Checklist row ───────────────────────────────────────────────────────── */

function CheckRow({
  ok,
  label,
  hint,
}: {
  ok: boolean;
  label: string;
  hint?: string;
}) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
      ) : (
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
      )}
      <div className="min-w-0">
        <p className={cn("text-[13px] font-medium leading-snug", ok ? "text-ink-soft" : "text-ink")}>{label}</p>
        {!ok && hint ? <p className="mt-0.5 text-xs leading-snug text-ink-muted">{hint}</p> : null}
      </div>
    </li>
  );
}

/* ── Detail view ─────────────────────────────────────────────────────────── */

export function RoomDetailView({ roomId }: { roomId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { user, status, refreshUser } = useAuth();
  const { data: room, error, loading, refetch } = useApiData(`room:${roomId}`, () => getRoom(roomId));

  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(() => todayISO());
  const [monthsValue, setMonthsValue] = useState("1");
  const [fieldErrors, setFieldErrors] = useState<{ startDate?: string; months?: string }>({});
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading && !room) return <RoomDetailSkeleton />;

  if (!room) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:py-16">
        {notFound ? (
          <EmptyState
            icon={<BedDouble className="h-5 w-5" aria-hidden />}
            title="This room isn't available"
            description="It may have been removed by the hostel manager. Browse the other rooms to find a seat that fits."
            action={
              <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
                Browse rooms
              </Link>
            }
          />
        ) : (
          <ErrorState
            title="We couldn't load this room"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        )}
      </div>
    );
  }

  const availableSeats = room.seats.filter((seat) => seat.available);
  const selectedSeat = availableSeats.find((seat) => seat.id === selectedSeatId) ?? null;
  const months = Number(monthsValue) || 1;
  const total = room.rent * months;
  const seatsCount = room.seatsTotal ?? room.seats.length;
  const seatsFree = availableSeats.length;

  const isStudent = user?.role === "STUDENT";
  const studentGender = normalizeGender(user?.gender);
  const genderOk = isStudent && Boolean(studentGender) && genderMatchesRoom(studentGender, room.gender);
  const phoneOk = Boolean(user?.phone?.trim());
  const hasActiveBooking = Boolean(user?.hasActiveBooking);
  const profileNeedsAttention = isStudent && (!genderOk || !phoneOk);
  const ready =
    Boolean(user) &&
    isStudent &&
    !hasActiveBooking &&
    genderOk &&
    phoneOk &&
    seatsFree > 0 &&
    room.seats.length > 0;

  const roomHref = `/rooms/${encodeURIComponent(room.id || roomId)}`;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!room || !selectedSeat || submitting) return;
    const errors: { startDate?: string; months?: string } = {};
    if (!startDate) errors.startDate = "Choose a move-in date.";
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) errors.startDate = "Choose a valid date.";
    else if (startDate < todayISO()) errors.startDate = "Move-in date can't be in the past.";
    if (!Number.isInteger(months) || months < 1 || months > 12) errors.months = "Choose between 1 and 12 months.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBookingError(null);
    setSubmitting(true);
    void (async () => {
      try {
        const result = await createBooking({
          roomId: room.id,
          seatId: selectedSeat.id,
          startDate,
          months,
        });
        toast.success("Seat held for you. Pay before the hold ends to keep it.");
        await refreshUser();
        if (result.id) router.push(`/dashboard/student/bookings/${encodeURIComponent(result.id)}/pay`);
        else router.push("/dashboard/student/bookings");
      } catch (submitError) {
        setBookingError(getErrorMessage(submitError));
        setSubmitting(false);
      }
    })();
  }

  return (
    <div className="bg-paper">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8">
        <Link
          href="/rooms"
          className="inline-flex items-center gap-1 rounded-lg text-sm font-medium text-ink-soft transition-colors hover:text-pine"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          All rooms
        </Link>

        {/* Title */}
        <header className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="info" dot>
              {genderLabelOf(room.gender)}
            </Badge>
            {room.ac ? (
              <Badge tone="success">
                <Snowflake className="h-3 w-3" aria-hidden />
                AC room
              </Badge>
            ) : null}
            <Badge tone={seatsFree > 0 ? "success" : "danger"} dot>
              {seatsFree > 0 ? `${formatNumber(seatsFree)} ${seatsFree === 1 ? "seat" : "seats"} free` : "No seats free"}
            </Badge>
          </div>
          <h1 className="mt-3 text-balance font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {room.roomName}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-pine" aria-hidden />
              {room.hostelName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-pine" aria-hidden />
              {room.area || "Dhaka"}
            </span>
          </p>
          {room.address ? <p className="mt-1 text-sm text-ink-muted">{room.address}</p> : null}
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left column */}
          <div className="min-w-0 space-y-6">
            <Gallery room={room} />

            {/* About */}
            <section className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">About this room</h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">
                {room.description ||
                  "The manager hasn't added a description yet. Check the facilities and seat map below, or message the hostel after you apply."}
              </p>

              <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-line/70 pt-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Hostel</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">{room.hostelName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Area</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">{room.area || "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Seats in room</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">
                    {formatNumber(seatsCount)} total · {formatNumber(seatsFree)} free
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Floor</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">{room.floor || "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Room type</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink">
                    {genderLabelOf(room.gender)} · {room.ac ? "AC" : "Non-AC"}
                  </dd>
                </div>
                {room.rating !== null && room.rating !== undefined ? (
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Rating</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                      <Star className="h-4 w-4 fill-marigold text-marigold-deep" aria-hidden />
                      {room.rating.toFixed(1)} / 5
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            {/* Seat map */}
            <section
              id="seat-map"
              className="scroll-mt-24 rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Pick a seat</h2>
                  <p className="mt-1 text-sm text-ink-muted">
                    {room.seats.length > 0
                      ? `${formatNumber(seatsFree)} of ${formatNumber(room.seats.length)} seats are free right now.`
                      : "Seat availability hasn't been published for this room yet."}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11.5px] text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-md border border-marigold-deep/50 bg-marigold-soft" /> Free
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-md bg-pine" /> Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-md bg-paper-deep ring-1 ring-line-strong" /> Taken
                  </span>
                </div>
              </div>

              {room.seats.length === 0 ? (
                <EmptyState
                  compact
                  icon={<BedDouble className="h-5 w-5" aria-hidden />}
                  title="No seat map yet"
                  description="This room doesn't have individual seats listed, so online booking isn't open for it. Try another room or check back later."
                  className="mt-5"
                  action={
                    <Link href="/rooms" className={buttonClasses({ variant: "outline", size: "sm" })}>
                      See other rooms
                    </Link>
                  }
                />
              ) : (
                <ul className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-6">
                  {room.seats.map((seat) => {
                    const selected = selectedSeat?.id === seat.id;
                    return (
                      <li key={seat.id}>
                        <button
                          type="button"
                          disabled={!seat.available}
                          aria-pressed={selected}
                          onClick={() => {
                            setSelectedSeatId(seat.id);
                            setBookingError(null);
                          }}
                          className={cn(
                            "flex h-16 w-full flex-col items-center justify-center rounded-xl border text-center transition-all",
                            selected && "border-pine bg-pine text-paper shadow-[0_8px_18px_-10px_rgba(18,53,42,0.9)]",
                            !selected &&
                              seat.available &&
                              "border-marigold-deep/45 bg-marigold-soft/60 text-ink hover:-translate-y-0.5 hover:border-pine hover:bg-marigold-soft",
                            !seat.available &&
                              "cursor-not-allowed border-line bg-paper-deep text-ink-muted/80",
                          )}
                        >
                          <span
                            className={cn(
                              "font-mono text-sm font-semibold",
                              !seat.available && "line-through decoration-ink-muted/50",
                            )}
                          >
                            {seat.label}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 text-[10.5px] font-medium uppercase tracking-wide",
                              selected ? "text-marigold" : !seat.available ? "text-ink-muted/70" : "text-warning",
                            )}
                          >
                            {selected ? "Selected" : seatStateLabel(seat.status, seat.available)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Facilities */}
            <section className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Facilities</h2>
              {room.facilities.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {room.facilities.map((facility) => (
                    <li
                      key={facility}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-[13px] font-medium text-ink-soft"
                    >
                      <Check className="h-3.5 w-3.5 text-pine" aria-hidden />
                      {facility}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-ink-muted">
                  Facilities weren&apos;t listed for this room. The hostel manager can tell you more when you apply.
                </p>
              )}
            </section>

            {room.rules && room.rules.length > 0 ? (
              <section className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
                <h2 className="font-display text-xl font-semibold tracking-tight text-ink">House rules</h2>
                <ul className="mt-3 space-y-2">
                  {room.rules.map((rule) => (
                    <li key={rule} className="flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden />
                      {rule}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          {/* Booking card */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-line bg-card p-5 shadow-lift sm:p-6">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Monthly rent</p>
                  <p className="mt-1 whitespace-nowrap">
                    <span className="font-display text-3xl font-semibold tracking-tight text-ink">
                      {formatBDT(room.rent)}
                    </span>
                    <span className="ml-1 text-sm text-ink-muted">/month</span>
                  </p>
                </div>
                <Wallet className="h-9 w-9 shrink-0 rounded-xl bg-mist p-2 text-pine" aria-hidden />
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge tone="info">{genderLabelOf(room.gender)}</Badge>
                <Badge tone={room.ac ? "success" : "neutral"}>{room.ac ? "AC" : "Non-AC"}</Badge>
                <Badge tone={seatsFree > 0 ? "success" : "danger"}>
                  {seatsFree > 0 ? `${seatsFree} free` : "Full"}
                </Badge>
              </div>

              <div className="my-5 border-t border-line/70" />

              {status === "loading" ? (
                <div className="space-y-3" aria-busy="true">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              ) : !user ? (
                <div>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Sign in with a student account to hold a seat and apply. Your seat stays held while you complete
                    payment.
                  </p>
                  <Link
                    href={`/login?next=${encodeURIComponent(roomHref)}`}
                    className={buttonClasses({ variant: "primary", size: "lg", className: "mt-4 w-full" })}
                  >
                    Sign in to book
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <p className="mt-3 text-center text-[13px] text-ink-muted">
                    New to SeatNest?{" "}
                    <Link
                      href={registerHref(roomHref)}
                      className="font-semibold text-pine underline-offset-2 hover:underline"
                    >
                      Create an account
                    </Link>
                  </p>
                </div>
              ) : !isStudent ? (
                <div>
                  <Alert tone="info" title="Student accounts book rooms">
                    You&apos;re signed in with a {user.role === "MANAGER" ? "manager" : "admin"} account. Only students
                    can place bookings.
                  </Alert>
                  <Link
                    href="/dashboard"
                    className={buttonClasses({ variant: "outline", size: "md", className: "mt-4 w-full" })}
                  >
                    Go to my dashboard
                  </Link>
                </div>
              ) : (
                <div>
                  {hasActiveBooking ? (
                    <Alert
                      tone="warning"
                      title="You already have an active booking"
                      className="mb-4"
                      action={
                        <Link
                          href={
                            user.activeBookingId
                              ? `/dashboard/student/bookings/${encodeURIComponent(user.activeBookingId)}`
                              : "/dashboard/student/bookings"
                          }
                          className={buttonClasses({ variant: "outline", size: "sm" })}
                        >
                          View
                        </Link>
                      }
                    >
                      Finish, cancel or complete it before holding another seat.
                    </Alert>
                  ) : null}

                  <ul className="space-y-2.5" aria-label="Booking requirements">
                    <CheckRow ok={!hasActiveBooking} label="No other active booking" />
                    <CheckRow
                      ok={genderOk}
                      label={
                        normalizeGender(room.gender) === "ANY" || !normalizeGender(room.gender)
                          ? "Co-ed room — open to all genders"
                          : `Room is for ${genderLabelOf(room.gender)} students`
                      }
                      hint={
                        !studentGender
                          ? "Add your gender in your profile first."
                          : `Your profile lists ${genderLabelOf(studentGender)}. This room is ${genderLabelOf(room.gender)} only.`
                      }
                    />
                    <CheckRow
                      ok={phoneOk}
                      label="Phone number on your profile"
                      hint="Managers need a phone number to confirm your move-in."
                    />
                  </ul>

                  {profileNeedsAttention ? (
                    <Link
                      href="/dashboard/profile"
                      className={buttonClasses({ variant: "outline", size: "sm", className: "mt-3 w-full" })}
                    >
                      Open profile settings
                    </Link>
                  ) : null}

                  <form onSubmit={handleSubmit} className="mt-5 space-y-4 border-t border-line/70 pt-5" noValidate>
                    <div>
                      <label
                        htmlFor="booking-start-date"
                        className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink-soft"
                      >
                        <CalendarDays className="h-3.5 w-3.5 text-pine" aria-hidden />
                        Move-in date
                      </label>
                      <input
                        id="booking-start-date"
                        type="date"
                        value={startDate}
                        min={todayISO()}
                        onChange={(event) => {
                          setStartDate(event.target.value);
                          setFieldErrors((previous) => ({ ...previous, startDate: undefined }));
                        }}
                        aria-invalid={fieldErrors.startDate ? true : undefined}
                        aria-describedby={fieldErrors.startDate ? "booking-start-date-error" : undefined}
                        className={cn(inputClasses(Boolean(fieldErrors.startDate)), "h-11 px-3.5")}
                      />
                      {fieldErrors.startDate ? (
                        <p id="booking-start-date-error" role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
                          {fieldErrors.startDate}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-months"
                        className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-ink-soft"
                      >
                        <Users className="h-3.5 w-3.5 text-pine" aria-hidden />
                        How long are you staying?
                      </label>
                      <select
                        id="booking-months"
                        value={monthsValue}
                        onChange={(event) => {
                          setMonthsValue(event.target.value);
                          setFieldErrors((previous) => ({ ...previous, months: undefined }));
                        }}
                        aria-invalid={fieldErrors.months ? true : undefined}
                        className={cn(inputClasses(Boolean(fieldErrors.months)), "h-11 px-3.5")}
                      >
                        {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
                          <option key={count} value={String(count)}>
                            {count} {count === 1 ? "month" : "months"}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.months ? (
                        <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
                          {fieldErrors.months}
                        </p>
                      ) : null}
                    </div>

                    <dl className="space-y-2 rounded-2xl bg-paper px-4 py-3.5 text-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-muted">Seat</dt>
                        <dd className="font-mono text-[13px] font-semibold text-ink">
                          {selectedSeat ? selectedSeat.label : "Not chosen"}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-muted">
                          Rent × {months} {months === 1 ? "month" : "months"}
                        </dt>
                        <dd className="font-mono text-[13px] tabular text-ink-soft">
                          {formatBDT(room.rent)} × {months}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 border-t border-line/80 pt-2">
                        <dt className="font-medium text-ink">Total to pay</dt>
                        <dd className="font-mono text-base font-semibold tabular text-ink">{formatBDT(total)}</dd>
                      </div>
                    </dl>

                    {bookingError ? (
                      <Alert tone="danger" title="Couldn't hold that seat">
                        {bookingError}
                      </Alert>
                    ) : null}

                    {!selectedSeat && room.seats.length > 0 && seatsFree > 0 ? (
                      <p className="text-center text-[13px] text-ink-muted">
                        <a href="#seat-map" className="font-medium text-pine underline-offset-2 hover:underline">
                          Pick a free seat
                        </a>{" "}
                        from the seat map to continue.
                      </p>
                    ) : null}

                    <Button
                      type="submit"
                      variant="accent"
                      size="lg"
                      className="w-full"
                      loading={submitting}
                      disabled={!ready || !selectedSeat || submitting}
                    >
                      Hold seat &amp; continue
                      {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
                    </Button>
                    <p className="text-center text-xs leading-relaxed text-ink-muted">
                      Holding is free. Pay before the hold countdown ends to keep your seat — unpaid holds are released
                      automatically.
                    </p>
                  </form>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ── Skeleton ────────────────────────────────────────────────────────────── */

export function RoomDetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8" aria-busy="true" aria-label="Loading room">
      <Skeleton className="h-4 w-24" />
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-10 w-80 max-w-full rounded-xl" />
      <Skeleton className="mt-3 h-4 w-64 max-w-full" />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <Skeleton className="aspect-[16/10] w-full rounded-3xl" />
          <div className="rounded-3xl border border-line bg-card p-6 shadow-card">
            <Skeleton className="h-6 w-44" />
            <SkeletonText lines={3} className="mt-4" />
            <div className="mt-5 grid gap-4 border-t border-line/70 pt-5 sm:grid-cols-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-card p-6 shadow-card">
            <Skeleton className="h-6 w-32" />
            <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {Array.from({ length: 12 }).map((_, index) => (
                <Skeleton key={index} className="h-16 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-card p-6 shadow-lift">
          <Skeleton className="h-10 w-36" />
          <div className="mt-4 flex gap-1.5">
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-14 rounded-full" />
          </div>
          <Skeleton className="mt-6 h-20 w-full rounded-2xl" />
          <Skeleton className="mt-4 h-11 w-full rounded-xl" />
          <Skeleton className="mt-3 h-11 w-full rounded-xl" />
          <Skeleton className="mt-4 h-12 w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
