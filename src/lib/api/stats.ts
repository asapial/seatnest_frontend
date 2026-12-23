import {
  arrayFromKeys,
  asRecord,
  countOfRecord,
  countValue,
  first,
  isRecord,
  num,
  str,
} from "@/lib/normalize";
import { normalizeRole, roleLabel } from "@/lib/identity";
import type {
  AdminStats,
  Booking,
  ChartDatum,
  ManagerStats,
  OccupancyDatum,
  RoleCount,
  StudentStats,
} from "@/lib/types";
import { apiRequest } from "./core";
import { canonicalBookingStatus, normalizeBooking } from "./bookings";

const ACTIVE_BOOKING_STATUSES = new Set(["HOLD", "AWAITING_APPROVAL", "APPROVED"]);

function unwrapRoleRoot(data: unknown, roleKey: string): Record<string, unknown> {
  const root = asRecord(data);
  return isRecord(root[roleKey]) ? (root[roleKey] as Record<string, unknown>) : root;
}

function maybeBooking(value: unknown): Booking | null {
  if (!isRecord(value)) return null;
  const inner = isRecord(value.booking) ? value.booking : value;
  if (!isRecord(inner) || Object.keys(inner).length === 0) return null;
  const booking = normalizeBooking(inner);
  if (!booking.id && !booking.roomName && !booking.seatLabel) return null;
  return booking;
}

export async function getStudentStats(): Promise<StudentStats> {
  const response = await apiRequest<unknown>("/api/stats", { auth: "required" });
  const root = asRecord(response.data);
  const summary = unwrapRoleRoot(response.data, "student");

  const activeRaw = first(
    summary.activeBooking,
    summary.currentBooking,
    summary.currentStay,
    summary.activeStay,
    root.activeBooking,
  );
  let activeBooking = maybeBooking(activeRaw);
  if (activeBooking && !ACTIVE_BOOKING_STATUSES.has(activeBooking.status)) {
    activeBooking = null;
  }

  const totalPaid =
    num(
      summary.totalPaid,
      summary.totalSpent,
      summary.paidAmount,
      summary.totalPayments,
      summary.paidTotal,
      root.totalPaid,
    ) ?? 0;
  const totalBookings =
    num(summary.totalBookings, summary.bookingCount, countValue(summary.bookings), root.totalBookings) ?? 0;
  const completedBookings =
    num(summary.completedBookings, summary.completedStays, summary.completed, root.completedBookings) ?? 0;
  const pendingPayments =
    num(
      summary.pendingPayments,
      summary.pendingPaymentCount,
      summary.unpaidPayments,
      summary.awaitingPayment,
      root.pendingPayments,
    ) ?? 0;

  return {
    activeBooking,
    holdExpiresAt:
      activeBooking?.holdExpiresAt ??
      (str(summary.holdExpiresAt, summary.holdUntil, summary.paymentDeadline) ?? null),
    totalPaid,
    totalBookings,
    completedBookings,
    pendingPayments,
  };
}

function rateFrom(value: unknown, occupied: number | undefined, total: number | undefined): number | undefined {
  const explicit = num(value);
  if (explicit !== undefined) {
    if (explicit > 0 && explicit <= 1 && !(typeof value === "string" && value.includes("%"))) {
      return Math.min(100, explicit * 100);
    }
    return Math.min(100, Math.max(0, explicit));
  }
  if (occupied !== undefined && total !== undefined && total > 0) {
    return Math.min(100, Math.max(0, (occupied / total) * 100));
  }
  return undefined;
}

function parseOccupancy(source: unknown): OccupancyDatum[] {
  if (!Array.isArray(source)) return [];
  const result: OccupancyDatum[] = [];
  source.forEach((item, index) => {
    if (!isRecord(item)) return;
    const name = str(item.name, item.hostelName, item.hostel, item.label, item.title) ?? `Hostel ${index + 1}`;
    const occupied = num(item.occupied, item.occupiedSeats, item.bookedSeats, item.filledSeats, item.used, item.occupiedBeds);
    const total = num(item.total, item.totalSeats, item.seats, item.capacity, item.beds, item.totalBeds);
    const rate = num(item.occupancyRate, item.rate, item.percentage, item.occupancy);
    if (occupied !== undefined && total !== undefined) {
      result.push({ name, occupied, total });
    } else if (rate !== undefined) {
      const normalized = rate > 0 && rate <= 1 ? rate * 100 : Math.min(100, Math.max(0, rate));
      result.push({ name, occupied: normalized, total: 100 });
    } else if (total !== undefined) {
      result.push({ name, occupied: 0, total });
    }
  });
  return result;
}

function primaryValue(item: Record<string, unknown>, defaults: string[]): number | undefined {
  for (const key of defaults) {
    const direct = num(item[key]);
    if (direct !== undefined) return direct;
  }
  return countOfRecord(item, defaults);
}

