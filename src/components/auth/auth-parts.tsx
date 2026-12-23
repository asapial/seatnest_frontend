import type { ReactNode } from "react";
import { inputClasses } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/states";
import { googleAuthUrl } from "@/lib/next-path";
import { cn } from "@/lib/utils";

export const authLinkClass =
  "rounded-md font-semibold text-pine underline-offset-2 transition-colors hover:text-pine-deep hover:underline";

/* ── Panel + heading ─────────────────────────────────────────────────────── */

export function AuthPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-line bg-card p-5 shadow-card sm:p-7",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AuthHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
}) {
  return (
    <div className="mb-6">
      {eyebrow ? (
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-pine">{eyebrow}</p>
      ) : null}
      <h1 className="mt-1.5 text-balance font-display text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">
        {title}
      </h1>
      {description ? (
        <p className="mt-2 text-pretty text-sm leading-relaxed text-ink-muted">{description}</p>
      ) : null}
    </div>
  );
}

/* ── Google ──────────────────────────────────────────────────────────────── */

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden focusable="false">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}

/**
 * Full-page navigation (an anchor, not fetch) so the backend can set its
 * session cookies and redirect back through the OAuth callback.
 */
export function GoogleButton({
  next,
  disabled = false,
  label = "Continue with Google",
}: {
  next?: string | null;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <a
      href={googleAuthUrl(next)}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : undefined}
      onClick={(event) => {
        if (disabled) event.preventDefault();
      }}
      className={cn(
        "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-line-strong bg-card px-5 text-sm font-medium text-ink transition-all duration-150 hover:border-pine hover:bg-mist/60",
        disabled && "pointer-events-none opacity-55",
      )}
    >
      <GoogleIcon />
      {label}
    </a>
  );
}

export function AuthDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="my-5 flex items-center gap-3" role="separator" aria-label={label}>
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/* ── OTP ─────────────────────────────────────────────────────────────────── */

export function OtpField({
  id = "otp",
  label = "6-digit code",
  value,
  onChange,
  error,
  hint,
  disabled = false,
  autoFocus = false,
}: {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: ReactNode;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{6}"
        maxLength={6}
        placeholder="••••••"
        value={value}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
        className={cn(
          inputClasses(Boolean(error)),
          "h-13 indent-[0.45em] text-center font-mono text-2xl font-semibold tracking-[0.45em] placeholder:text-ink-muted/35 disabled:opacity-60",
        )}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1.5 text-[12.5px] leading-snug text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/* ── Loading skeleton (Suspense fallback for query-string forms) ─────────── */

export function AuthFormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading form"
      className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-7"
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-8 w-56 max-w-full" />
      <Skeleton className="mt-3 h-4 w-full" />
      <div className="mt-7 space-y-5">
        {Array.from({ length: fields }).map((_, index) => (
          <div key={index}>
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-2 h-11 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
