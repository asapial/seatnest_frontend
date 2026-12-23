"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FileClock,
  History,
  Phone,
  RefreshCw,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { applyFormError } from "@/components/auth/form-errors";
import { DetailItem, PageHeader } from "@/components/dashboard/page-parts";
import { useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { TextareaField } from "@/components/ui/field";
import { Avatar } from "@/components/ui/media";
import { EmptyState, ErrorState, InlineSpinner, RowsSkeleton } from "@/components/ui/states";
import { getErrorMessage } from "@/lib/api/core";
import { listManagerBookings, updateApplicationStatus } from "@/lib/api/bookings";
import { useApiData } from "@/lib/hooks";
import type { Booking } from "@/lib/types";
import { cn, formatBDT, formatDate, formatMonths, formatNumber } from "@/lib/utils";
import {
  MAX_APPLICATION_NOTE,
  approveNoteSchema,
  rejectNoteSchema,
  validate,
} from "@/lib/validation";
import { BookingStatusBadge } from "@/components/dashboard/booking-bits";

const PAGE_SIZE = 6;

type TabKey = "pending" | "approved" | "history";
type ActionKind = "approve" | "reject" | "complete";
type ActionState = { kind: ActionKind; booking: Booking };

const TABS: Array<{ key: TabKey; label: string; icon: LucideIcon }> = [
  { key: "pending", label: "Pending", icon: FileClock },
  { key: "approved", label: "Approved", icon: CheckCircle2 },
  { key: "history", label: "History", icon: History },
];

/* ── Page ────────────────────────────────────────────────────────────────── */

export function ManagerApplications() {
  const toast = useToast();
  const { data, error, loading, refetch } = useApiData("manager:applications", () =>
    listManagerBookings({ page: 1, limit: 100 }),
  );
  const [tab, setTab] = useState<TabKey>("pending");
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<ActionState | null>(null);

  const items = data?.items ?? [];
  const pendingItems = items.filter((booking) => booking.status === "AWAITING_APPROVAL");
  const approvedItems = items.filter((booking) => booking.status === "APPROVED");
  const historyItems = items.filter(
    (booking) => booking.status !== "AWAITING_APPROVAL" && booking.status !== "APPROVED",
  );
  const byTab: Record<TabKey, Booking[]> = {
    pending: pendingItems,
    approved: approvedItems,
    history: historyItems,
  };
  const counts: Record<TabKey, number> = {
    pending: pendingItems.length,
    approved: approvedItems.length,
    history: historyItems.length,
  };

  const activeItems = byTab[tab];
  const total = activeItems.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const rangeStart = total > 0 ? (safePage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + PAGE_SIZE - 1);
  const pageItems = activeItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const activeTabLabel = TABS.find((entry) => entry.key === tab)?.label ?? "";

  function selectTab(next: TabKey) {
    if (next === tab) return;
    setTab(next);
    setPage(1);
  }

  function openAction(kind: ActionKind, booking: Booking) {
    if (!booking.id) {
      toast.error("This application has no ID, so it can't be updated. Refresh and try again.");
      return;
    }
    setAction({ kind, booking });
  }

  function handleDone() {
    setAction(null);
    if (page > 1 && pageItems.length <= 1) setPage(page - 1);
    refetch();
  }

  function handleClose() {
    setAction(null);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Manager workspace"
        title="Applications"
        description="Students who've paid and are waiting for your decision. Approve or decline with a note, then mark stays completed when they check out."
        actions={
          <Button variant="outline" size="md" onClick={refetch} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
            Refresh
          </Button>
        }
      />

      <div className="mt-6 rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5">
        <div
          role="group"
          aria-label="Application groups"
          className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {TABS.map((entry) => {
            const active = tab === entry.key;
            const Icon = entry.icon;
            return (
              <button
                key={entry.key}
                type="button"
                aria-pressed={active}
                onClick={() => selectTab(entry.key)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors",
                  active
                    ? "border-pine bg-pine text-paper shadow-sm"
                    : "border-line-strong bg-card text-ink-soft hover:border-pine hover:text-pine",
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {entry.label}
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular",
                    active ? "bg-paper/20 text-paper" : "bg-paper-deep text-ink-muted",
                  )}
                >
                  {formatNumber(counts[entry.key])}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Pending are paid applications waiting on your decision. Approved stay here until you mark them
          completed. Declined, completed and other closed applications are kept in History.
        </p>
      </div>

      <section aria-label="Student applications" className="mt-5">
        {loading && !data ? (
          <RowsSkeleton rows={4} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load applications"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : total === 0 ? (
          <EmptyState
            icon={
              tab === "pending" ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden />
              ) : tab === "approved" ? (
                <FileClock className="h-5 w-5" aria-hidden />
              ) : (
                <History className="h-5 w-5" aria-hidden />
              )
            }
            title={
              tab === "pending"
                ? "Nothing waiting for approval"
                : tab === "approved"
                  ? "No approved applications yet"
                  : "No past applications yet"
            }
            description={
              tab === "pending"
                ? counts.approved > 0
                  ? "You're all caught up. Approved applications are waiting in the Approved tab to be marked completed once students check out."
                  : "When a student pays for one of your seats, their application lands here for you to approve or decline."
                : tab === "approved"
                  ? "Applications you approve show up here so you can mark the stay completed once the student checks out."
                  : "Declined, completed, cancelled and expired applications are kept here for your records."
            }
            action={
              tab === "pending" ? (
                counts.approved > 0 ? (
                  <Button variant="primary" onClick={() => selectTab("approved")}>
                    View approved ({counts.approved})
                  </Button>
                ) : (
                  <Link
                    href="/dashboard/manager/hostels"
                    className={buttonClasses({ variant: "primary", size: "md" })}
                  >
                    Manage hostels
                  </Link>
                )
              ) : tab === "approved" ? (
                counts.pending > 0 ? (
                  <Button variant="primary" onClick={() => selectTab("pending")}>
                    Review pending ({counts.pending})
                  </Button>
                ) : (
                  <Button variant="outline" onClick={refetch}>
                    <RefreshCw className="h-4 w-4" aria-hidden />
                    Refresh
                  </Button>
                )
              ) : counts.pending > 0 ? (
                <Button variant="primary" onClick={() => selectTab("pending")}>
                  Review pending ({counts.pending})
                </Button>
              ) : (
                <Button variant="outline" onClick={refetch}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Refresh
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink-soft">
                Showing <span className="font-semibold text-ink">{formatNumber(rangeStart)}</span>–
                <span className="font-semibold text-ink">{formatNumber(rangeEnd)}</span> of{" "}
                <span className="font-semibold text-ink">{formatNumber(total)}</span>{" "}
                {activeTabLabel.toLowerCase()} {total === 1 ? "application" : "applications"}
              </p>
              {loading ? (
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <InlineSpinner />
                  Refreshing…
                </span>
              ) : null}
            </div>

            <div className="space-y-4">
              {pageItems.map((booking, index) => (
                <ApplicationCard
                  key={booking.id || `${booking.studentName}-${booking.roomName}-${index}`}
                  booking={booking}
                  onAction={(kind) => openAction(kind, booking)}
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-[13px] text-ink-muted">
                  Page <span className="font-semibold text-ink">{safePage}</span> of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(Math.max(1, safePage - 1))}
                    disabled={loading || safePage <= 1}
                    aria-label="Previous page"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                    disabled={loading || safePage >= totalPages}
                    aria-label="Next page"
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      {action?.kind === "approve" ? (
        <DecisionDialog
          key={`approve-${action.booking.id}`}
          kind="approve"
          booking={action.booking}
          onClose={handleClose}
          onDone={handleDone}
        />
      ) : null}
      {action?.kind === "reject" ? (
        <DecisionDialog
          key={`reject-${action.booking.id}`}
          kind="reject"
          booking={action.booking}
          onClose={handleClose}
          onDone={handleDone}
        />
      ) : null}
      {action?.kind === "complete" ? (
        <CompleteDialog
          key={`complete-${action.booking.id}`}
          booking={action.booking}
          onClose={handleClose}
          onDone={handleDone}
        />
      ) : null}
    </div>
  );
}

/* ── Application card ────────────────────────────────────────────────────── */

function ApplicationCard({
  booking,
  onAction,
}: {
  booking: Booking;
  onAction: (kind: ActionKind) => void;
}) {
  const canDecide = booking.status === "AWAITING_APPROVAL";
  const canComplete = booking.status === "APPROVED";
  const note = booking.note?.trim();
  const hasId = Boolean(booking.id);

  return (
    <article className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar name={booking.studentName} size="md" />
          <div className="min-w-0">
            <h3 className="break-words font-display text-lg font-semibold tracking-tight text-ink">
              {booking.studentName}
            </h3>
            <p className="mt-0.5 break-all text-[13px] text-ink-muted">
              {booking.studentEmail || "No email on file"}
            </p>
            {booking.studentPhone ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-muted">
                <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="font-mono">{booking.studentPhone}</span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="sm:shrink-0 sm:text-right">
          <BookingStatusBadge booking={booking} />
          <p className="mt-1.5 font-mono text-lg font-semibold tabular text-ink">
            {formatBDT(booking.totalAmount)}
          </p>
          <p className="text-xs text-ink-muted">
            {formatBDT(booking.monthlyRent)}/month × {formatMonths(booking.months)}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 border-t border-line/70 pt-4 sm:grid-cols-4">
        <DetailItem label="Hostel">
          <span className="break-words">{booking.hostelName}</span>
          {booking.area ? (
            <span className="mt-0.5 block text-xs font-normal text-ink-muted">{booking.area}</span>
          ) : null}
        </DetailItem>
        <DetailItem label="Room & seat">
          <span className="break-words">{booking.roomName}</span> ·{" "}
          <span className="font-mono">Seat {booking.seatLabel}</span>
        </DetailItem>
        <DetailItem label="Move-in">{formatDate(booking.startDate)}</DetailItem>
        <DetailItem label="Duration">{formatMonths(booking.months)}</DetailItem>
      </dl>

      <p className="mt-3 text-xs text-ink-muted">
        Applied {formatDate(booking.createdAt)}
        {booking.paidAt ? ` · Paid ${formatDate(booking.paidAt)}` : ""}
      </p>

      {note ? (
        <div
          className={cn(
            "mt-4 rounded-2xl border px-3.5 py-2.5 text-[13px] leading-relaxed",
            booking.status === "REJECTED"
              ? "border-brick/25 bg-danger-soft/50 text-ink-soft"
              : "border-line bg-paper text-ink-soft",
          )}
        >
          <span className="font-semibold text-ink">
            {canDecide ? "Note on this application: " : "Your note to the student: "}
          </span>
          <span className="whitespace-pre-line break-words">{note}</span>
        </div>
      ) : null}

      {canDecide || canComplete ? (
        <div className="mt-5 flex flex-col gap-2 border-t border-line/70 pt-4 sm:flex-row sm:flex-wrap sm:items-center">
          {canDecide ? (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => onAction("approve")}
                disabled={!hasId}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Approve application
              </Button>
              <Button
                variant="dangerOutline"
                size="sm"
                onClick={() => onAction("reject")}
                disabled={!hasId}
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden />
                Decline with a note
              </Button>
              <span className="text-xs leading-relaxed text-ink-muted sm:ml-auto">
                The student is waiting on your decision.
              </span>
            </>
          ) : null}
          {canComplete ? (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => onAction("complete")}
                disabled={!hasId}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Mark stay completed
              </Button>
              <span className="text-xs leading-relaxed text-ink-muted sm:ml-auto">
                Only mark completed once the student has checked out.
              </span>
            </>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/* ── Shared summary inside dialogs ───────────────────────────────────────── */

function ApplicationSummary({ booking }: { booking: Booking }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-line bg-paper px-4 py-3">
      <DetailItem label="Student">{booking.studentName}</DetailItem>
      <DetailItem label="Room & seat">
        {booking.roomName} · <span className="font-mono">Seat {booking.seatLabel}</span>
      </DetailItem>
      <DetailItem label="Total paid">
        <span className="font-mono tabular">{formatBDT(booking.totalAmount)}</span>
      </DetailItem>
      <DetailItem label="Move-in">{formatDate(booking.startDate)}</DetailItem>
    </dl>
  );
}

/* ── Approve / decline dialog ────────────────────────────────────────────── */

function DecisionDialog({
  kind,
  booking,
  onClose,
  onDone,
}: {
  kind: "approve" | "reject";
  booking: Booking;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const formId = useId();
  const approving = kind === "approve";
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleNoteChange(value: string) {
    setNote(value);
    if (errors.note) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next.note;
        return next;
      });
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);

    const result = approving
      ? validate(approveNoteSchema, { note })
      : validate(rejectNoteSchema, { note });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});

    const trimmed = result.data.note.trim();
    setSaving(true);
    try {
      await updateApplicationStatus(booking.id, approving ? "APPROVED" : "REJECTED", trimmed || undefined);
    } catch (error) {
      applyFormError(error, {
        knownFields: ["note"],
        aliases: {
          managerNote: "note",
          adminNote: "note",
          reason: "note",
          rejectionReason: "note",
        },
        setErrors,
        setFormError,
      });
      setSaving(false);
      return;
    }

    toast.success(
      approving
        ? `${booking.studentName}'s application was approved.`
        : `${booking.studentName}'s application was declined.`,
    );
    onDone();
  }

  return (
    <Dialog
      open
      onClose={() => {
        if (!saving) onClose();
      }}
      busy={saving}
      title={approving ? `Approve ${booking.studentName}?` : `Decline ${booking.studentName}?`}
      description={
        approving
          ? "They've already paid for this seat. Approving confirms their booking and lets them know the good news."
          : "They'll see your note so they understand why. The seat can then be offered to other students."
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {approving ? "Keep it pending" : "Cancel"}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={approving ? "primary" : "danger"}
            loading={saving}
            disabled={saving}
          >
            {saving ? (approving ? "Approving…" : "Declining…") : approving ? "Approve application" : "Decline application"}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
        {formError ? (
          <Alert tone="danger" title="We couldn't update this application">
            {formError}
          </Alert>
        ) : null}
        <ApplicationSummary booking={booking} />
        <TextareaField
          label={approving ? "Note for the student (optional)" : "Reason for declining"}
          value={note}
          onChange={(event) => handleNoteChange(event.target.value)}
          error={errors.note}
          rows={3}
          maxLength={MAX_APPLICATION_NOTE}
          placeholder={
            approving
              ? "e.g. Bring your student ID at check-in."
              : "e.g. This seat is reserved for female students."
          }
          hint={
            approving
              ? "Shown to the student on their approved booking."
              : "Required. Shown to the student on their declined application."
          }
          disabled={saving}
        />
      </form>
    </Dialog>
  );
}

/* ── Mark-completed dialog ───────────────────────────────────────────────── */

function CompleteDialog({
  booking,
  onClose,
  onDone,
}: {
  booking: Booking;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateApplicationStatus(booking.id, "COMPLETED");
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
      return;
    }
    toast.success(`${booking.studentName}'s stay was marked completed.`);
    onDone();
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
      title={`Mark ${booking.studentName}'s stay as completed?`}
      description="Use this once the student has checked out. It closes the booking and moves it to History — this can't be undone."
      confirmLabel="Mark completed"
      tone="primary"
      loading={saving}
      onConfirm={handleConfirm}
    >
      <div className="space-y-4">
        <ApplicationSummary booking={booking} />
        {error ? (
          <Alert tone="danger" title="We couldn't complete this booking">
            {error}
          </Alert>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}
