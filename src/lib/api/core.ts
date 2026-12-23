import { asRecord, bool, first, isRecord, num, str } from "@/lib/normalize";
import type { PaginationMeta } from "@/lib/types";

export const SESSION_EXPIRED_EVENT = "seatnest:session-expired";

export type AuthMode = "none" | "optional" | "required";

export interface ApiRequestOptions extends Omit<RequestInit, "body" | "headers"> {
  /** JSON body; FormData is passed through untouched. */
  body?: unknown;
  headers?: HeadersInit;
  /**
   * none     – public/auth endpoint, never try to refresh.
   * optional – try to refresh on 401, but do not redirect if that fails.
   * required – try to refresh on 401; if that fails, send the user to /login.
   */
  auth?: AuthMode;
}

export interface ApiSuccess<T> {
  data: T;
  meta: PaginationMeta | null;
  message?: string;
}

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;
  code?: string;
  isNetworkError: boolean;

  constructor(
    status: number,
    message: string,
    options: { fieldErrors?: Record<string, string>; code?: string; isNetworkError?: boolean } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = options.fieldErrors ?? {};
    this.code = options.code;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

function defaultMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return "Please check the details and try again.";
    case 401:
      return "Your session has ended. Please sign in again.";
    case 403:
      return "You don't have permission to do that.";
    case 404:
      return "We couldn't find what you were looking for.";
    case 409:
      return "That conflicts with something that already exists.";
    case 422:
      return "Some of the details need another look.";
    case 429:
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return status >= 500
        ? "The server is having trouble right now. Please try again."
        : "Something went wrong. Please try again.";
  }
}

function addFieldError(target: Record<string, string>, rawPath: unknown, rawMessage: unknown): void {
  const message = str(rawMessage);
  if (!message) return;
  let key = "";
  if (Array.isArray(rawPath)) {
    key = rawPath.map((part) => String(part)).join(".");
  } else if (typeof rawPath === "string" || typeof rawPath === "number") {
    key = String(rawPath);
  }
  key = key.replace(/^body\./, "").split(".")[0] ?? "";
  if (!key || key === "undefined") return;
  if (!(key in target)) target[key] = message;
}

function collectFieldIssues(source: unknown, target: Record<string, string>): void {
  if (Array.isArray(source)) {
    for (const issue of source) {
      if (!isRecord(issue)) continue;
      addFieldError(target, first(issue.path, issue.field, issue.name), first(issue.message, issue.msg));
    }
    return;
  }
  if (isRecord(source)) {
    for (const [key, value] of Object.entries(source)) {
      if (typeof value === "string") {
        addFieldError(target, key, value);
      } else if (Array.isArray(value) && value.length > 0) {
        addFieldError(target, key, value[0]);
      } else if (isRecord(value)) {
        addFieldError(target, key, first(value.message, value.msg));
      }
    }
  }
}

function extractErrorDetails(body: unknown, status: number): {
  message?: string;
  fieldErrors: Record<string, string>;
  code?: string;
} {
  const root = asRecord(body);
  const nested = asRecord(root.error);
  const data = asRecord(root.data);
  const fieldErrors: Record<string, string> = {};

  collectFieldIssues(root.errorSources, fieldErrors);
  collectFieldIssues(root.errors, fieldErrors);
  collectFieldIssues(root.fieldErrors, fieldErrors);
  collectFieldIssues(root.issues, fieldErrors);
  collectFieldIssues(data.errors, fieldErrors);
  collectFieldIssues(data.fieldErrors, fieldErrors);
  collectFieldIssues(nested.errors, fieldErrors);
  collectFieldIssues(nested.fieldErrors, fieldErrors);

  const topLevelMessage =
    str(root.message, root.msg, nested.message, data.message) ??
    (typeof root.error === "string" ? root.error : undefined);

  // A Zod-style error array without a top-level message is not very readable.
  let message = topLevelMessage;
  if (message && Array.isArray(root.errorSources) && root.errorSources.length > 0 && message.toLowerCase() === "validation error") {
    const firstFieldMessage = Object.values(fieldErrors)[0];
    if (firstFieldMessage) message = firstFieldMessage;
  }
  if (!message || /^(validation (failed|error)|bad request|unprocessable entity)$/i.test(message)) {
    message = Object.values(fieldErrors)[0] ?? defaultMessageForStatus(status);
  }

  const code = str(root.code, nested.code, data.code, root.name === "ZodError" ? "validation_error" : undefined);
  return { message, fieldErrors, code };
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let body: unknown;
  const text = await response.text().catch(() => "");
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      // Non-JSON error pages (proxy failures, gateway timeouts, HTML errors).
      if (/<html|<!doctype/i.test(text)) {
        return new ApiError(
          response.status,
          response.status >= 500
            ? "The server is having trouble right now. Please try again."
            : defaultMessageForStatus(response.status),
        );
      }
    }
  }

  const details = extractErrorDetails(body, response.status);
  return new ApiError(response.status, details.message ?? defaultMessageForStatus(response.status), {
    fieldErrors: details.fieldErrors,
    code: details.code,
  });
}

