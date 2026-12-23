import { asRecord, first, isRecord, nullableStr, num, str } from "@/lib/normalize";
import type { Payment } from "@/lib/types";
import { apiList } from "./core";
import { withQuery } from "./core";

function normalizeStatus(value: unknown, fallback = ""): string {
  return (str(value) ?? fallback).toUpperCase().replace(/[\s-]+/g, "_");
}

export function normalizePayment(raw: unknown): Payment {
  const root = asRecord(raw);
  const booking = isRecord(root.booking) ? root.booking : {};
  const room = isRecord(root.room) ? root.room : isRecord(booking.room) ? booking.room : {};
  const hostel = isRecord(root.hostel)
    ? root.hostel
    : isRecord(booking.hostel)
      ? booking.hostel
      : isRecord(room.hostel)
        ? room.hostel
        : {};
  const student = isRecord(root.student)
    ? root.student
    : isRecord(root.user)
      ? root.user
      : isRecord(booking.student)
        ? booking.student
        : isRecord(booking.user)
          ? booking.user
          : {};
  const refund = asRecord(root.refund);

  const transactionId =
    str(
      root.transactionId,
      root.txnId,
      root.transactionRef,
      root.transactionReference,
      root.gatewayPaymentId,
      root.gatewayTransactionId,
      root.reference,
      root.id,
      root._id,
    ) ?? "—";
  const id = str(root.id, root._id, root.paymentId, transactionId) ?? transactionId;

  return {
    id,
    transactionId,
    bookingId: str(root.bookingId, booking.id, booking._id) ?? "",
    studentName: str(root.studentName, student.name, student.fullName) ?? "Student",
    studentEmail: str(root.studentEmail, student.email) ?? "",
    hostelName: str(root.hostelName, hostel.name, booking.hostelName) ?? "",
    roomName: str(root.roomName, room.name, room.roomName, booking.roomName) ?? "",
    amount: num(root.amount, root.totalAmount, root.paidAmount, root.total, booking.totalAmount) ?? 0,
    method: str(root.method, root.paymentMethod, root.gateway, root.provider, root.channel, root.cardType) ?? "—",
    status: normalizeStatus(first(root.status, root.paymentStatus), "PENDING"),
    refundStatus: normalizeStatus(first(root.refundStatus, refund.status, root.refundState)),
    createdAt: nullableStr(root.createdAt, root.initiatedAt),
    paidAt: nullableStr(root.paidAt, root.completedAt, root.updatedAt),
    raw,
  };
}

export function isRefundPending(payment: Payment): boolean {
  const pendingStatuses = ["REFUND_PENDING", "REFUND_REQUESTED", "REFUND_APPROVED", "REFUND_PROCESSING"];
  const pendingRefund = ["PENDING", "REQUESTED", "PROCESSING", "APPROVED", "INITIATED", "MANUAL_PENDING"];
  return pendingStatuses.includes(payment.status) || pendingRefund.includes(payment.refundStatus);
}

export function isRefundDone(payment: Payment): boolean {
  const doneRefund = ["COMPLETED", "DONE", "REFUNDED", "PROCESSED", "SUCCESS"];
  const doneStatus = ["REFUNDED", "REFUND_COMPLETED", "REFUND_DONE"];
  return doneRefund.includes(payment.refundStatus) || doneStatus.includes(payment.status);
}

export interface PaymentsQuery {
  page?: number;
  limit?: number;
  status?: string;
}

export async function listMyPayments(query: PaymentsQuery = {}) {
  const path = withQuery("/api/payments", {
    page: query.page,
    limit: query.limit ?? 10,
    status: query.status,
  });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["payments"] });
  return { payments: response.data.map(normalizePayment), meta: response.meta };
}
