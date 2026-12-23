import { Badge } from "@/components/ui/badge";
import { bookingStatusMeta, paymentStatusMeta, refundStatusMeta } from "@/lib/status";
import type { Booking, Payment } from "@/lib/types";

/** Status pill shared by every booking surface so labels stay consistent. */
export function BookingStatusBadge({
  booking,
  dot = true,
}: {
  booking: Pick<Booking, "status" | "rawStatus">;
  dot?: boolean;
}) {
  const meta = bookingStatusMeta(booking);
  return (
    <Badge tone={meta.tone} dot={dot}>
      {meta.label}
    </Badge>
  );
}

/** Payment status pill; renders nothing for empty values. */
export function PaymentStatusBadge({
  status,
  dot = false,
}: {
  status: string | null | undefined;
  dot?: boolean;
}) {
  const meta = paymentStatusMeta(status);
  if (!meta) return null;
  return (
    <Badge tone={meta.tone} dot={dot}>
      {meta.label}
    </Badge>
  );
}

/** Refund state pill for payment records, when a refund state exists. */
export function RefundStatusBadge({ payment }: { payment: Payment }) {
  const meta = refundStatusMeta(payment);
  if (!meta) return null;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