function normalizeMeta(rawMeta: unknown, fallbackPage = 1, fallbackLimit = 10, fallbackTotal?: number): PaginationMeta | null {
  if (!isRecord(rawMeta)) return null;
  const count = fallbackTotal ?? 0;
  const page = Math.max(1, num(rawMeta.page, rawMeta.currentPage, rawMeta.pageNumber) ?? fallbackPage);
  const limit = Math.max(1, num(rawMeta.limit, rawMeta.perPage, rawMeta.pageSize) ?? (fallbackLimit || count || 10));
  const total = Math.max(0, num(rawMeta.total, rawMeta.totalCount, rawMeta.count, rawMeta.totalItems) ?? count);
  const computedPages = limit > 0 ? Math.ceil(total / limit) : 1;
  const totalPages = Math.max(
    1,
    num(rawMeta.totalPages, rawMeta.pages, rawMeta.lastPage, rawMeta.totalPage) ?? computedPages,
  );
  return { page, limit, total, totalPages };
}

function parseSuccessBody<T>(text: string): { data: T; meta: PaginationMeta | null; message?: string } {
  if (!text) return { data: undefined as T, meta: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiError(502, "We got an unexpected response from the server. Please try again.");
  }

  if (isRecord(parsed) && ("success" in parsed || "data" in parsed) && !Array.isArray(parsed)) {
    return {
      data: parsed.data as T,
      meta: normalizeMeta(parsed.meta),
      message: str(parsed.message),
    };
  }

  return {
    data: parsed as T,
    meta: isRecord(parsed) ? normalizeMeta(parsed.meta) : null,
  };
}

let refreshInFlight: Promise<boolean> | null = null;
let expiryEventDispatched = false;

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch("/api/v1/auth/refresh-token", {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: "{}",
          cache: "no-store",
        });
        return response.ok;
      } catch {
        return false;
      } finally {
        // Allow a later 401 to try again if the first refresh failed because
        // of a transient network error.
        setTimeout(() => {
          refreshInFlight = null;
        }, 0);
      }
    })();
  }
  return refreshInFlight;
}

function emitSessionExpired(): void {
  if (typeof window === "undefined" || expiryEventDispatched) return;
  if (window.location.pathname.startsWith("/login")) return;
  expiryEventDispatched = true;
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  // Allow future expirations after a soft navigation without a full reload.
  setTimeout(() => {
    expiryEventDispatched = false;
  }, 4000);
}

export function resetSessionExpiryGuard(): void {
  expiryEventDispatched = false;
}

function buildRequestInit(options: ApiRequestOptions): RequestInit {
  const rest = { ...options };
  delete rest.body;
  delete rest.headers;
  delete rest.auth;
  const finalHeaders = new Headers(options.headers);
  const body = options.body;
  if (!finalHeaders.has("Accept")) finalHeaders.set("Accept", "application/json");

  let finalBody: BodyInit | undefined;
  if (body !== undefined) {
    if (body instanceof FormData) {
      finalBody = body;
    } else {
      if (!finalHeaders.has("Content-Type")) finalHeaders.set("Content-Type", "application/json");
      finalBody = JSON.stringify(body);
    }
  }

  return {
    ...rest,
    headers: finalHeaders,
    body: finalBody,
    credentials: "include",
    cache: "no-store",
  };
}

async function performFetch(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(path, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "We couldn't reach the server. Check your connection and try again.", {
      isNetworkError: true,
      code: "network_error",
    });
  }
}

