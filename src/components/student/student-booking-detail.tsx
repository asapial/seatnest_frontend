"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock3,
  CreditCard,
  ExternalLink,
  FileText,
  Pencil,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { EmptyState, ErrorState, Skeleton, SkeletonText } from "@/components/ui/states";
import { BackLink, DashCard, DetailItem, PageHeader } from "@/components/dashboard/page-parts";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/booking-bits";
import { ApiError, getErrorMessage } from "@/lib/api/core";
import { getBooking, getBookingPermissions } from "@/lib/api/bookings";
import { useApiData } from "@/lib/hooks";
import { bookingStatusDescription } from "@/lib/status";
import { cn, formatBDT, formatDate, formatDateTime, formatMonths } from "@/lib/utils";
import { CancelBookingDialog, DeleteBookingDialog, EditBookingDialog } from "./booking-dialogs";

export function BookingDetailView({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const { data: booking, error, loading, refetch } = useApiData(`student:booking:${bookingId}`, () =>
    getBooking(bookingId),
  );

  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (loading && !booking) return <BookingDetailSkeleton />;

  if (!booking) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div>
        <BackLink href="/dashboard/student/bookings">Back to my bookings</BackLink>
        <div className="mt-5">
          {notFound ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" aria-hidden />}
              title="We couldn't find this booking"
              description="It may have been deleted, or the link is out of date. Your other bookings are waiting in your list."
              action={
                <Link
                  href="/dashboard/student/bookings"
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  View my bookings
                </Link>
              }
            />
          ) : (
            <ErrorState
              title="We couldn't load this booking"
              message={getErrorMessage(error)}
              onRetry={refetch}
            />
          )}
        </div>
      </div>
    );
  }

  const permissions = getBookingPermissions(booking);
  const detailHref = `/dashboard/student/bookings/${encodeURIComponent(booking.id)}`;
  const holdAt = booking.holdExpiresAt;
  const isOnHold = booking.status === "HOLD";
  const hasNote = Boolean(booking.note?.trim());
  const hasAnyAction =
    permissions.canPay || permissions.canEdit || permissions.canCancel || permissions.canDelete;

  return (
    <div>
      <BackLink href="/dashboard/student/bookings">Back to my bookings</BackLink>

      <div className="mt-4">
        <PageHeader
          eyebrow="Booking details"
          title={booking.roomName}
          description={
            <>
              {booking.hostelName}
              {booking.area ? ` · ${booking.area}` : ""}
            </>
          }
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <BookingStatusBadge booking={booking} />
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>
          }
        />
      </div>

      {isOnHold ? (
        <section
          aria-label="Hold countdown"
          className={cn(
            "mt-6 rounded-3xl border p-5 shadow-card sm:p-6",
            permissions.holdExpired
              ? "border-brick/25 bg-danger-soft/50"
              : "border-marigold-deep/30 bg-warning-soft/70",
          )}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-card shadow-sm",
                  permissions.holdExpired ? "text-danger" : "text-warning",
                )}
              >
                <Clock3 className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Seat on hold</p>
                {permissions.holdExpired ? (
                  <p className="mt-1 text-sm font-medium leading-relaxed text-danger">
                    The hold countdown has ended. Refresh to see whether the seat is still yours.
                  </p>
                ) : holdAt ? (
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm text-ink-soft">
                    Pay within
                    <Countdown expiresAt={holdAt} onExpire={refetch} className="text-2xl text-warning" />
                    to keep this seat.
                  </p>
                ) : (
                  <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                    Complete payment before the hold expires to keep this seat.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {permissions.holdExpired ? (
                <Button variant="outline" loading={loading} onClick={refetch}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Refresh status
                </Button>
              ) : null}
              {permissions.canPay ? (
                <Link
                  href={`${detailHref}/pay`}
                  className={buttonClasses({ variant: "accent", size: "md" })}
                >
                  <CreditCard className="h-4 w-4" aria-hidden />
                  Pay now
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <DashCard title="What this status means">
            <p className="text-sm leading-relaxed text-ink-soft">{bookingStatusDescription(booking)}</p>
            {hasNote ? (
              <div
                className={cn(
                  "mt-4 rounded-2xl border px-4 py-3 text-sm leading-relaxed",
                  booking.status === "REJECTED"
                    ? "border-brick/25 bg-danger-soft/50 text-ink-soft"
                    : "border-line bg-paper text-ink-soft",
                )}
              >
                <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
                  Note from the manager
                </p>
                <p className="mt-1 whitespace-pre-line">{booking.note}</p>
              </div>
            ) : null}
          </DashCard>

          <DashCard title="Booking summary">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <DetailItem label="Hostel">{booking.hostelName}</DetailItem>
              <DetailItem label="Room">{booking.roomName}</DetailItem>
              <DetailItem label="Seat">
                <span className="font-mono text-[13px]">{booking.seatLabel}</span>
              </DetailItem>
              <DetailItem label="Move-in date">{formatDate(booking.startDate)}</DetailItem>
              <DetailItem label="Stay length">{formatMonths(booking.months)}</DetailItem>
              <DetailItem label="Monthly rent">
                <span className="font-mono tabular">{formatBDT(booking.monthlyRent)}</span>
              </DetailItem>
              <DetailItem label="Total amount">
                <span className="font-mono text-base font-semibold tabular text-ink">
                  {formatBDT(booking.totalAmount)}
                </span>
              </DetailItem>
              <DetailItem label="Payment status">
                {booking.paymentStatus ? (
                  <PaymentStatusBadge status={booking.paymentStatus} />
                ) : (
                  <span className="font-normal text-ink-muted">Not paid yet</span>
                )}
              </DetailItem>
              <DetailItem label="Booked on">{formatDateTime(booking.createdAt)}</DetailItem>
              {booking.paidAt ? (
                <DetailItem label="Paid on">{formatDateTime(booking.paidAt)}</DetailItem>
              ) : null}
              <DetailItem label="Booking reference" className="col-span-2 sm:col-span-3">
                <span className="break-all font-mono text-[13px] font-normal text-ink-soft">
                  {booking.id || "—"}
                </span>
              </DetailItem>
            </dl>

            {booking.roomId ? (
              <div className="mt-5 border-t border-line/70 pt-4">
                <Link
                  href={`/rooms/${encodeURIComponent(booking.roomId)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-pine underline-offset-2 transition-colors hover:underline"
                >
                  View the room listing
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            ) : null}
          </DashCard>
        </div>

        <aside className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:self-start">
          <DashCard title="Actions">
            {hasAnyAction ? (
              <div className="space-y-2.5">
                {permissions.canPay ? (
                  <Link
                    href={`${detailHref}/pay`}
                    className={buttonClasses({ variant: "accent", size: "md", className: "w-full" })}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden />
                    Pay now
                  </Link>
                ) : null}
                {permissions.canEdit ? (
                  <Button variant="outline" className="w-full" onClick={() => setEditOpen(true)}>
                    <Pencil className="h-4 w-4" aria-hidden />
                    Edit booking
                  </Button>
                ) : null}
                {permissions.canCancel ? (
                  <Button
                    variant="dangerOutline"
                    className="w-full"
                    onClick={() => setCancelOpen(true)}
                  >
                    <XCircle className="h-4 w-4" aria-hidden />
                    Cancel booking
                  </Button>
                ) : null}
                {permissions.canDelete ? (
                  <Button
                    variant="dangerOutline"
                    className="w-full"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                    Delete booking record
                  </Button>
                ) : null}

                <p className="pt-1 text-xs leading-relaxed text-ink-muted">
                  {permissions.isHolding
                    ? "You can edit or cancel while the hold is active. Once the hold ends, the seat may be released."
                    : permissions.canDelete
                      ? "Deleting only removes this record from your history. It doesn't change your seat or payments."
                      : "Cancelling releases the seat. If you've already paid, the hostel manager handles any refund."}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm leading-relaxed text-ink-muted">
                  There&apos;s nothing to do on this booking right now. We&apos;ll show new options here as its status
                  changes.
                </p>
              </div>
            )}

            <div className="mt-4 border-t border-line/70 pt-4">
              <Link
                href="/dashboard/student/payments"
                className={buttonClasses({ variant: "ghost", size: "sm", className: "w-full" })}
              >
                <ReceiptText className="h-4 w-4" aria-hidden />
                View payment history
              </Link>
            </div>
          </DashCard>

          {!hasAnyAction && !permissions.isApproved && !permissions.isAwaitingApproval ? (
            <DashCard title="Looking for another seat?">
              <p className="text-sm leading-relaxed text-ink-muted">
                Browse verified rooms across Dhaka and hold a free seat in minutes.
              </p>
              <Link
                href="/rooms"
                className={buttonClasses({ variant: "primary", size: "md", className: "mt-3 w-full" })}
              >
                <Search className="h-4 w-4" aria-hidden />
                Browse rooms
              </Link>
            </DashCard>
          ) : null}
        </aside>
      </div>

      <EditBookingDialog booking={booking} open={editOpen} onOpenChange={setEditOpen} onDone={refetch} />
      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onDone={refetch}
      />
      <DeleteBookingDialog
        booking={booking}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDone={() => router.push("/dashboard/student/bookings")}
      />
    </div>
  );
}

export function BookingDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading booking">
      <Skeleton className="h-4 w-36" />
      <div className="mt-4 space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-44" />
      </div>
      <Skeleton className="mt-6 h-24 w-full rounded-3xl" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
            <Skeleton className="h-5 w-44" />
            <SkeletonText lines={3} className="mt-4" />
          </div>
          <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
            <Skeleton className="h-5 w-40" />
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 9 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
          <Skeleton className="h-5 w-24" />
          <div className="mt-4 space-y-2.5">
            <Skeleton className="h-10 w-full rounded-full" />
            <Skeleton className="h-10 w-full rounded-full" />
            <Skeleton className="h-10 w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
