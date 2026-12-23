import type { Booking, BookingStatus, Payment, Tone } from "./types";
import { titleCase } from "./utils";

export interface StatusMeta {
  label: string;
  tone: Tone;
}

export const BOOKING_STATUS_META: Record<BookingStatus, StatusMeta> = {
  HOLD: { label: "On hold", tone: "warning" },
  AWAITING_APPROVAL: { label: "Awaiting approval", tone: "info" },
  APPROVED: { label: "Approved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "neutral" },
  COMPLETED: { label: "Completed", tone: "success" },
  EXPIRED: { label: "Hold expired", tone: "neutral" },
  UNKNOWN: { label: "Processing", tone: "neutral" },
};

export function bookingStatusMeta(booking: Pick<Booking, "status" | "rawStatus">): StatusMeta {
  if (booking.status === "UNKNOWN" && booking.rawStatus) {
    return { label: titleCase(booking.rawStatus), tone: "neutral" };
  }
  return BOOKING_STATUS_META[booking.status] ?? BOOKING_STATUS_META.UNKNOWN;
}

const PAYMENT_STATUS_MAP: Record<string, StatusMeta> = {
  PAID: { label: "Paid", tone: "success" },
  SUCCESS: { label: "Paid", tone: "success" },
  SUCCEEDED: { label: "Paid", tone: "success" },
  COMPLETED: { label: "Paid", tone: "success" },
  VERIFIED: { label: "Paid", tone: "success" },
  CONFIRMED: { label: "Paid", tone: "success" },
  CAPTURED: { label: "Paid", tone: "success" },
  PENDING: { label: "Payment pending", tone: "warning" },
  INITIATED: { label: "Payment pending", tone: "warning" },
  UNPAID: { label: "Unpaid", tone: "warning" },
  AWAITING_PAYMENT: { label: "Payment pending", tone: "warning" },
  PROCESSING: { label: "Processing", tone: "info" },
  FAILED: { label: "Payment failed", tone: "danger" },
  FAILURE: { label: "Payment failed", tone: "danger" },
  DECLINED: { label: "Payment declined", tone: "danger" },
  CANCELLED: { label: "Payment cancelled", tone: "neutral" },
  CANCELED: { label: "Payment cancelled", tone: "neutral" },
  EXPIRED: { label: "Payment expired", tone: "neutral" },
  REFUND_PENDING: { label: "Refund pending", tone: "warning" },
  REFUND_REQUESTED: { label: "Refund requested", tone: "warning" },
  REFUND_PROCESSING: { label: "Refund processing", tone: "info" },
  REFUND_APPROVED: { label: "Refund approved", tone: "info" },
  REFUNDED: { label: "Refunded", tone: "info" },
  REFUND_COMPLETED: { label: "Refunded", tone: "info" },
  REFUND_DONE: { label: "Refunded", tone: "info" },
};

export function paymentStatusMeta(status: string | null | undefined): StatusMeta | null {
  const key = (status ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (!key) return null;
  return PAYMENT_STATUS_MAP[key] ?? { label: titleCase(key), tone: "neutral" };
}

export function refundStatusMeta(payment: Payment): StatusMeta | null {
  const refundKey = (payment.refundStatus ?? "").trim().toUpperCase();
  const statusKey = (payment.status ?? "").trim().toUpperCase();
  const candidate = refundKey || (statusKey.includes("REFUND") ? statusKey : "");
  if (!candidate) return null;
  return PAYMENT_STATUS_MAP[candidate] ?? { label: titleCase(candidate), tone: "neutral" };
}

/** Short status explanation used on the booking detail and payment pages. */
export function bookingStatusDescription(booking: Booking): string {
  switch (booking.status) {
    case "HOLD":
      return "Your seat is on hold for a short time. Pay before the hold ends to keep it — after that the seat is released for other students.";
    case "AWAITING_APPROVAL":
      return "We have your payment. The hostel manager will review your application and approve or decline it — you'll see the result here.";
    case "APPROVED":
      return "Your seat is confirmed. The hostel manager has approved your booking — check your email or phone for move-in details.";
    case "REJECTED":
      return booking.note
        ? "The hostel manager declined this application. See their note below, then look for another seat that fits."
        : "The hostel manager declined this application. Look for another seat that fits your budget and area.";
    case "CANCELLED":
      return "You cancelled this booking. If you had already paid, contact the hostel manager about a refund.";
    case "COMPLETED":
      return "This stay has been marked as completed by the hostel manager. Thanks for using SeatNest.";
    case "EXPIRED":
      return "The hold ended before payment was confirmed, so the seat was released. You can book again if a seat is still free.";
    default:
      return "We're reading the latest status of this booking. Refresh in a moment if it doesn't change.";
  }
}

export const BOOKING_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: "HOLD", label: "On hold" },
  { value: "AWAITING_APPROVAL", label: "Awaiting approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];
