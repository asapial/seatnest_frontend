"use client";

import { useState } from "react";
import { CheckCircle2, ReceiptText, RefreshCw, Search } from "lucide-react";
import { PaymentStatusBadge, RefundStatusBadge } from "@/components/dashboard/booking-bits";
import { DetailItem, PageHeader } from "@/components/dashboard/page-parts";
import { useAuth, useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, InlineSpinner, RowsSkeleton } from "@/components/ui/states";
import { listAdminPayments, markRefundCompleted } from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/api/core";
import { isRefundDone, isRefundPending } from "@/lib/api/payments";
import { useApiData } from "@/lib/hooks";
import type { Payment } from "@/lib/types";
import { cn, formatBDT, formatDateTime, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 8;

const FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: "PAID", label: "Paid" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUND_PENDING", label: "Refund pending" },
  { value: "REFUNDED", label: "Refunded" },
];

function canMarkRefundDone(payment: Payment): boolean {
  return isRefundPending(payment) && !isRefundDone(payment);
}

export function AdminPayments() {
  const toast = useToast();
  const { isDemoAdmin } = useAuth();
  const readOnly = isDemoAdmin;

  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const { data, error, loading, refetch } = useApiData(`admin:payments:${status}|${page}`, () =>
    listAdminPayments({ status: status || undefined, page, limit: PAGE_SIZE }),
  );

  const [target, setTarget] = useState<Payment | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const meta = data?.meta ?? null;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const total = meta?.total ?? items.length;
  const currentPage = Math.max(1, meta?.page ?? page);
  const rangeStart = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + items.length - 1);
  const filterLabel = FILTERS.find((option) => option.value === status)?.label ?? "";

  function changeFilter(next: string) {
    if (next === status) return;
    setStatus(next);
    setPage(1);
  }

  function openDialog(payment: Payment) {
    if (readOnly || !payment.id || !canMarkRefundDone(payment)) return;
    setDialogError(null);
    setTarget(payment);
  }

  function closeDialog() {
    if (saving) return;
    setTarget(null);
    setDialogError(null);
  }

  async function handleMarkDone() {
    if (!target || saving || readOnly || !target.id) return;
    const payment = target;
    setSaving(true);
    setDialogError(null);
    try {
      await markRefundCompleted(payment.id);
    } catch (err) {
      setDialogError(getErrorMessage(err));
      setSaving(false);
      return;
    }
    toast.success(
      `Refund for ${payment.studentName} (${formatBDT(payment.amount)}) was marked as done.`,
    );
    setTarget(null);
    setSaving(false);
    // Under the "Refund pending" filter the row leaves the list, so step back
    // a page when it was the last one there.
    if (status === "REFUND_PENDING" && page > 1 && items.length <= 1) setPage(page - 1);
    else refetch();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin workspace"
        title="Payments"
        description="Every payment taken through SeatNest. When you've sent a refund by hand, mark it done here so support and students can see it's settled."
        actions={
          <Button variant="outline" size="md" onClick={refetch} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
            Refresh
          </Button>
        }
      />

      {readOnly ? (
        <Alert tone="info" className="mt-5" title="Demo admin is read-only">
          You can review payment and refund statuses, but marking refunds as done is disabled for this demo
          account.
        </Alert>
      ) : null}

      <div className="mt-6 rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5">
        <div
          role="group"
          aria-label="Filter payments by status"
          className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {FILTERS.map((option) => {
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

      <section aria-label="Payments" className="mt-5">
        {loading && !data ? (
          <RowsSkeleton rows={5} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load payments"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          page > 1 ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" aria-hidden />}
              title="No payments on this page"
              description="The last payment on this page may have moved to another status. Head back to the first page to see the rest."
              action={
                <Button variant="primary" onClick={() => setPage(1)}>
                  Back to first page
                </Button>
              }
            />
          ) : status ? (
            <EmptyState
              icon={<Search className="h-5 w-5" aria-hidden />}
              title={`No “${filterLabel}” payments`}
              description="Nothing matches this filter right now. Try another status or look at all payments."
              action={
                <Button variant="primary" onClick={() => changeFilter("")}>
                  Show all payments
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" aria-hidden />}
              title="No payments yet"
              description="Once students start paying for seats, every transaction will show up here with its status and refund state."
              action={
                <Button variant="outline" onClick={refetch}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Refresh
                </Button>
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

            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-3xl border border-line bg-card shadow-card md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="bg-paper text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Transaction
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Student
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Hostel / room
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {items.map((payment, index) => (
                      <tr key={payment.id || `${payment.transactionId}-${index}`} className="align-middle">
                        <td className="px-4 py-3.5">
                          <p
                            className="max-w-[160px] truncate font-mono text-[12.5px] font-medium text-ink"
                            title={payment.transactionId}
                          >
                            {payment.transactionId}
                          </p>
                          <p className="mt-0.5 whitespace-nowrap text-xs text-ink-muted">
                            {formatDateTime(payment.paidAt ?? payment.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="break-words font-medium text-ink">{payment.studentName}</p>
                          <p className="break-all text-[13px] text-ink-muted">
                            {payment.studentEmail || "No email on file"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="break-words text-ink-soft">{payment.hostelName || "—"}</p>
                          <p className="break-words text-[13px] text-ink-muted">{payment.roomName || "—"}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-sm font-semibold tabular text-ink">
                          {formatBDT(payment.amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PaymentStatusBadge status={payment.status} />
                            <RefundStatusBadge payment={payment} />
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {canMarkRefundDone(payment) ? (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={readOnly || !payment.id}
                              title={readOnly ? "Demo admin is read-only." : undefined}
                              onClick={() => openDialog(payment)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                              Mark refund done
                            </Button>
                          ) : (
                            <span className="text-xs text-ink-muted">
                              {isRefundDone(payment) ? "Refund settled" : "—"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {items.map((payment, index) => (
                <article
                  key={payment.id || `${payment.transactionId}-${index}`}
                  className="rounded-3xl border border-line bg-card p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-ink">{payment.studentName}</p>
                      <p className="break-all text-[13px] text-ink-muted">
                        {payment.studentEmail || "No email on file"}
                      </p>
                    </div>
                    <p className="shrink-0 font-mono text-base font-semibold tabular text-ink">
                      {formatBDT(payment.amount)}
                    </p>
                  </div>

                  <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line/70 pt-3.5">
                    <DetailItem label="Transaction">
                      <span className="break-all font-mono text-[12.5px]">{payment.transactionId}</span>
                    </DetailItem>
                    <DetailItem label="Date">{formatDateTime(payment.paidAt ?? payment.createdAt)}</DetailItem>
                    <DetailItem label="Hostel / room">
                      {payment.hostelName || "—"}
                      {payment.roomName ? ` · ${payment.roomName}` : ""}
                    </DetailItem>
                    <DetailItem label="Method">
                      {payment.method && payment.method !== "—" ? payment.method : "—"}
                    </DetailItem>
                  </dl>

                  <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                    <PaymentStatusBadge status={payment.status} />
                    <RefundStatusBadge payment={payment} />
                  </div>

                  {canMarkRefundDone(payment) ? (
                    <div className="mt-4">
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full"
                        disabled={readOnly || !payment.id}
                        title={readOnly ? "Demo admin is read-only." : undefined}
                        onClick={() => openDialog(payment)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                        Mark refund done
                      </Button>
                    </div>
                  ) : null}
                </article>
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

      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
        title="Mark this refund as done?"
        description="Only confirm after you've sent the money back to the student by hand (bKash, Nagad, bank transfer or cash). This records the refund as settled and can't be undone here."
        confirmLabel="Mark refund done"
        tone="primary"
        loading={saving}
        onConfirm={handleMarkDone}
      >
        <div className="space-y-4">
          {target ? <PaymentSummary payment={target} /> : null}
          {dialogError ? (
            <Alert tone="danger" title="We couldn't mark this refund as done">
              {dialogError}
            </Alert>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}

function PaymentSummary({ payment }: { payment: Payment }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-line bg-paper px-4 py-3">
      <DetailItem label="Student">{payment.studentName}</DetailItem>
      <DetailItem label="Amount">
        <span className="font-mono tabular">{formatBDT(payment.amount)}</span>
      </DetailItem>
      <DetailItem label="Transaction">
        <span className="break-all font-mono text-[12.5px]">{payment.transactionId}</span>
      </DetailItem>
      <DetailItem label="Hostel / room">
        {payment.hostelName || "—"}
        {payment.roomName ? ` · ${payment.roomName}` : ""}
      </DetailItem>
    </dl>
  );
}
