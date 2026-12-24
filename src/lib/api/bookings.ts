import { asRecord, first, isRecord, nullableStr, num, str } from "@/lib/normalize";
import type { Booking, BookingPermissions, BookingStatus, ListResult } from "@/lib/types";
import { apiList, apiRequest, extractEntityId, pickEntity, withQuery } from "./core";

const HOLD_STATUSES = new Set([
  "PENDING",
  "HOLD",
  "ON_HOLD",
  "AWAITING_PAYMENT",
  "PAYMENT_PENDING",
  "UNPAID",
  "RESERVED",
  "TEMP_BOOKED",
  "TEMPORARY",
]);

const AWAITING_APPROVAL_STATUSES = new Set([
  "PAID",
  "PENDING_APPROVAL",
  "AWAITING_APPROVAL",
  "AWAITING_APPROVAL_PAYMENT",
  "UNDER_REVIEW",
  "PAYMENT_CONFIRMED",
  "WAITING_APPROVAL",
  "PAYMENT_VERIFIED",
]);

const APPROVED_STATUSES = new Set(["APPROVED", "CONFIRMED", "ACTIVE", "BOOKED", "CHECKED_IN", "ALLOCATED"]);
const SETTLED_PAYMENT_STATUSES = new Set(["PAID", "SUCCESS", "SUCCEEDED", "COMPLETED", "VERIFIED", "CONFIRMED", "CAPTURED"]);

export function normalizeStatusToken(value: unknown): string {
  return (str(value) ?? "").toUpperCase().replace(/[\s-]+/g, "_");
}

/** Collapses API status naming into the handful of states the UI reasons about. */
export function canonicalBookingStatus(rawStatus: unknown, paymentStatus?: unknown): BookingStatus {
  const status = normalizeStatusToken(rawStatus);
  const payment = normalizeStatusToken(paymentStatus);

  if (HOLD_STATUSES.has(status)) {
    // Some backends keep a PENDING booking status after money is captured.
    if ((status === "PENDING" || status === "UNPAID") && SETTLED_PAYMENT_STATUSES.has(payment)) {
      return "AWAITING_APPROVAL";
    }
    return "HOLD";
  }
  if (AWAITING_APPROVAL_STATUSES.has(status)) return "AWAITING_APPROVAL";
  if (APPROVED_STATUSES.has(status)) return "APPROVED";
  if (["REJECTED", "DECLINED", "DENIED"].includes(status)) return "REJECTED";
  if (["CANCELLED", "CANCELED", "VOID", "VOIDED"].includes(status)) return "CANCELLED";
  if (["COMPLETED", "FINISHED", "CHECKED_OUT", "ARCHIVED", "ENDED"].includes(status)) return "COMPLETED";
  if (["EXPIRED", "TIMED_OUT", "LAPSED", "FORFEITED"].includes(status)) return "EXPIRED";
  return "UNKNOWN";
}

