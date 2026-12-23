export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

const DHAKA_TIME_ZONE = "Asia/Dhaka";

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);
}

export function formatBDT(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "৳—";
  const roundOff = Math.round(value);
  const sign = roundOff < 0 ? "-" : "";
  return `${sign}৳${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.abs(roundOff))}`;
}

export function formatCompactBDT(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "৳—";
  const abs = Math.abs(value);
  if (abs >= 10_000_000) return `৳${(value / 10_000_000).toFixed(abs >= 100_000_000 ? 0 : 1)} Cr`;
  if (abs >= 100_000) return `৳${(value / 100_000).toFixed(abs >= 10_000_000 ? 0 : 1)} Lakh`;
  if (abs >= 1_000) return `৳${(value / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}k`;
  return formatBDT(value);
}

export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

export function formatDateShort(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

export function formatDateTime(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

export function formatTime(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

/** YYYY-MM-DD in Dhaka time, safe to pass to an <input type="date">. */
export function toDateInput(value: string | number | Date | null | undefined): string {
  const date = toDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: DHAKA_TIME_ZONE,
  }).format(date);
}

export function todayISO(): string {
  return toDateInput(new Date());
}

export function addDaysISO(days: number, from: Date = new Date()): string {
  return toDateInput(from.getTime() + days * 24 * 60 * 60 * 1000);
}

export function formatCountdown(msLeft: number): string {
  if (!Number.isFinite(msLeft) || msLeft <= 0) return "00:00";
  const totalSeconds = Math.floor(msLeft / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, "0")}m`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatMonths(months: number): string {
  return `${months} ${months === 1 ? "month" : "months"}`;
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Returns a numeric value for numeric strings, otherwise the fallback. */
export function toFiniteNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function genderLabel(value: string | null | undefined): string {
  switch ((value ?? "").toUpperCase()) {
    case "MALE":
      return "Boys";
    case "FEMALE":
      return "Girls";
    case "ANY":
    case "COED":
    case "MIXED":
      return "Co-ed";
    case "OTHER":
      return "Other";
    default:
      return "Any";
  }
}
