import { asRecord, first, isRecord, nullableStr, str, bool } from "@/lib/normalize";
import { normalizeRole } from "@/lib/identity";
import type { AdminListParams, AdminUser, Hostel, ListResult, Payment, Role } from "@/lib/types";
import { apiList, apiRequest, withQuery } from "./core";
import { normalizeHostel } from "./hostels";
import { normalizePayment } from "./payments";

/* ── Users ───────────────────────────────────────────────────────────────── */

export function normalizeAdminUser(raw: unknown): AdminUser {
  const root = asRecord(raw);
  const profile = isRecord(root.studentProfile)
    ? root.studentProfile
    : isRecord(root.managerProfile)
      ? root.managerProfile
      : isRecord(root.adminProfile)
        ? root.adminProfile
        : {};
  const statusText = (str(root.status) ?? "").toUpperCase();
  const isActive =
    bool(root.isActive, root.active) ??
    (["BLOCKED", "SUSPENDED", "BANNED", "INACTIVE", "DISABLED"].includes(statusText)
      ? false
      : ["ACTIVE", "VERIFIED", "APPROVED"].includes(statusText)
        ? true
        : root.blocked === true
          ? false
          : true);

  return {
    id: str(root.id, root._id, root.userId) ?? "",
    name: str(root.name, profile.name, root.fullName) ?? (str(root.email)?.split("@")[0] || "User"),
    email: str(root.email, profile.email) ?? "",
    role: normalizeRole(first(root.role, root.userRole) ?? "STUDENT"),
    isActive,
    createdAt: nullableStr(root.createdAt, root.joinedAt, root.registeredAt),
    image: nullableStr(root.image, root.photoUrl, root.avatarUrl, profile.image, profile.photoUrl),
    raw,
  };
}

export async function listAdminUsers(params: AdminListParams = {}): Promise<ListResult<AdminUser>> {
  const path = withQuery("/api/admin/users", {
    search: params.search?.trim() || undefined,
    q: params.search?.trim() || undefined,
    role: params.role || undefined,
    status: params.status || undefined,
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["users"] });
  return { items: response.data.map(normalizeAdminUser), meta: response.meta };
}

export interface UpdateAdminUserPayload {
  role?: Role;
  isActive?: boolean;
}

export async function updateAdminUser(id: string, patch: UpdateAdminUserPayload): Promise<void> {
  await apiRequest<unknown>(`/api/admin/users/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: patch,
    auth: "required",
  });
}

/* ── Hostels ─────────────────────────────────────────────────────────────── */

export async function listAdminHostels(
  query: { page?: number; limit?: number } = {},
): Promise<ListResult<Hostel>> {
  const path = withQuery("/api/admin/hostels", { page: query.page ?? 1, limit: query.limit ?? 9 });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["hostels"] });
  return { items: response.data.map(normalizeHostel), meta: response.meta };
}

export async function updateAdminHostel(id: string, patch: { isActive: boolean }): Promise<void> {
  await apiRequest<unknown>(`/api/admin/hostels/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { isActive: patch.isActive, isListed: patch.isActive },
    auth: "required",
  });
}

/* ── Payments ────────────────────────────────────────────────────────────── */

export async function listAdminPayments(
  query: { page?: number; limit?: number; status?: string } = {},
): Promise<ListResult<Payment>> {
  const path = withQuery("/api/admin/payments", {
    page: query.page ?? 1,
    limit: query.limit ?? 10,
    status: query.status || undefined,
  });
  const response = await apiList<unknown>(path, { auth: "required", keys: ["payments"] });
  return { items: response.data.map(normalizePayment), meta: response.meta };
}

/** Marks a pending manual refund as completed. */
export async function markRefundCompleted(paymentId: string): Promise<void> {
  await apiRequest<unknown>(`/api/admin/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "PATCH",
    body: { status: "COMPLETED", refundStatus: "COMPLETED" },
    auth: "required",
  });
}