export function normalizeBooking(raw: unknown): Booking {
  const root = asRecord(raw);
  const room = isRecord(root.room) ? root.room : {};
  const hostel = isRecord(root.hostel)
    ? root.hostel
    : isRecord(room.hostel)
      ? room.hostel
      : isRecord(root.hostelData)
        ? root.hostelData
        : {};
  const seat = isRecord(root.seat) ? root.seat : {};
  const student = isRecord(root.student)
    ? root.student
    : isRecord(root.user)
      ? root.user
      : isRecord(root.studentProfile)
        ? root.studentProfile
        : {};
  const payment = isRecord(root.payment) ? root.payment : {};

  const rawStatus = normalizeStatusToken(first(root.status, root.bookingStatus, root.state));
  const paymentStatus = normalizeStatusToken(first(root.paymentStatus, payment.status, root.paymentState));
  const status = canonicalBookingStatus(rawStatus, paymentStatus);

  const months =
    num(root.months, root.duration, root.durationMonths, root.numberOfMonths, root.planMonths, root.totalMonths) ?? 1;
  const monthlyRent =
    num(
      root.monthlyRent,
      root.rent,
      root.rentAmount,
      root.monthlyPrice,
      root.pricePerMonth,
      room.rent,
      room.monthlyRent,
    ) ?? 0;
  const totalAmount =
    num(root.totalAmount, root.total, root.totalRent, root.amount, root.payableAmount, root.grandTotal) ??
    monthlyRent * months;

  const holdFromRoot = first(
    root.holdExpiresAt,
    root.holdUntil,
    root.holdExpiry,
    root.paymentDeadline,
    root.paymentExpiresAt,
    root.paymentDueAt,
  );
  const holdExpiresAt = nullableStr(holdFromRoot, status === "HOLD" ? first(root.expiresAt, root.expiresOn) : undefined);

  const seatLabel =
    str(
      root.seatLabel,
      root.seatNumber,
      seat.label,
      seat.seatNumber,
      seat.number,
      seat.name,
      typeof root.seat === "string" ? root.seat : undefined,
      typeof root.seatId === "string" ? root.seatId : undefined,
    ) ?? "Seat";

  return {
    id: str(root.id, root._id, root.bookingId) ?? "",
    status,
    rawStatus: rawStatus || status,
    paymentStatus,
    holdExpiresAt,
    startDate: nullableStr(root.startDate, root.checkInDate, root.moveInDate, root.startOn, root.fromDate),
    months,
    monthlyRent,
    totalAmount,
    seatLabel,
    seatId: str(root.seatId, seat.id, seat._id) ?? "",
    roomId: str(root.roomId, room.id, room._id) ?? "",
    roomName: str(root.roomName, room.name, room.roomName, room.roomNumber) ?? "Room",
    hostelId: str(root.hostelId, hostel.id, hostel._id, room.hostelId) ?? "",
    hostelName: str(root.hostelName, hostel.name, room.hostelName) ?? "Hostel",
    area: str(root.area, hostel.area, room.area) ?? "",
    studentId: str(root.studentId, root.userId, student.id, student.userId) ?? "",
    studentName: str(root.studentName, student.name, student.fullName, student.studentName) ?? "Student",
    studentEmail: str(root.studentEmail, student.email) ?? "",
    studentPhone: str(root.studentPhone, student.phone, student.phoneNumber) ?? "",
    note: nullableStr(
      root.note,
      root.rejectionReason,
      root.adminNote,
      root.managerNote,
      root.remarks,
      root.reason,
      root.reviewNote,
    ),
    createdAt: nullableStr(root.createdAt, root.bookedAt, root.appliedAt),
    paidAt: nullableStr(root.paidAt, root.paymentDate, payment.paidAt, payment.completedAt),
    raw,
  };
}

export function getBookingPermissions(booking: Booking, now: number = Date.now()): BookingPermissions {
  const holdTime = booking.holdExpiresAt ? new Date(booking.holdExpiresAt).getTime() : Number.NaN;
  const holdExpired =
    booking.status === "HOLD" && Number.isFinite(holdTime) && holdTime <= now;
  const paymentSettled = SETTLED_PAYMENT_STATUSES.has(booking.paymentStatus);

  const isHolding = booking.status === "HOLD";
  const isAwaitingApproval = booking.status === "AWAITING_APPROVAL";
  const isApproved = booking.status === "APPROVED";
  const isTerminal = ["REJECTED", "CANCELLED", "COMPLETED", "EXPIRED"].includes(booking.status) || booking.status === "UNKNOWN";

  return {
    holdExpired,
    isHolding,
    isAwaitingApproval,
    isApproved,
    isTerminal,
    canPay: isHolding && !holdExpired && !paymentSettled,
    canEdit: isHolding && !holdExpired,
    canCancel: (isHolding && !holdExpired) || isAwaitingApproval || isApproved,
    canDelete: ["REJECTED", "CANCELLED", "COMPLETED", "EXPIRED"].includes(booking.status),
  };
}

export interface BookingsQuery {
  status?: string;
  page?: number;
  limit?: number;
}

export async function listBookings(query: BookingsQuery = {}): Promise<ListResult<Booking>> {
  const path = withQuery("/api/bookings", {
    status: query.status,
    page: query.page,
    limit: query.limit ?? 10,
  });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["bookings"] });
  return { items: response.data.map(normalizeBooking), meta: response.meta };
}

/** Manager-side applications queue (uses the manager-scoped route). */
export async function listManagerBookings(query: { page?: number; limit?: number } = {}): Promise<ListResult<Booking>> {
  const path = withQuery("/api/manager/bookings", {
    page: query.page ?? 1,
    limit: query.limit ?? 100,
  });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["bookings", "applications"] });
  return { items: response.data.map(normalizeBooking), meta: response.meta };
}

