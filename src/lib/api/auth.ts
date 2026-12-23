import { arrayOf, asRecord, bool, first, isRecord, nullableStr, str } from "@/lib/normalize";
import { normalizeGender, normalizeRole } from "@/lib/identity";
import type { LoginOutcome, Role, User } from "@/lib/types";
import { ApiError, apiRequest } from "./core";

const AUTH_BASE = "/api/v1/auth";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TotpSetup {
  secret: string | null;
  otpauthUrl: string | null;
  qrCode: string | null;
  backupCodes: string[];
}

/**
 * Accepts the shapes returned by the API: `{ userData, studentProfile, … }`,
 * `{ user, profile }`, or a plain user object.
 */
export function normalizeUser(input: unknown): User {
  const root = asRecord(input);
  const userSource = isRecord(root.user) ? root.user : isRecord(root.userData) ? root.userData : root;
  const profile = isRecord(root.studentProfile)
    ? root.studentProfile
    : isRecord(root.managerProfile)
      ? root.managerProfile
      : isRecord(root.teacherProfile)
        ? root.teacherProfile
        : isRecord(root.adminProfile)
          ? root.adminProfile
          : isRecord(root.profile)
            ? root.profile
            : isRecord(userSource.profile)
              ? userSource.profile
              : {};

  const id = str(userSource.id, userSource._id, root.userId, root.id);
  const email = str(userSource.email, root.email, profile.email);
  if (!id || !email) {
    throw new ApiError(502, "We couldn't read your account details. Please try again.");
  }

  const name = str(userSource.name, root.name, profile.name) ?? email.split("@")[0];
  const roleValue = normalizeRole(str(userSource.role, root.role, profile.role) ?? "STUDENT");
  const image = nullableStr(
    userSource.image,
    userSource.photoUrl,
    userSource.photo,
    userSource.avatarUrl,
    userSource.avatar,
    root.image,
    profile.image,
    profile.avatarUrl,
    profile.photoUrl,
  );

  const activeBookingRaw = first(
    userSource.activeBooking,
    root.activeBooking,
    profile.activeBooking,
    Array.isArray(userSource.activeBookings) ? userSource.activeBookings[0] : undefined,
  );
  const activeBookingRecord = isRecord(activeBookingRaw) ? activeBookingRaw : null;
  const activeBookingId =
    activeBookingRecord !== null
      ? nullableStr(activeBookingRecord.id, activeBookingRecord._id)
      : typeof activeBookingRaw === "string"
        ? activeBookingRaw
        : nullableStr(userSource.activeBookingId, root.activeBookingId, profile.activeBookingId);

  const explicitHasActive = bool(
    userSource.hasActiveBooking,
    root.hasActiveBooking,
    profile.hasActiveBooking,
  );
  const hasActiveBooking =
    explicitHasActive ??
    (activeBookingRaw !== undefined && activeBookingRaw !== null
      ? activeBookingRaw !== false
      : Boolean(activeBookingId));

  return {
    id,
    name,
    email,
    role: roleValue,
    image,
    phone: str(userSource.phone, root.phone, profile.phone) ?? "",
    gender: normalizeGender(str(userSource.gender, root.gender, profile.gender) ?? ""),
    emailVerified: bool(userSource.emailVerified, root.emailVerified, profile.emailVerified) ?? false,
    isActive: bool(userSource.isActive, root.isActive, userSource.isBlocked === true ? false : undefined) ?? true,
    twoFactorEnabled:
      bool(userSource.twoFactorEnabled, root.twoFactorEnabled, profile.twoFactorEnabled) ?? false,
    isDemo: bool(userSource.isDemo, root.isDemo, userSource.demo, root.demo) ?? false,
    createdAt: str(userSource.createdAt, root.createdAt, profile.createdAt),
    activeBookingId,
    hasActiveBooking,
    raw: input,
  };
}

export function readLoginOutcome(data: unknown): LoginOutcome {
  const root = asRecord(data);
  const userSource = isRecord(root.user) ? root.user : isRecord(root.userData) ? root.userData : root;
  const twoFactorRequired =
    bool(
      root.twoFactorRequired,
      root.twoFactorRedirect,
      root.requiresTwoFactor,
      userSource.twoFactorRequired,
      userSource.twoFactorRedirect,
    ) ?? false;

  const emailVerifiedRaw = bool(userSource.emailVerified, root.emailVerified);
  let user: User | null = null;
  if (str(userSource.id, userSource._id) && str(userSource.email)) {
    try {
      user = normalizeUser(userSource);
    } catch {
      user = null;
    }
  }

  const requiresEmailVerification = bool(root.requiresEmailVerification, root.emailVerificationRequired) === true;
  const emailVerified =
    requiresEmailVerification ? false : emailVerifiedRaw !== undefined ? emailVerifiedRaw : user ? user.emailVerified : null;

  return {
    twoFactorRequired,
    emailVerified,
    user: twoFactorRequired ? null : user,
    raw: data,
  };
}

