"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole, Mail } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PasswordField, TextField } from "@/components/ui/field";
import { demoLogin, loginAccount } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/core";
import { setDemoAdminFlag } from "@/lib/flash";
import { useFlash } from "@/lib/hooks";
import { roleHomePath } from "@/lib/identity";
import { sanitizeNextPath } from "@/lib/next-path";
import { loginSchema, validate } from "@/lib/validation";
import { AuthDivider, AuthHeader, AuthPanel, GoogleButton, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

type DemoRole = "student" | "manager" | "admin";

const DEMO_ROLES: Array<{ role: DemoRole; label: string }> = [
  { role: "student", label: "Student" },
  { role: "manager", label: "Manager" },
  { role: "admin", label: "Admin" },
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const flash = useFlash();

  const nextParam = searchParams.get("next");
  const safeNext = nextParam ? sanitizeNextPath(nextParam, "") : "";
  const prefilledEmail = searchParams.get("email") ?? "";

  const [values, setValues] = useState({ email: prefilledEmail, password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [demoRole, setDemoRole] = useState<DemoRole | null>(null);

  const busy = sending || demoRole !== null;

  function updateField(field: "email" | "password", value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError(null);
    const result = validate(loginSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSending(true);
    try {
      const outcome = await loginAccount(result.data);
      if (outcome.twoFactorRequired) {
        router.push(safeNext ? `/verify-totp?next=${encodeURIComponent(safeNext)}` : "/verify-totp");
        return;
      }
      if (outcome.emailVerified === false) {
        const params = new URLSearchParams({ email: result.data.email });
        if (safeNext) params.set("next", safeNext);
        router.push(`/verify-email?${params.toString()}`);
        return;
      }
      setDemoAdminFlag(false);
      // Hard navigation so the session cookies are picked up on a fresh page load.
      window.location.assign(safeNext || "/dashboard");
    } catch (error) {
      setSending(false);
      applyFormError(error, { knownFields: ["email", "password"], setErrors, setFormError });
    }
  }

  async function handleDemo(role: DemoRole) {
    if (busy) return;
    setFormError(null);
    setDemoRole(role);
    try {
      await demoLogin(role);
      setDemoAdminFlag(role === "admin");
      const target = role === "student" ? "STUDENT" : role === "manager" ? "MANAGER" : "ADMIN";
      window.location.assign(roleHomePath(target));
    } catch (error) {
      setDemoRole(null);
      setFormError(getErrorMessage(error));
    }
  }

  const registerParams = new URLSearchParams();
  if (safeNext) registerParams.set("next", safeNext);
  const registerHref = registerParams.size > 0 ? `/register?${registerParams.toString()}` : "/register";

  return (
    <AuthPanel>
      <AuthHeader
        eyebrow="Welcome back"
        title="Sign in to SeatNest"
        description="Pick up where you left off — your bookings, payments and applications are waiting."
      />

      {flash ? (
        <Alert tone="success" className="mb-5">
          {flash}
        </Alert>
      ) : null}

      {formError ? (
        <Alert tone="danger" className="mb-5" title="Couldn't sign you in">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          leading={<Mail />}
          value={values.email}
          disabled={busy}
          error={errors.email}
          onChange={(event) => updateField("email", event.target.value)}
        />
        <div>
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Your password"
            leading={<LockKeyhole />}
            value={values.password}
            disabled={busy}
            error={errors.password}
            onChange={(event) => updateField("password", event.target.value)}
          />
          <div className="mt-2 flex justify-end">
            <Link href="/forgot-password" className={`${authLinkClass} text-[13px]`}>
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={sending} disabled={busy}>
          Sign in
        </Button>
      </form>

      <AuthDivider label="or" />
      <GoogleButton next={safeNext || null} disabled={busy} />

      <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-paper/70 p-3.5">
        <p className="text-[13px] font-semibold text-ink">Just looking around?</p>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
          Try a demo account. The demo admin can browse the console, but can&apos;t change data.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMO_ROLES.map((demo) => (
            <Button
              key={demo.role}
              variant="outline"
              size="sm"
              className="w-full px-1 text-xs"
              loading={demoRole === demo.role}
              disabled={sending || (demoRole !== null && demoRole !== demo.role)}
              onClick={() => {
                void handleDemo(demo.role);
              }}
            >
              {demo.label}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-ink-muted">
          Demo admin is read-only. Demo accounts may be reset at any time.
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-ink-muted">
        New to SeatNest?{" "}
        <Link href={registerHref} className={authLinkClass}>
          Create an account
        </Link>
      </p>
    </AuthPanel>
  );
}
