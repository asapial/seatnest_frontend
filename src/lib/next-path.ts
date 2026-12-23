const FALLBACK = "/dashboard";

/**
 * Only same-origin relative paths beginning with a single "/" are allowed.
 * Rejects absolute URLs, protocol-relative URLs (//evil.example), backslash
 * tricks (/\evil.example) and control characters.
 */
export function sanitizeNextPath(input: string | null | undefined, fallback: string = FALLBACK): string {
  if (!input) return fallback;
  const value = input.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return fallback;

  try {
    const base = "http://seatnest.local";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    const result = `${url.pathname}${url.search}${url.hash}`;
    if (!result.startsWith("/") || result.startsWith("//")) return fallback;
    return result;
  } catch {
    return fallback;
  }
}

export function loginHref(next?: string | null): string {
  const safe = sanitizeNextPath(next, "");
  if (!safe) return "/login";
  return `/login?next=${encodeURIComponent(safe)}`;
}

export function safeNextOrFallback(next?: string | null): string {
  return sanitizeNextPath(next, FALLBACK);
}

/** Full-page GET for the Google OAuth start route (not a fetch call). */
export function googleAuthUrl(next?: string | null): string {
  const safe = sanitizeNextPath(next, FALLBACK);
  return `/api/v1/auth/login/google?next=${encodeURIComponent(safe)}`;
}
