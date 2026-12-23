"use client";

import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  CalendarClock,
  Clock3,
  CreditCard,
  FileText,
  ReceiptText,
  Search,
  Wallet,
} from "lucide-react";
import { Countdown } from "@/components/ui/countdown";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton, StatCardsSkeleton } from "@/components/ui/states";
import { useAuth } from "@/components/providers";
import { BookingStatusBadge } from "@/components/dashboard/booking-bits";
import { DetailItem, PageHeader, StatCard } from "@/components/dashboard/page-parts";
import { getBookingPermissions } from "@/lib/api/bookings";
import { getErrorMessage } from "@/lib/api/core";
import { getStudentStats } from "@/lib/api/stats";
import { useApiData } from "@/lib/hooks";
import { bookingStatusDescription, bookingStatusMeta } from "@/lib/status";
import type { Booking } from "@/lib/types";
import { formatBDT, formatDate, formatMonths, formatNumber } from "@/lib/utils";

function ActiveBookingPanel({
  booking,
  fallbackHoldExpiry,
  refreshing,
  onRefresh,
}: {
  booking: Booking | null;
  fallbackHoldExpiry: string | null;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  if (!booking) {
    return (
      <EmptyState
        icon={<BedDouble className="h-5 w-5" aria-hidden />}
        title="No active booking yet"
        description="Find a room you like, pick a free seat and hold it. You'll see the hold countdown, payment and approval status right here."
        className="mt-6 bg-card"
        action={
          <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
            <Search className="h-4 w-4" aria-hidden />
            Browse rooms
          </Link>
        }
      />
    );
  }

  const permissions = getBookingPermissions(booking);
  const holdAt = booking.holdExpiresAt ?? fallbackHoldExpiry;
  const bookingHref = `/dashboard/student/bookings/${encodeURIComponent(booking.id)}`;
  const isOnHold = booking.status === "HOLD";
  const holdExpired = isOnHold && permissions.holdExpired;

  return (
    <section
      aria-labelledby="active-booking-heading"
      className="relative mt-6 overflow-hidden rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-marigold/20 blur-3xl"
      />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-mist text-pine">
            <CalendarClock className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Active booking</p>
            <h2
              id="active-booking-heading"
              className="mt-0.5 break-words font-display text-xl font-semibold tracking-tight text-ink"
            >
              {booking.roomName}
              <span className="font-sans text-base font-medium text-ink-muted"> · {booking.hostelName}</span>
            </h2>
          </div>
        </div>
        <BookingStatusBadge booking={booking} />
      </div>

      <p className="relative mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
        {bookingStatusDescription(booking)}
      </p>

      <dl className="relative mt-5 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-line/70 pt-5 sm:grid-cols-4">
        <DetailItem label="Seat">
          <span className="font-mono text-[13px]">{booking.seatLabel}</span>
        </DetailItem>
        <DetailItem label="Move-in">{formatDate(booking.startDate)}</DetailItem>
        <DetailItem label="Stay">{formatMonths(booking.months)}</DetailItem>
        <DetailItem label="Total">
          <span className="font-mono tabular">{formatBDT(booking.totalAmount)}</span>
        </DetailItem>
      </dl>

      {isOnHold ? (
        holdExpired ? (
          <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brick/25 bg-danger-soft/60 px-4 py-3">
            <p className="text-sm font-medium text-danger">
              The hold countdown has ended. Refresh to check the latest status of this seat.
            </p>
            <Button variant="outline" size="sm" loading={refreshing} onClick={onRefresh}>
              Refresh status
            </Button>
          </div>
        ) : holdAt ? (
          <div className="relative mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 rounded-2xl border border-marigold-deep/30 bg-warning-soft/70 px-4 py-3">
            <Clock3 className="h-4 w-4 shrink-0 text-warning" aria-hidden />
            <span className="text-sm font-medium text-ink-soft">Hold ends in</span>
            <Countdown expiresAt={holdAt} onExpire={onRefresh} className="text-lg text-warning" />
            <span className="text-xs text-ink-muted sm:text-[13px]">
              Pay before the timer runs out to keep this seat.
            </span>
          </div>
        ) : (
          <p className="relative mt-5 rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-ink-muted">
            Your hold is active, but no expiry time was shared. Open the booking for full details.
          </p>
        )
      ) : null}

      <div className="relative mt-5 flex flex-wrap items-center gap-2.5">
        <Link href={bookingHref} className={buttonClasses({ variant: "primary", size: "md" })}>
          View booking
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        {permissions.canPay ? (
          <Link
            href={`${bookingHref}/pay`}
            className={buttonClasses({ variant: "accent", size: "md" })}
          >
            <CreditCard className="h-4 w-4" aria-hidden />
            Pay now
          </Link>
        ) : null}
      </div>
    </section>
  );
}

export function StudentOverview() {
  const { user } = useAuth();
  const { data, error, loading, refetch } = useApiData("student:overview", () => getStudentStats());

  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div>
      <PageHeader
        eyebrow="Student workspace"
        title={`Welcome back, ${firstName}`}
        description="Your seat, payments and applications at a glance. Keep an eye on any hold countdown so you don't lose your seat."
        actions={
          <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
            <Search className="h-4 w-4" aria-hidden />
            Find a room
          </Link>
        }
      />

      {loading && !data ? (
        <div className="mt-6 space-y-6" aria-busy="true" aria-label="Loading your overview">
          <StatCardsSkeleton />
          <Skeleton className="h-52 w-full rounded-3xl" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
          </div>
        </div>
      ) : error && !data ? (
        <ErrorState
          className="mt-6"
          title="We couldn't load your overview"
          message={getErrorMessage(error)}
          onRetry={refetch}
        />
      ) : data ? (
        <>
          <ActiveBookingPanel
            booking={data.activeBooking}
            fallbackHoldExpiry={data.holdExpiresAt}
            refreshing={loading}
            onRefresh={refetch}
          />

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Total paid"
              value={formatBDT(data.totalPaid)}
              hint="Across all your bookings"
              icon={Wallet}
              tone="marigold"
            />
            <StatCard
              label="Active booking"
              value={data.activeBooking ? bookingStatusMeta(data.activeBooking).label : "None"}
              hint={
                data.activeBooking
                  ? `${data.activeBooking.hostelName} · ${data.activeBooking.roomName}`
                  : "No seat on hold or confirmed"
              }
              icon={CalendarClock}
              tone="pine"
            />
            <StatCard
              label="Total bookings"
              value={formatNumber(data.totalBookings)}
              hint={`${formatNumber(data.completedBookings)} completed ${
                data.completedBookings === 1 ? "stay" : "stays"
              }`}
              icon={FileText}
              tone="info"
            />
            <StatCard
              label="Pending payments"
              value={formatNumber(data.pendingPayments)}
              hint={data.pendingPayments > 0 ? "Finish paying before a hold ends" : "Nothing waiting on you"}
              icon={CreditCard}
              tone={data.pendingPayments > 0 ? "brick" : "pine"}
            />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Link
              href="/dashboard/student/bookings"
              className="group flex items-start gap-3.5 rounded-3xl border border-line bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-pine/40 hover:shadow-lift"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-mist text-pine">
                <BedDouble className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-base font-semibold tracking-tight text-ink">
                  My bookings
                </span>
                <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-muted">
                  Pay, edit, cancel or delete bookings, and follow each application from hold to approval.
                </span>
              </span>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-pine"
                aria-hidden
              />
            </Link>

            <Link
              href="/dashboard/student/payments"
              className="group flex items-start gap-3.5 rounded-3xl border border-line bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-pine/40 hover:shadow-lift"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-marigold-soft text-warning">
                <ReceiptText className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-base font-semibold tracking-tight text-ink">
                  Payment history
                </span>
                <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-muted">
                  Every payment, refund and transaction reference in one calm place.
                </span>
              </span>
              <ArrowRight
                className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-pine"
                aria-hidden
              />
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