export type ApplicationDecision = "APPROVED" | "REJECTED" | "COMPLETED";

export async function updateApplicationStatus(
  bookingId: string,
  decision: ApplicationDecision,
  note?: string,
): Promise<void> {
  const trimmedNote = note?.trim();
  await apiRequest<unknown>(`/api/manager/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: "PATCH",
    body: trimmedNote ? { status: decision, note: trimmedNote } : { status: decision },
    auth: "required",
  });
}

export async function getBooking(id: string): Promise<Booking> {
  const response = await apiRequest<unknown>(`/api/bookings/${encodeURIComponent(id)}`, { auth: "required" });
  return normalizeBooking(pickEntity(response.data, ["booking"]));
}

export interface CreateBookingPayload {
  roomId: string;
  seatId: string;
  startDate: string;
  months: number;
}

export async function createBooking(payload: CreateBookingPayload): Promise<{ id: string | null; booking: Booking | null }> {
  const response = await apiRequest<unknown>("/api/bookings", {
    method: "POST",
    body: payload,
    auth: "required",
  });
  const entity = pickEntity(response.data, ["booking"]);
  let booking: Booking | null = null;
  if (isRecord(entity) && (entity.id || entity._id || entity.bookingId || entity.roomName || entity.seatLabel)) {
    const normalized = normalizeBooking(entity);
    booking = normalized.id ? normalized : null;
  }
  const id = booking?.id ?? extractEntityId(response.data, ["booking"]) ?? extractEntityId(entity);
  return { id, booking };
}

export interface UpdateBookingPayload {
  startDate?: string;
  months?: number;
}

export async function updateBooking(id: string, payload: UpdateBookingPayload): Promise<void> {
  await apiRequest<unknown>(`/api/bookings/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload,
    auth: "required",
  });
}

export async function cancelBooking(id: string): Promise<void> {
  await apiRequest<unknown>(`/api/bookings/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: {},
    auth: "required",
  });
}

export async function deleteBooking(id: string): Promise<void> {
  await apiRequest<unknown>(`/api/bookings/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: "required",
  });
}

function findRedirectUrl(data: unknown): string | null {
  if (typeof data === "string" && /^https?:\/\//i.test(data)) return data;
  const root = asRecord(data);
  const candidates: unknown[] = [
    root.paymentUrl,
    root.url,
    root.gatewayUrl,
    root.redirectUrl,
    root.checkoutUrl,
    root.paymentLink,
    root.redirect,
  ];
  for (const nestedKey of ["payment", "session", "checkout", "gateway"]) {
    const nested = root[nestedKey];
    if (isRecord(nested)) {
      candidates.push(nested.paymentUrl, nested.url, nested.gatewayUrl, nested.redirectUrl, nested.checkoutUrl);
    }
  }
  for (const candidate of candidates) {
    const value = str(candidate);
    if (value && /^(https?:\/\/|\/)/i.test(value)) return value;
  }
  return null;
}

export interface PaymentInitiation {
  mode: "stripe" | "sandbox";
  url: string | null;
  clientSecret: string | null;
  paymentIntentId: string | null;
  publishableKey: string | null;
  raw: unknown;
}

/** Starts checkout; returns a Stripe PaymentIntent clientSecret or a hosted/sandbox URL. */
export async function initiatePayment(bookingId: string): Promise<PaymentInitiation> {
  const response = await apiRequest<unknown>("/api/payments/initiate", {
    method: "POST",
    body: { bookingId },
    auth: "required",
  });
  const root = asRecord(response.data);
  const clientSecret = str(root.clientSecret) ?? null;
  const paymentIntentId = str(root.paymentIntentId) ?? null;
  const publishableKey = str(root.publishableKey) ?? null;
  const mode = root.mode === "stripe" && clientSecret ? "stripe" : "sandbox";
  return {
    mode,
    url: findRedirectUrl(response.data),
    clientSecret,
    paymentIntentId,
    publishableKey,
    raw: response.data,
  };
}

/** Confirms a succeeded Stripe PaymentIntent with the backend (no webhook required). */
export async function confirmPaymentIntent(bookingId: string, paymentIntentId: string): Promise<void> {
  await apiRequest<unknown>("/api/payments/confirm", {
    method: "POST",
    body: { bookingId, paymentIntentId },
    auth: "required",
  });
}