export async function apiRequest<T = unknown>(path: string, options: ApiRequestOptions = {}): Promise<ApiSuccess<T>> {
  const { auth = "none" } = options;
  const init = buildRequestInit(options);
  const canRefresh = auth !== "none" && !path.includes("/refresh-token");

  let response = await performFetch(path, init);

  if (response.status === 401 && canRefresh) {
    const firstError = await parseErrorResponse(response);
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      if (auth === "required") emitSessionExpired();
      throw firstError;
    }
    response = await performFetch(path, init);
  }

  if (!response.ok) {
    const error = await parseErrorResponse(response);
    if (response.status === 401 && auth === "required") emitSessionExpired();
    throw error;
  }

  const text = await response.text().catch(() => "");
  const parsed = parseSuccessBody<T>(text);
  const result: ApiSuccess<T> = { data: parsed.data, meta: parsed.meta };
  if (parsed.message) result.message = parsed.message;
  return result;
}

export interface ApiListOptions extends ApiRequestOptions {
  /** Extra keys that may hold the array inside the response payload. */
  keys?: string[];
}

function defaultPaginationFromPath(path: string, itemCount: number): { page: number; limit: number } {
  let page = 1;
  let limit = itemCount || 10;
  try {
    const url = new URL(path, "http://seatnest.local");
    const rawPage = Number(url.searchParams.get("page"));
    const rawLimit = Number(url.searchParams.get("limit"));
    if (Number.isFinite(rawPage) && rawPage > 0) page = rawPage;
    if (Number.isFinite(rawLimit) && rawLimit > 0) limit = rawLimit;
  } catch {
    // Ignore malformed paths; defaults are fine.
  }
  return { page, limit };
}

export async function apiList<T = unknown>(path: string, options: ApiListOptions = {}): Promise<ApiSuccess<T[]> & { meta: PaginationMeta }> {
  const response = await apiRequest<unknown>(path, options);
  const payload = response.data;
  const fallbackKeys = [
    "items",
    "results",
    "records",
    "rows",
    "list",
    "rooms",
    "bookings",
    "payments",
    "hostels",
    "users",
    "data",
    ...(options.keys ?? []),
  ];

  let items: T[] = [];
  let payloadRecord: Record<string, unknown> | null = null;

  if (Array.isArray(payload)) {
    items = payload as T[];
  } else if (isRecord(payload)) {
    payloadRecord = payload;
    for (const key of fallbackKeys) {
      if (Array.isArray(payload[key])) {
        items = payload[key] as T[];
        break;
      }
    }
  }

  const pathDefaults = defaultPaginationFromPath(path, items.length);
  const rawMeta = response.meta ?? (payloadRecord ? (payloadRecord.meta ?? payloadRecord.pagination) : null);
  let meta = normalizeMeta(rawMeta, pathDefaults.page, pathDefaults.limit, items.length);

  if (!meta && payloadRecord) {
    // Some APIs flatten pagination fields onto the payload.
    const flatMeta = normalizeMeta(
      {
        page: payloadRecord.page,
        limit: payloadRecord.limit,
        total: payloadRecord.total,
        totalPages: payloadRecord.totalPages,
      },
      pathDefaults.page,
      pathDefaults.limit,
      items.length,
    );
    if (flatMeta) meta = flatMeta;
  }

  if (!meta) {
    const total = items.length;
    meta = {
      page: pathDefaults.page,
      limit: pathDefaults.limit || items.length || 10,
      total,
      totalPages: 1,
    };
  }

  const result: ApiSuccess<T[]> & { meta: PaginationMeta } = {
    data: items,
    meta,
  };
  if (response.message) result.message = response.message;
  return result;
}

/** Builds a path with a query string, dropping undefined/null/empty values. */
export function withQuery(path: string, params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

/** Pulls an entity from either `{ booking: {...} }` style payloads or the payload itself. */
export function pickEntity(data: unknown, keys: string[]): unknown {
  if (!isRecord(data)) return data;
  for (const key of keys) {
    const value = data[key];
    if (value !== undefined && value !== null) return value;
  }
  for (const key of ["data", "item", "result"]) {
    const value = data[key];
    if (isRecord(value)) return value;
  }
  return data;
}

export function extractEntityId(data: unknown, keys: string[] = []): string | null {
  const candidates: unknown[] = [];
  if (isRecord(data)) {
    candidates.push(data.id, data._id);
    for (const key of keys) {
      const value = data[key];
      if (isRecord(value)) candidates.push(value.id, value._id);
    }
  }
  for (const candidate of candidates) {
    const value = str(candidate);
    if (value) return value;
  }
  return null;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

/** Reads a `?next=` style query string value without needing the URL object. */
export function getFieldError(error: unknown, field: string): string | undefined {
  return error instanceof ApiError ? error.fieldErrors[field] : undefined;
}

export { bool };
