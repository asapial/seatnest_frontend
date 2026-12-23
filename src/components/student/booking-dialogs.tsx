"use client";

import { useState, type FormEvent } from "react";
import { CalendarDays, Clock3, TriangleAlert } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { SelectField, TextField } from "@/components/ui/field";
import { useToast } from "@/components/providers";
import { cancelBooking, deleteBooking, updateBooking } from "@/lib/api/bookings";
import { getErrorMessage } from "@/lib/api/core";
import type { Booking } from "@/lib/types";
import { formatBDT, formatDateShort, formatMonths, toDateInput, todayISO } from "@/lib/utils";
import { bookingEditSchema, validate } from "@/lib/validation";
import { applyFormError } from "@/components/auth/form-errors";

/* ── Edit booking (start date + stay length while on hold) ──────────────── */

export function EditBookingDialog({
  booking,
  open,
  onOpenChange,
  onDone,
}: {
  booking: Booking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [wasOpen, setWasOpen] = useState(false);
  const [values, setValues] = useState({ startDate: "", months: "1" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset the form each time the dialog opens (also after switching bookings).
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValues({
        startDate: toDateInput(booking.startDate) || todayISO(),
        months: String(booking.months || 1),
      });
      setErrors({});
      setFormError(null);
    }
  }

  const parsedMonths = Number(values.months);
  const previewTotal = booking.monthlyRent * (Number.isFinite(parsedMonths) ? parsedMonths : booking.months);

  function updateField(field: "startDate" | "months", value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setFormError(null);
    const result = validate(bookingEditSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const months = Number(result.data.months);
      await updateBooking(booking.id, { startDate: result.data.startDate, months });
      toast.success("Booking updated. Your new total is ready.");
      setSaving(false);
      onOpenChange(false);
      onDone();
    } catch (error) {
      setSaving(false);
      applyFormError(error, {
        knownFields: ["startDate", "months"],
        aliases: { checkInDate: "startDate", date: "startDate", duration: "months", durationMonths: "months" },
        setErrors,
        setFormError,
      });
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!saving) onOpenChange(false);
      }}
      title="Edit this booking"
      description={`You can change the move-in date and stay length for ${booking.roomName} while your seat is on hold.`}
      busy={saving}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Keep as is
          </Button>
          <Button type="submit" form="edit-booking-form" variant="primary" loading={saving} disabled={saving}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="edit-booking-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-card px-3.5 py-3 text-[13px] leading-relaxed text-ink-soft">
          <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-pine" aria-hidden />
          <p>
            Changes only apply while the hold is active. Your total is recalculated at{" "}
            {formatBDT(booking.monthlyRent)} per month.
          </p>
        </div>

        {formError ? (
          <Alert tone="danger" title="Couldn't update this booking">
            {formError}
          </Alert>
        ) : null}

        <TextField
          label={
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-pine" aria-hidden />
              Move-in date
            </span>
          }
          type="date"
          name="startDate"
          value={values.startDate}
          min={todayISO()}
          disabled={saving}
          error={errors.startDate}
          onChange={(event) => updateField("startDate", event.target.value)}
        />

        <SelectField
          label="How long will you stay?"
          name="months"
          value={values.months}
          disabled={saving}
          error={errors.months}
          hint="You can stay between 1 and 12 months."
          onChange={(event) => updateField("months", event.target.value)}
        >
          {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
            <option key={count} value={String(count)}>
              {formatMonths(count)}
            </option>
          ))}
        </SelectField>

        <dl className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-3.5 py-3 text-sm">
          <dt>
            <span className="font-medium text-ink">New total</span>
            <span className="mt-0.5 block text-xs text-ink-muted">
              {formatBDT(booking.monthlyRent)} × {formatMonths(Number.isFinite(parsedMonths) ? parsedMonths : 1)}
            </span>
          </dt>
          <dd className="font-mono text-base font-semibold tabular text-ink">{formatBDT(previewTotal)}</dd>
        </dl>
      </form>
    </Dialog>
  );
}

/* ── Cancel booking (releases the seat) ─────────────────────────────────── */

export function CancelBookingDialog({
  booking,
  open,
  onOpenChange,
  onDone,
}: {
  booking: Booking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await cancelBooking(booking.id);
      toast.success("Booking cancelled. The seat is free for other students.");
      setBusy(false);
      onOpenChange(false);
      onDone();
    } catch (error) {
      setBusy(false);
      setActionError(getErrorMessage(error));
    }
  }

  const paid = booking.status === "AWAITING_APPROVAL" || booking.status === "APPROVED";

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setActionError(null);
          onOpenChange(next);
        }
      }}
      title="Cancel this booking?"
      description={`${booking.roomName} at ${booking.hostelName} — seat ${booking.seatLabel}, ${formatMonths(booking.months)} from ${formatDateShort(booking.startDate)}.`}
      confirmLabel="Cancel booking"
      cancelLabel="Keep booking"
      tone="danger"
      loading={busy}
      onConfirm={handleConfirm}
    >
      <div className="space-y-3">
        <p className="text-sm leading-relaxed text-ink-soft">
          {paid
            ? "Your seat is released for other students. If you have already paid, contact the hostel manager about a refund — cancelling here does not refund automatically."
            : "Your hold is released right away and the seat becomes available to other students again. You can book another seat whenever you're ready."}
        </p>
        {actionError ? (
          <Alert tone="danger" title="Couldn't cancel booking">
            {actionError}
          </Alert>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}

/* ── Delete booking (remove from history) ───────────────────────────────── */

export function DeleteBookingDialog({
  booking,
  open,
  onOpenChange,
  onDone,
}: {
  booking: Booking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await deleteBooking(booking.id);
      toast.success("Booking removed from your history.");
      setBusy(false);
      onOpenChange(false);
      onDone();
    } catch (error) {
      setBusy(false);
      setActionError(getErrorMessage(error));
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!busy) {
          setActionError(null);
          onOpenChange(next);
        }
      }}
      title="Delete this booking record?"
      description={`${booking.roomName} at ${booking.hostelName} — ${formatDateShort(booking.startDate)} for ${formatMonths(booking.months)}.`}
      confirmLabel="Delete booking"
      cancelLabel="Keep it"
      tone="danger"
      loading={busy}
      onConfirm={handleConfirm}
    >
      <div className="space-y-3">
        <div className="flex items-start gap-2.5 rounded-2xl border border-brick/20 bg-danger-soft/50 px-3.5 py-3 text-[13px] leading-relaxed text-ink-soft">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
          <p>
            This permanently removes the booking from your history. It can&apos;t be undone, so only delete records
            you no longer need.
          </p>
        </div>
        {actionError ? (
          <Alert tone="danger" title="Couldn't delete booking">
            {actionError}
          </Alert>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}