export function normalizeTotpSetup(data: unknown): TotpSetup {
  const root = asRecord(data);
  const nested = asRecord(first(root.totp, root.twoFactor, root.setup, root.data));
  const qr = first(
    root.qrCode,
    root.qrCodeUrl,
    root.qrCodeDataUrl,
    root.qr,
    root.qrImage,
    nested.qrCode,
    nested.qrCodeUrl,
    nested.qr,
  );
  let qrCode: string | null = null;
  if (typeof qr === "string" && qr.trim()) {
    const value = qr.trim();
    qrCode = value.startsWith("data:") || value.startsWith("http") ? value : `data:image/png;base64,${value}`;
  }
  return {
    secret: nullableStr(root.secret, root.totpSecret, root.manualEntryKey, nested.secret, nested.totpSecret),
    otpauthUrl: nullableStr(
      root.otpauthUrl,
      root.otpauthURI,
      root.otpauthUri,
      root.totpURI,
      root.totpUri,
      root.uri,
      root.url,
      nested.otpauthUrl,
      nested.otpauthURI,
      nested.uri,
    ),
    qrCode,
    backupCodes: arrayOf(first(root.backupCodes, root.recoveryCodes, nested.backupCodes)).filter(
      (item): item is string => typeof item === "string",
    ),
  };
}

/* ── Auth calls ──────────────────────────────────────────────────────────── */

export async function fetchMe(): Promise<User> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/me`, { auth: "optional" });
  return normalizeUser(response.data);
}

export async function registerAccount(payload: RegisterPayload): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/register`, {
    method: "POST",
    body: {
      name: payload.name,
      email: payload.email,
      password: payload.password,
    },
    auth: "none",
  });
  return response.data;
}

export async function loginAccount(payload: LoginPayload): Promise<LoginOutcome> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/login`, {
    method: "POST",
    body: { email: payload.email, password: payload.password },
    auth: "none",
  });
  return readLoginOutcome(response.data);
}

export async function demoLogin(role: "student" | "manager" | "admin"): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/demo-login`, {
    method: "POST",
    body: { role },
    auth: "none",
  });
  return response.data;
}

export async function verifyLoginTotp(code: string): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/verify-login-totp`, {
    method: "POST",
    body: { code },
    auth: "none",
  });
  return response.data;
}

export async function verifyEmailOtp(email: string, otp: string): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/verify-email`, {
    method: "POST",
    body: { email, otp },
    auth: "none",
  });
}

export async function resendVerificationEmail(email: string): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/resend-verification-email`, {
    method: "POST",
    body: { email },
    auth: "none",
  });
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/forgetPassword`, {
    method: "POST",
    body: { email },
    auth: "none",
  });
}

export async function verifyResetOtp(email: string, otp: string): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/verifyResetOtp`, {
    method: "POST",
    body: { email, otp },
    auth: "none",
  });
}

export async function resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/resetPassword`, {
    method: "POST",
    body: { email, otp, newPassword },
    auth: "none",
  });
}

export async function updateProfile(patch: Record<string, unknown>): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/updateProfile`, {
    method: "PATCH",
    body: patch,
    auth: "required",
  });
  return response.data;
}

export async function changePassword(oldPassword: string, newPassword: string): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/changePassword`, {
    method: "POST",
    body: { oldPassword, newPassword },
    auth: "required",
  });
  return response.data;
}

export async function logoutSession(): Promise<void> {
  await apiRequest<unknown>(`${AUTH_BASE}/logout`, {
    method: "POST",
    body: {},
    auth: "none",
  });
}

export async function enableTotp(): Promise<TotpSetup> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/enable-totp`, {
    method: "POST",
    body: {},
    auth: "required",
  });
  return normalizeTotpSetup(response.data);
}

export async function confirmTotp(code: string): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/confirm-totp`, {
    method: "POST",
    body: { code },
    auth: "required",
  });
  return response.data;
}

export async function disableTotp(): Promise<unknown> {
  const response = await apiRequest<unknown>(`${AUTH_BASE}/disable-totp`, {
    method: "POST",
    body: {},
    auth: "required",
  });
  return response.data;
}

export type { Role };
