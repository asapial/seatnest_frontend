"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Info,
  RefreshCw,
  Search,
  Undo2,
  XCircle,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { Skeleton, SkeletonText } from "@/components/ui/states";
import { ResultPanel, type ResultTone } from "@/components/dashboard/result-panel";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/booking-bits";
import { ApiError, getErrorMessage } from "@/lib/api/core";
import { getBooking, getBookingPermissions } from "@/lib/api/bookings";
import { useApiData } from "@/lib/hooks";
import { bookingStatusDescription } from "@/lib/status";
import type { Booking } from "@/lib/types";
import { formatBDT } from "@/lib/utils";

export type PaymentResultKind = "success" | "fail" | "cancel";

function BookingSummaryBox({ booking }: { booking: Booking }) {
  return (
    <dl className="space-y-2.5 rounded-2xl border border-line bg-paper px-4 py-3.5 text-sm">
      <div className="flex items-start justify-between gap-3">
        <dt className="shrink-0 text-ink-muted">Booking</dt>
        <dd className="min-w-0 break-words text-right font-medium text-ink">
          {booking.roomName} · {booking.hostelName}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-ink-muted">Amount</dt>
        <dd className="font-mono font-semibold tabular text-ink">{formatBDT(booking.totalAmount)}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-ink-muted">Status</dt>
        <dd className="flex flex-wrap justify-end gap-1.5">
          <BookingStatusBadge booking={booking} />
          <PaymentStatusBadge status={booking.paymentStatus} />
        </dd>
      </div>
    </dl>
  );
}

function HoldCountdownBox({ expiresAt, onExpire }: { expiresAt: string | null; onExpire: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl border border-marigold-deep/30 bg-warning-soft/70 px-4 py-3 text-sm">
      <Clock3 className="h-4 w-4 shrink-0 text-warning" aria-hidden />
      {expiresAt ? (
        <>
          <span className="font-medium text-ink-soft">Your hold ends in</span>
          <Countdown expiresAt={expiresAt} onExpire={onExpire} className="text-lg text-warning" />
        </>
      ) : (
        <span className="font-medium text-ink-soft">Your seat is held for a short time — pay soon to keep it.</span>
      )}
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Checking your payment"
      className="mx-auto w-full max-w-2xl rounded-3xl border border-line bg-card p-6 text-center shadow-card sm:p-8"
    >
      <Skeleton className="mx-auto h-14 w-14 rounded-2xl" />
      <Skeleton className="mx-auto mt-5 h-3 w-28" />
      <Skeleton className="mx-auto mt-3 h-7 w-72 max-w-full" />
      <div className="mx-auto mt-4 max-w-md">
        <SkeletonText lines={2} />
      </div>
      <div className="mx-auto mt-6 h-28 max-w-md rounded-2xl">
        <Skeleton className="h-full w-full" />
      </div>
      <Skeleton className="mx-auto mt-6 h-10 w-44 rounded-full" />
    </div>
  );
}

function linkButton(variant: "primary" | "outline" | "accent", href: string, label: string, icon?: ReactNode) {
  return (
    <Link href={href} className={buttonClasses({ variant, size: "md" })}>
      {icon}
      {label}
    </Link>
  );
}