function parseChart(
  source: unknown,
  labelKeys: string[] = [],
  valueKeys: string[] = [],
): ChartDatum[] {
  const result: ChartDatum[] = [];
  if (Array.isArray(source)) {
    // Raw booking arrays: group them by canonical status.
    const looksLikeRawBookings =
      source.length > 0 &&
      source.every((item) => isRecord(item) && (item.status !== undefined || item.bookingStatus !== undefined) && item.count === undefined && item.total === undefined && item.value === undefined);
    if (looksLikeRawBookings) {
      const counts = new Map<string, number>();
      for (const item of source) {
        const status = canonicalBookingStatus(isRecord(item) ? item.status : undefined);
        counts.set(status, (counts.get(status) ?? 0) + 1);
      }
      for (const [status, value] of counts) result.push({ label: status, value });
      return result;
    }

    for (const item of source) {
      if (!isRecord(item)) continue;
      const label = str(...labelKeys.map((key) => item[key]), item.label, item.name, item.month, item.status, item.title);
      const value = primaryValue(item, valueKeys) ?? num(item.value, item.total, item.count);
      if (label && value !== undefined) result.push({ label, value });
    }
    return result;
  }

  if (isRecord(source)) {
    for (const [key, value] of Object.entries(source)) {
      if (typeof value === "number") {
        result.push({ label: key, value });
      } else if (isRecord(value)) {
        const count = countOfRecord(value, ["count", "total", "value", "bookings"]) ?? num(value.count);
        if (count !== undefined) result.push({ label: key, value: count });
      }
    }
  }
  return result;
}

function parseRevenueSeries(source: Record<string, unknown>): ChartDatum[] {
  const candidates: unknown[] = [
    source.revenueByMonth,
    source.monthlyRevenueSeries,
    source.revenueHistory,
    source.revenueChart,
    source.monthlyRevenues,
    source.revenueTimeline,
  ];
  for (const candidate of candidates) {
    const parsed = parseChart(candidate, ["month", "label", "period", "name", "date"], ["revenue", "amount", "total", "value", "income"]);
    if (parsed.length > 0) return parsed;
  }
  return [];
}

export async function getManagerStats(): Promise<ManagerStats> {
  const response = await apiRequest<unknown>("/api/stats", { auth: "required" });
  const root = asRecord(response.data);
  const summary = unwrapRoleRoot(response.data, "manager");

  const occupancyCandidates: unknown[] = [
    summary.occupancyByHostel,
    summary.hostelOccupancy,
    summary.occupancyBreakdown,
    summary.occupancyData,
    summary.occupancyChart,
    Array.isArray(summary.hostels) ? summary.hostels : undefined,
    root.occupancyByHostel,
  ];
  let occupancy: OccupancyDatum[] = [];
  for (const candidate of occupancyCandidates) {
    occupancy = parseOccupancy(candidate);
    if (occupancy.length > 0) break;
  }

  const pendingSourceRaw = first(
    summary.pendingApprovalsList,
    summary.pendingApplications,
    summary.pendingApprovalBookings,
    Array.isArray(summary.pendingApprovals) ? summary.pendingApprovals : undefined,
    Array.isArray(summary.applications) ? summary.applications : undefined,
  );
  const pendingApprovalsList = arrayFromKeys(summary, ["pendingApprovals", "applications", "pendingBookings"])
    .map((item) => normalizeBooking(item))
    .concat(Array.isArray(pendingSourceRaw) ? (pendingSourceRaw as unknown[]).map((item) => normalizeBooking(item)) : [])
    .filter((booking, index, list) => booking.id !== "" && list.findIndex((item) => item.id === booking.id) === index);

  const pendingApprovals =
    num(
      summary.pendingApprovalsCount,
      summary.pendingApprovalCount,
      countValue(summary.pendingApprovals),
      countValue(summary.applications),
      countValue(summary.pendingBookings),
      summary.awaitingApproval,
    ) ?? pendingApprovalsList.length;

  const occupiedSeats =
    num(summary.occupiedSeats, summary.occupied, summary.bookedSeats, summary.filledSeats) ??
    (occupancy.length > 0 && occupancy.every((item) => item.total > 0)
      ? occupancy.reduce((sum, item) => sum + item.occupied, 0)
      : 0);
  const totalSeats =
    num(summary.totalSeats, summary.totalBeds, summary.capacity, summary.seats) ??
    (occupancy.length > 0 && occupancy.every((item) => item.total > 0)
      ? occupancy.reduce((sum, item) => sum + item.total, 0)
      : 0);
  const occupancyRate =
    rateFrom(first(summary.occupancyRate, summary.occupancyPercentage, summary.occupancy), occupiedSeats, totalSeats) ?? 0;

  const revenue =
    num(summary.revenue, summary.totalRevenue, summary.earnedRevenue, summary.totalEarned, summary.revenueTotal) ?? 0;
  const monthlyRevenue =
    num([summary.monthlyRevenue, summary.thisMonthRevenue, summary.revenueThisMonth, summary.currentMonthRevenue, summary.monthRevenue].find((value) => typeof value !== "object")) ?? 0;
  let revenueByMonth = parseRevenueSeries(summary);
  if (revenueByMonth.length === 0 && monthlyRevenue > 0) {
    revenueByMonth = [{ label: "This month", value: monthlyRevenue }];
  }

  const hostels =
    num(summary.hostelsCount, summary.totalHostels, summary.hostelCount, countValue(summary.hostels)) ?? 0;
  const rooms = num(summary.roomsCount, summary.totalRooms, summary.roomCount, countValue(summary.rooms)) ?? 0;

  return {
    occupancyRate,
    occupiedSeats: Math.round(occupiedSeats),
    totalSeats: Math.round(totalSeats),
    pendingApprovals,
    pendingApprovalsList,
    revenue,
    monthlyRevenue,
    hostels,
    rooms,
    occupancy,
    revenueByMonth,
  };
}

