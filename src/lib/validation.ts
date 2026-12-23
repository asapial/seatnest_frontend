import { z } from "zod";

/* ── Shared field rules ──────────────────────────────────────────────────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_RE = /^\d{6}$/;
const URL_RE = /^https?:\/\/[^\s]+$/i;
const PHONE_RE = /^01[3-9]\d{8}$/;

const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(160, "Email is too long.")
  .regex(EMAIL_RE, "Enter a valid email address.");

const newPasswordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

const otpField = z.string().trim().regex(OTP_RE, "Enter the 6-digit code.");

const optionalImageUrl = z
  .string()
  .trim()
  .max(500, "Photo URL is too long.")
  .refine(
    (value) => value === "" || URL_RE.test(value),
    "Enter a full image URL starting with http:// or https://.",
  );

const moneyString = z
  .string()
  .trim()
  .min(1, "Enter the monthly rent.")
  .refine((value) => {
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0 && amount <= 500_000;
  }, "Enter a rent between ৳1 and ৳500,000.");

/* ── Phone helpers ───────────────────────────────────────────────────────── */

/** Strips separators and turns +880 / 880 numbers into local 01XXXXXXXXX form. */
export function normalizePhone(value: string): string {
  let digits = value.replace(/[^\d+]/g, "");
  if (digits.startsWith("+880")) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith("880") && digits.length >= 12) digits = `0${digits.slice(3)}`;
  return digits.replace(/\D/g, "");
}

export function isValidBdPhone(value: string): boolean {
  return PHONE_RE.test(normalizePhone(value));
}

/* ── Auth ────────────────────────────────────────────────────────────────── */

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(80, "Name is too long."),
    email: emailField,
    password: newPasswordField,
    confirmPassword: z.string().min(1, "Re-enter your password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export type RegisterValues = z.infer<typeof registerSchema>;

export const otpSchema = z.object({ otp: otpField });

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({
    password: newPasswordField,
    confirmPassword: z.string().min(1, "Re-enter your new password."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Name is too long."),
  image: optionalImageUrl,
  gender: z.enum(["", "MALE", "FEMALE", "OTHER"], { message: "Choose a gender option." }),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || isValidBdPhone(value),
      "Enter a valid Bangladeshi mobile number, e.g. 01712345678.",
    ),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Enter your current password."),
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, "Re-enter your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords don't match.",
    path: ["confirmPassword"],
  })
  .refine((values) => values.newPassword !== values.oldPassword, {
    message: "Choose a password you haven't used here.",
    path: ["newPassword"],
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

/* ── Bookings ────────────────────────────────────────────────────────────── */

export const bookingEditSchema = z.object({
  startDate: z
    .string()
    .min(1, "Choose a start date.")
    .refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value), "Choose a valid start date.")
    .refine((value) => value >= todayIso(), "Start date can't be in the past."),
  months: z
    .string()
    .regex(/^(?:[1-9]|1[0-2])$/, "Choose between 1 and 12 months."),
});

export function todayIso(): string {
  // en-CA gives YYYY-MM-DD; Dhaka keeps the date stable for the audience.
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Dhaka",
  }).format(new Date());
}

/* ── Manager: hostels, rooms, seats, applications ────────────────────────── */

export const hostelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the hostel name.")
    .max(100, "Name is too long."),
  area: z
    .string()
    .trim()
    .min(2, "Enter the area, e.g. Mohammadpur.")
    .max(60, "Area is too long."),
  address: z
    .string()
    .trim()
    .min(4, "Enter the full street address.")
    .max(200, "Address is too long."),
  gender: z.enum(["MALE", "FEMALE", "ANY"], { message: "Choose who this hostel is for." }),
  facilities: z
    .string()
    .trim()
    .max(300, "Keep the facilities list under 300 characters.")
    .optional()
    .default(""),
  description: z
    .string()
    .trim()
    .max(1000, "Keep the description under 1000 characters.")
    .optional()
    .default(""),
  image: optionalImageUrl,
});

export type HostelFormValues = z.infer<typeof hostelSchema>;

export const roomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a room name or number.")
    .max(60, "Room name is too long."),
  rent: moneyString,
  gender: z.enum(["MALE", "FEMALE", "ANY"], { message: "Choose who this room is for." }),
  floor: z.string().trim().max(30, "Floor is too long.").optional().default(""),
  ac: z.boolean(),
});

export type RoomFormValues = z.infer<typeof roomSchema>;

export const SEAT_STATUSES = ["AVAILABLE", "BOOKED", "BLOCKED", "MAINTENANCE"] as const;

export const seatSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Enter a seat label, e.g. A1.")
    .max(20, "Seat label is too long."),
  status: z.enum(SEAT_STATUSES, { message: "Choose a seat status." }),
});

export type SeatFormValues = z.infer<typeof seatSchema>;

export const rejectNoteSchema = z.object({
  note: z
    .string()
    .trim()
    .min(3, "Add a short note so the student knows why.")
    .max(300, "Keep the note under 300 characters."),
});

export const approveNoteSchema = z.object({
  note: z.string().trim().max(300, "Keep the note under 300 characters.").optional().default(""),
});

export const MAX_APPLICATION_NOTE = 300;

/* ── Helpers ─────────────────────────────────────────────────────────────── */

/** Collapses a Zod error into the first message per top-level field. */
export function fieldErrorsFromZod(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !(key in result)) result[key] = issue.message;
  }
  return result;
}

export type ValidationResult<T> =
  | { ok: true; data: T; errors: Record<string, string> }
  | { ok: false; data: null; errors: Record<string, string> };

export function validate<S extends z.ZodType>(schema: S, input: unknown): ValidationResult<z.infer<S>> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data, errors: {} };
  return { ok: false, data: null, errors: fieldErrorsFromZod(parsed.error) };
}

export function splitFacilities(value: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of value.split(",")) {
    const item = part.trim();
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
