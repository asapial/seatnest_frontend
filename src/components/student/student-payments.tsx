"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ReceiptText, Wallet } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, InlineSpinner, RowsSkeleton } from "@/components/ui/states";
import { PageHeader } from "@/components/dashboard/page-parts";
import { PaymentStatusBadge, RefundStatusBadge } from "@/components/dashboard/booking-bits";
import { getErrorMessage } from "@/lib/api/core";
import { listMyPayments } from "@/lib/api/payments";
import { useApiData } from "@/lib/hooks";
import { cn, formatBDT, formatDateTime, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 8;

const PAYMENT_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

export function StudentPayments() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const dataKey = `student:payments:${status}|${page}`;
  const { data, error, loading, refetch } = useApiData(dataKey, () =>
    listMyPayments({ status: status || undefined, page, limit: PAGE_SIZE }),
  );

  const payments = data?.payments ?? [];
  const meta = data?.meta ?? null;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const total = meta?.total ?? payments.length;
  const currentPage = Math.max(1, meta?.page ?? page);
  const rangeStart = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + payments.length - 1);
  const filterLabel = PAYMENT_FILTERS.find((option) => option.value === status)?.label ?? "";

  function changeFilter(next: string) {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Student workspace"
        title="Payments"
        description="Every payment you've made through SeatNest, with its transaction reference, status and refund progress."
        actions={
          <Link href="/dashboard/student/bookings" className={buttonClasses({ variant: "outline", size: "md" })}>
            My bookings
          </Link>
        }
      />

      <div className="mt-6 rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5">
        <div
          role="group"
          aria-label="Filter payments by status"
          className="flex flex-wrap gap-1.5"
        >
          {PAYMENT_FILTERS.map((option) => {
            const active = status === option.value;
            return (
              <button
                key={option.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => changeFilter(option.value)}
                className={cn(
                  "h-9 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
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

      <section aria-label="Payment history" className="mt-5">
        {loading && !data ? (
          <RowsSkeleton rows={4} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load your payments"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : payments.length === 0 ? (
          status ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" aria-hidden />}
              title={`No ${filterLabel.toLowerCase()} payments`}
              description="None of your payments are in this state right now. Try another filter or view your full history."
              action={
                <button type="button" onClick={() => changeFilter("")} className={buttonClasses({ variant: "primary", size: "md" })}>
                  Show all payments
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" aria-hidden />}
              title="No payments yet"
              description="When you pay to keep a seat on hold, the payment and its transaction reference will show up here."
              action={
                <Link href="/dashboard/student/bookings" className={buttonClasses({ variant: "primary", size: "md" })}>
                  <Wallet className="h-4 w-4" aria-hidden />
                  Go to my bookings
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
                {total === 1 ? "payment" : "payments"}
              </p>
              {loading ? (
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <InlineSpinner />
                  Refreshing…
                </span>
              ) : null}
            </div>

            <ul className="space-y-3">
              {payments.map((payment, index) => {
                const when = payment.paidAt ?? payment.createdAt;
                const hasMethod = Boolean(payment.method && payment.method !== "—");
                return (
                  <li
                    key={payment.id || `${payment.transactionId}-${index}`}
                    className="rounded-2xl border border-line bg-card p-4 shadow-card sm:p-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div className="min-w-0">
                        <p className="break-all font-mono text-[11.5px] uppercase tracking-wide text-ink-muted">
                          Ref {payment.transactionId}
                        </p>
                        <h3 className="mt-1 break-words font-display text-base font-semibold tracking-tight text-ink">
                          {payment.hostelName || "SeatNest payment"}
                          {payment.roomName ? (
                            <span className="font-sans text-sm font-medium text-ink-muted"> · {payment.roomName}</span>
                          ) : null}
                        </h3>
                        <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">
                          {hasMethod ? `Paid with ${payment.method}` : "Payment method not recorded"} ·{" "}
                          {formatDateTime(when)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-col sm:items-end">
                        <span className="font-mono text-lg font-semibold tabular text-ink">
                          {formatBDT(payment.amount)}
                        </span>
                        <div className="flex flex-wrap gap-1.5 sm:justify-end">
                          <PaymentStatusBadge status={payment.status} dot />
                          <RefundStatusBadge payment={payment} />
                        </div>
                      </div>
                    </div>
                    {payment.bookingId ? (
                      <div className="mt-3 border-t border-line/70 pt-3">
                        <Link
                          href={`/dashboard/student/bookings/${encodeURIComponent(payment.bookingId)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg text-[13px] font-medium text-pine underline-offset-2 hover:underline"
                        >
                          View booking
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </Link>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>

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
