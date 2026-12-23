"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Clock3,
  CreditCard,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, InlineSpinner, RowsSkeleton } from "@/components/ui/states";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/booking-bits";
import { DetailItem, PageHeader } from "@/components/dashboard/page-parts";
import { getBookingPermissions, listBookings } from "@/lib/api/bookings";
import { getErrorMessage } from "@/lib/api/core";
import { useApiData } from "@/lib/hooks";
import { BOOKING_FILTERS, bookingStatusDescription } from "@/lib/status";
import type { Booking } from "@/lib/types";
import { cn, formatBDT, formatDate, formatDateShort, formatMonths, formatNumber } from "@/lib/utils";
import { CancelBookingDialog, DeleteBookingDialog, EditBookingDialog } from "./booking-dialogs";

const PAGE_SIZE = 6;

function BookingCard({
  booking,
  onChanged,
  onDeleted,
}: {
  booking: Booking;
  onChanged: () => void;
  onDeleted: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const permissions = getBookingPermissions(booking);
  const detailHref = `/dashboard/student/bookings/${encodeURIComponent(booking.id)}`;
  const holdAt = booking.holdExpiresAt;
  const hasNote = Boolean(booking.note?.trim());

  return (
    <article className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-pine">
            <span>{booking.hostelName}</span>
            {booking.area ? (
              <>
                <span aria-hidden>·</span>
                <span className="text-ink-muted">{booking.area}</span>
              </>
            ) : null}
          </p>
          <h3 className="mt-1 break-words font-display text-xl font-semibold tracking-tight text-ink">
            {booking.roomName}
          </h3>
          <p className="mt-0.5 text-[13px] text-ink-muted">
            Seat <span className="font-mono font-medium text-ink-soft">{booking.seatLabel}</span>
          </p>
        </div>

        <div className="sm:shrink-0 sm:text-right">
          <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
            <BookingStatusBadge booking={booking} />
            <PaymentStatusBadge status={booking.paymentStatus} />
          </div>
          <p className="mt-1.5 font-mono text-lg font-semibold tabular text-ink">
            {formatBDT(booking.totalAmount)}
          </p>
          <p className="text-xs text-ink-muted">
            {formatBDT(booking.monthlyRent)}/month × {formatMonths(booking.months)}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-line/70 pt-4 sm:grid-cols-4">
        <DetailItem label="Move-in">{formatDate(booking.startDate)}</DetailItem>
        <DetailItem label="Stay">{formatMonths(booking.months)}</DetailItem>
        <DetailItem label="Monthly rent">
          <span className="font-mono tabular">{formatBDT(booking.monthlyRent)}</span>
        </DetailItem>
        <DetailItem label="Booked on">{formatDateShort(booking.createdAt)}</DetailItem>
      </dl>

      {booking.status === "HOLD" ? (
        permissions.holdExpired ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-brick/25 bg-danger-soft/60 px-3.5 py-2.5">
            <p className="text-[13px] font-medium leading-snug text-danger">
              The hold countdown ended. Refresh to see whether the seat was released.
            </p>
            <Button variant="outline" size="sm" onClick={onChanged}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              Refresh
            </Button>
          </div>
        ) : holdAt ? (
          <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-marigold-deep/30 bg-warning-soft/70 px-3.5 py-2.5 text-sm">
            <Clock3 className="h-4 w-4 shrink-0 text-warning" aria-hidden />
            <span className="font-medium text-ink-soft">Hold ends in</span>
            <Countdown expiresAt={holdAt} onExpire={onChanged} className="text-warning" />
            <span className="text-xs text-ink-muted">Pay before the timer runs out.</span>
          </div>
        ) : null
      ) : null}

      <p className="mt-4 text-[13px] leading-relaxed text-ink-muted">{bookingStatusDescription(booking)}</p>

      {hasNote ? (
        <div
          className={cn(
            "mt-4 rounded-2xl border px-3.5 py-2.5 text-[13px] leading-relaxed",
            booking.status === "REJECTED"
              ? "border-brick/25 bg-danger-soft/50 text-ink-soft"
              : "border-line bg-paper text-ink-soft",
          )}
        >
          <span className="font-semibold text-ink">Note from the manager: </span>
          {booking.note}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {permissions.canPay ? (
          <Link
            href={`${detailHref}/pay`}
            className={buttonClasses({ variant: "accent", size: "sm" })}
          >
            <CreditCard className="h-3.5 w-3.5" aria-hidden />
            Pay now
          </Link>
        ) : null}
        <Link
          href={detailHref}
          className={buttonClasses({
            variant: permissions.canPay ? "outline" : "primary",
            size: "sm",
          })}
        >
          View details
        </Link>
        {permissions.canEdit ? (
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Edit
          </Button>
        ) : null}
        {permissions.canCancel ? (
          <Button variant="dangerOutline" size="sm" onClick={() => setCancelOpen(true)}>
            <XCircle className="h-3.5 w-3.5" aria-hidden />
            Cancel
          </Button>
        ) : null}
        {permissions.canDelete ? (
          <Button variant="dangerOutline" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Delete
          </Button>
        ) : null}
      </div>

      <EditBookingDialog booking={booking} open={editOpen} onOpenChange={setEditOpen} onDone={onChanged} />
      <CancelBookingDialog
        booking={booking}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onDone={onChanged}
      />
      <DeleteBookingDialog
        booking={booking}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onDone={onDeleted}
      />
    </article>
  );
}

export function StudentBookings() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const dataKey = `student:bookings:${status}|${page}`;
  const { data, error, loading, refetch } = useApiData(dataKey, () =>
    listBookings({ status: status || undefined, page, limit: PAGE_SIZE }),
  );

  const items = data?.items ?? [];
  const meta = data?.meta ?? null;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const total = meta?.total ?? items.length;
  const currentPage = Math.max(1, meta?.page ?? page);
  const rangeStart = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + items.length - 1);
  const filterLabel = BOOKING_FILTERS.find((option) => option.value === status)?.label ?? "";

  function changeFilter(next: string) {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  }

  function handleDeleted() {
    if (page > 1 && items.length <= 1) {
      setPage((previous) => Math.max(1, previous - 1));
      return;
    }
    refetch();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Student workspace"
        title="My bookings"
        description="Every seat you've held, paid for or completed. Pay, edit or cancel while a hold is active, and follow each application to approval."
        actions={
          <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
            <Search className="h-4 w-4" aria-hidden />
            Find a room
          </Link>
        }
      />

      <div className="mt-6 rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5">
        <div
          role="group"
          aria-label="Filter bookings by status"
          className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {BOOKING_FILTERS.map((option) => {
            const active = status === option.value;
            return (
              <button
                key={option.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => changeFilter(option.value)}
                className={cn(
                  "h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                  active
                    ? "border-pine bg-pine text-paper shadow-sm"
                    : "border-line-strong bg-card text-ink-soft hover:border-pine hover:text-pine",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <section aria-label="Your bookings" className="mt-5">
        {loading && !data ? (
          <RowsSkeleton rows={4} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load your bookings"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          status ? (
            <EmptyState
              icon={<Search className="h-5 w-5" aria-hidden />}
              title={`No matches for “${filterLabel}”`}
              description="None of your bookings are in this state right now. Try another filter or view all of your bookings."
              action={
                <Button variant="primary" onClick={() => changeFilter("")}>
                  Show all bookings
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<CreditCard className="h-5 w-5" aria-hidden />}
              title="No bookings yet"
              description="Pick a room, hold a free seat for a short time and pay before the countdown ends. Your bookings will show up here with their live status."
              action={
                <Link href="/rooms" className={buttonClasses({ variant: "primary", size: "md" })}>
                  <Search className="h-4 w-4" aria-hidden />
                  Browse rooms
                </Link>
              }
            />
          )
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink-soft">
                Showing <span className="font-semibold text-ink">{formatNumber(rangeStart)}</span>–
                <span className="font-semibold text-ink">{formatNumber(rangeEnd)}</span> of{" "}
                <span className="font-semibold text-ink">{formatNumber(total)}</span>{" "}
                {total === 1 ? "booking" : "bookings"}
              </p>
              {loading ? (
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <InlineSpinner />
                  Refreshing…
                </span>
              ) : null}
            </div>

            <div className="space-y-4">
              {items.map((booking, index) => (
                <BookingCard
                  key={booking.id || `${booking.roomName}-${index}`}
                  booking={booking}
                  onChanged={refetch}
                  onDeleted={handleDeleted}
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <Pagination
                className="mt-6"
                page={Math.min(currentPage, totalPages)}
                totalPages={totalPages}
                disabled={loading}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