function normalizeRoleCounts(input: unknown): { rows: RoleCount[]; total: number } {
  const totals = new Map<string, number>([["Student", 0], ["Manager", 0], ["Admin", 0]]);
  let found = false;

  const add = (rawRole: unknown, rawCount: unknown) => {
    const key = String(rawRole ?? "").toUpperCase();
    if (!/(STUDENT|MANAGER|TEACHER|ADMIN|USER)/.test(key)) return;
    const label = roleLabel(normalizeRole(key));
    const count = num(rawCount) ?? 0;
    totals.set(label, (totals.get(label) ?? 0) + count);
    found = true;
  };

  if (Array.isArray(input)) {
    for (const item of input) {
      if (!isRecord(item)) continue;
      const role = first(item.role, item.name, item.label, item.key);
      const count = countOfRecord(item, ["count", "total", "value", "users"]);
      add(role, count);
    }
  } else if (isRecord(input)) {
    for (const [key, value] of Object.entries(input)) {
      if (typeof value === "number") add(key, value);
      else if (isRecord(value)) add(key, countOfRecord(value, ["count", "total", "value", "users"]));
    }
  }

  const rows = Array.from(totals.entries()).map(([role, count]) => ({ role, count }));
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return { rows: found ? rows : rows, total };
}

export async function getAdminStats(): Promise<AdminStats> {
  const response = await apiRequest<unknown>("/api/stats", { auth: "required" });
  const summary = unwrapRoleRoot(response.data, "admin");

  const roleSource = first(
    summary.usersByRole,
    summary.usersByRoleCounts,
    summary.roleCounts,
    summary.roleDistribution,
    summary.userStats,
    summary.users,
  );
  const { rows: usersByRole, total: roleTotal } = normalizeRoleCounts(roleSource);
  const totalUsers =
    num(summary.totalUsers, summary.userCount, summary.usersCount, countValue(summary.users)) ?? roleTotal;

  const bookingSource = first(
    summary.bookingsByStatus,
    summary.bookingStatusCounts,
    summary.bookingStats,
    summary.bookingChart,
    summary.bookingsChart,
    summary.bookingsByMonth,
    summary.bookingDistribution,
    summary.monthlyBookings,
    summary.bookings,
  );
  let bookingChart = parseChart(bookingSource, ["status", "month", "label", "name"], ["count", "bookings", "value"]);
  bookingChart = bookingChart.map((item) => ({
    ...item,
    label: /^[A-Z_]+$/.test(item.label) ? item.label.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : item.label,
  }));
  const totalBookings =
    num(summary.totalBookings, summary.bookingCount, summary.bookingsCount, countValue(summary.bookings)) ??
    bookingChart.reduce((sum, item) => sum + item.value, 0);

  const revenue =
    num(summary.revenue, summary.totalRevenue, summary.platformRevenue, summary.totalEarned, summary.earnedRevenue) ?? 0;
  const monthlyRevenue = num(
    [summary.monthlyRevenue, summary.thisMonthRevenue, summary.revenueThisMonth].find((value) => typeof value !== "object"),
  );
  let revenueByMonth = parseRevenueSeries(summary);
  if (revenueByMonth.length === 0 && monthlyRevenue !== undefined && monthlyRevenue > 0) {
    revenueByMonth = [{ label: "This month", value: monthlyRevenue }];
  }

  const totalHostels =
    num(summary.totalHostels, summary.hostelsCount, summary.hostelCount, countValue(summary.hostels)) ?? null;

  return { usersByRole, totalUsers, bookingChart, totalBookings, revenue, revenueByMonth, totalHostels };
}