export function PaymentResult({ kind }: { kind: PaymentResultKind }) {
  const searchParams = useSearchParams();
  const bookingId = (searchParams.get("bookingId") ?? "").trim();

  const { data: booking, error, loading, refetch } = useApiData(bookingId ? `student:booking:${bookingId}` : null, () =>
    getBooking(bookingId),
  );

  /* ── No booking reference: generic outcome ─────────────────────────────── */

  if (!bookingId) {
    const generic: { tone: ResultTone; icon: ReactNode; eyebrow: string; title: string; description: string } =
      kind === "success"
        ? {
            tone: "success",
            icon: <CheckCircle2 className="h-6 w-6" aria-hidden />,
            eyebrow: "Payment submitted",
            title: "Thanks — we're confirming your payment",
            description:
              "If you just finished paying, your booking will update in a moment. Open your bookings to see the live status and any hold countdown.",
          }
        : kind === "fail"
          ? {
              tone: "danger",
              icon: <XCircle className="h-6 w-6" aria-hidden />,
              eyebrow: "Payment failed",
              title: "Your payment didn't go through",
              description:
                "Nothing was charged for this attempt. Open your bookings to retry the payment while your seat is still on hold.",
            }
          : {
              tone: "warning",
              icon: <Undo2 className="h-6 w-6" aria-hidden />,
              eyebrow: "Payment cancelled",
              title: "Payment cancelled — nothing was charged",
              description:
                "You closed the payment page before finishing. If your booking is still on hold, you can resume payment from your bookings before the countdown ends.",
            };

    return (
      <div className="mx-auto w-full max-w-2xl">
        <ResultPanel
          tone={generic.tone}
          icon={generic.icon}
          eyebrow={generic.eyebrow}
          title={generic.title}
          description={generic.description}
          actions={
            <>
              {linkButton("primary", "/dashboard/student/bookings", "View my bookings")}
              {linkButton("outline", "/dashboard/student/payments", "Payment history")}
            </>
          }
        />
      </div>
    );
  }

  /* ── Booking-backed outcome ────────────────────────────────────────────── */

  if (loading && !booking) {
    return (
      <div className="mx-auto w-full max-w-2xl">
        <ResultSkeleton />
      </div>
    );
  }

  if (!booking) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="mx-auto w-full max-w-2xl">
        {notFound ? (
          <ResultPanel
            tone="neutral"
            icon={<Info className="h-6 w-6" aria-hidden />}
            eyebrow="Booking not found"
            title="We couldn't find that booking"
            description="The link may be out of date, or the booking was removed. Open your bookings to check the latest status."
            actions={
              <>
                {linkButton("primary", "/dashboard/student/bookings", "View my bookings")}
                {linkButton("outline", "/dashboard/student/payments", "Payment history")}
              </>
            }
          />
        ) : (
          <ResultPanel
            tone="danger"
            icon={<XCircle className="h-6 w-6" aria-hidden />}
            eyebrow="Something went wrong"
            title="We couldn't load your booking"
            description={getErrorMessage(error)}
            actions={
              <>
                <Button variant="primary" onClick={refetch}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Try again
                </Button>
                {linkButton("outline", "/dashboard/student/bookings", "My bookings")}
              </>
            }
          />
        )}
      </div>
    );
  }

  const permissions = getBookingPermissions(booking);
  const detailHref = `/dashboard/student/bookings/${encodeURIComponent(booking.id || bookingId)}`;
  const payHref = `${detailHref}/pay`;
  const holdAt = booking.holdExpiresAt;
  const note = booking.note?.trim();

  let panel: ReactNode;

  if (permissions.isAwaitingApproval || permissions.isApproved || booking.status === "COMPLETED") {
    panel = (
      <ResultPanel
        tone="success"
        icon={<BadgeCheck className="h-6 w-6" aria-hidden />}
        eyebrow={kind === "success" ? "Payment received" : "Booking already paid"}
        title={
          kind === "success"
            ? "Payment received — your seat is secured"
            : "This booking is already paid"
        }
        description={bookingStatusDescription(booking)}
        actions={
          <>
            {linkButton("primary", detailHref, "View booking")}
            {linkButton("outline", "/dashboard/student/bookings", "My bookings")}
          </>
        }
      >
        <BookingSummaryBox booking={booking} />
      </ResultPanel>
    );
  } else if (permissions.canPay) {
    if (kind === "fail") {
      panel = (
        <ResultPanel
          tone="danger"
          icon={<XCircle className="h-6 w-6" aria-hidden />}
          eyebrow="Payment didn't go through"
          title="Your seat is still on hold"
          description="Your bank or payment partner didn't complete the payment, so nothing was charged. Your seat is still held for a short time — try again before the countdown ends."
          actions={
            <>
              {linkButton("accent", payHref, "Try payment again")}
              {linkButton("outline", detailHref, "View booking")}
            </>
          }
        >
          <div className="space-y-3">
            <HoldCountdownBox expiresAt={holdAt} onExpire={refetch} />
            <BookingSummaryBox booking={booking} />
          </div>
        </ResultPanel>
      );
    } else if (kind === "cancel") {
      panel = (
        <ResultPanel
          tone="warning"
          icon={<Undo2 className="h-6 w-6" aria-hidden />}
          eyebrow="Payment cancelled"
          title="Your seat is still on hold"
          description="You closed the payment page before finishing, so nothing was charged. Your seat is still held for a short time — finish payment before the countdown ends."
          actions={
            <>
              {linkButton("accent", payHref, "Resume payment")}
              {linkButton("outline", detailHref, "View booking")}
            </>
          }
        >
          <div className="space-y-3">
            <HoldCountdownBox expiresAt={holdAt} onExpire={refetch} />
            <BookingSummaryBox booking={booking} />
          </div>
        </ResultPanel>
      );
    } else {
      panel = (
        <ResultPanel
          tone="info"
          icon={<Clock3 className="h-6 w-6" aria-hidden />}
          eyebrow="Checking your payment"
          title="We're confirming your payment"
          description="If you completed the payment, your booking status will update here in a moment. Wait a few seconds and check again — while the hold is still active, your seat is yours."
          actions={
            <>
              <Button variant="primary" loading={loading} onClick={refetch}>
                <RefreshCw className="h-4 w-4" aria-hidden />
                Check again
              </Button>
              {linkButton("outline", detailHref, "View booking")}
            </>
          }
        >
          <div className="space-y-3">
            <HoldCountdownBox expiresAt={holdAt} onExpire={refetch} />
            <BookingSummaryBox booking={booking} />
          </div>
        </ResultPanel>
      );
    }
  } else if (permissions.holdExpired) {
    panel = (
      <ResultPanel
        tone="warning"
        icon={<Clock3 className="h-6 w-6" aria-hidden />}
        eyebrow="Hold ended"
        title="This hold has expired"
        description="The payment window closed before payment was confirmed, so the seat may have been released for other students. If you believe you were charged, contact the hostel manager with your transaction reference."
        actions={
          <>
            <Button variant="primary" loading={loading} onClick={refetch}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Refresh status
            </Button>
            {linkButton("outline", "/rooms", "Find another room", <Search className="h-4 w-4" aria-hidden />)}
          </>
        }
        footer={
          <p className="text-center text-sm text-ink-muted">
            <Link href={detailHref} className="font-medium text-pine underline-offset-2 hover:underline">
              View booking details
            </Link>
          </p>
        }
      >
        <BookingSummaryBox booking={booking} />
      </ResultPanel>
    );
  } else if (booking.status === "UNKNOWN") {
    panel = (
      <ResultPanel
        tone="info"
        icon={<RefreshCw className="h-6 w-6" aria-hidden />}
        eyebrow="Still processing"
        title="We're reading your booking status"
        description={bookingStatusDescription(booking)}
        actions={
          <>
            <Button variant="primary" loading={loading} onClick={refetch}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Check again
            </Button>
            {linkButton("outline", detailHref, "View booking")}
          </>
        }
      >
        <BookingSummaryBox booking={booking} />
      </ResultPanel>
    );
  } else if (booking.status === "REJECTED" || booking.status === "CANCELLED" || booking.status === "EXPIRED") {
    const title =
      booking.status === "REJECTED"
        ? "This application wasn't approved"
        : booking.status === "CANCELLED"
          ? "This booking was cancelled"
          : "This hold has expired";
    const tone: ResultTone = booking.status === "REJECTED" ? "danger" : booking.status === "CANCELLED" ? "neutral" : "warning";
    panel = (
      <ResultPanel
        tone={tone}
        icon={<Info className="h-6 w-6" aria-hidden />}
        eyebrow="Booking update"
        title={title}
        description={bookingStatusDescription(booking)}
        actions={
          <>
            {linkButton("primary", detailHref, "View booking")}
            {linkButton("outline", "/rooms", "Browse rooms", <Search className="h-4 w-4" aria-hidden />)}
          </>
        }
      >
        <div className="space-y-3">
          {note ? (
            <div className="rounded-2xl border border-line bg-paper px-4 py-3 text-sm leading-relaxed text-ink-soft">
              <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                Note from the manager
              </p>
              <p className="mt-1 whitespace-pre-line">{note}</p>
            </div>
          ) : null}
          <BookingSummaryBox booking={booking} />
        </div>
      </ResultPanel>
    );
  } else {
    panel = (
      <ResultPanel
        tone="info"
        icon={<Info className="h-6 w-6" aria-hidden />}
        eyebrow="Nothing to pay right now"
        title="There's nothing to pay on this booking"
        description={bookingStatusDescription(booking)}
        actions={
          <>
            <Button variant="primary" loading={loading} onClick={refetch}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Refresh status
            </Button>
            {linkButton("outline", detailHref, "View booking")}
          </>
        }
      >
        <BookingSummaryBox booking={booking} />
      </ResultPanel>
    );
  }

  return <div className="mx-auto w-full max-w-2xl">{panel}</div>;
}
