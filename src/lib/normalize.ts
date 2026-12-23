import type { UnknownRecord } from "./types";

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asRecord(value: unknown): UnknownRecord {
  return isRecord(value) ? value : {};
}

/** First value that is not undefined, null, or an empty string. */
export function first<T>(...values: Array<T | null | undefined>): T | undefined {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

export function str(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim() !== "") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return undefined;
}

export function nullableStr(...values: unknown[]): string | null {
  return str(...values) ?? null;
}

export function num(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value.replace(/[৳,\s]/g, ""));
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

export function bool(...values: unknown[]): boolean | undefined {
  for (const value of values) {
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const lower = value.trim().toLowerCase();
      if (["true", "1", "yes", "active", "enabled"].includes(lower)) return true;
      if (["false", "0", "no", "inactive", "disabled"].includes(lower)) return false;
    }
    if (typeof value === "number") {
      if (value === 1) return true;
      if (value === 0) return false;
    }
  }
  return undefined;
}

export function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function stringList(...values: unknown[]): string[] {
  for (const value of values) {
    if (Array.isArray(value)) {
      const items = value
        .map((item) => {
          if (typeof item === "string") return item.trim();
          if (isRecord(item)) return str(item.name, item.label, item.title, item.facility);
          return undefined;
        })
        .filter((item): item is string => Boolean(item));
      if (items.length > 0) return uniqueStrings(items);
    }
    if (typeof value === "string" && value.trim() !== "") {
      return uniqueStrings(
        value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      );
    }
  }
  return [];
}

export function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

/** Picks the first array found on the record under any of the given keys. */
export function arrayFromKeys(record: UnknownRecord, keys: string[]): unknown[] {
  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }
  return [];
}

export function countValue(value: unknown): number | undefined {
  if (Array.isArray(value)) return value.length;
  return num(value);
}

/** Some APIs return [{ role, _count: { user: 2 } }] or [{ count: 2 }]. */
export function countOfRecord(item: UnknownRecord, keys: string[] = ["count", "total", "value"]): number | undefined {
  const direct = num(...keys.map((key) => item[key]));
  if (direct !== undefined) return direct;
  const count = asRecord(item._count);
  return num(...keys.map((key) => count[key]), ...Object.values(count));
}
