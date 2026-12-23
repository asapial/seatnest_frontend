"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole, Mail, UserRound } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PasswordField, TextField } from "@/components/ui/field";
import { registerAccount } from "@/lib/api/auth";
import { sanitizeNextPath } from "@/lib/next-path";
import { registerSchema, validate } from "@/lib/validation";
import { AuthDivider, AuthHeader, AuthPanel, GoogleButton, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const safeNext = nextParam ? sanitizeNextPath(nextParam, "") : "";

  const [values, setValues] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  function updateField(field: keyof typeof values, value: string) {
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
    if (sending) return;
    setFormError(null);
    const result = validate(registerSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSending(true);
    try {
      const { name, email, password } = result.data;
      await registerAccount({ name, email, password });
      const params = new URLSearchParams({ email });
      if (safeNext) params.set("next", safeNext);
      router.push(`/verify-email?${params.toString()}`);
    } catch (error) {
      setSending(false);
      applyFormError(error, {
        knownFields: ["name", "email", "password", "confirmPassword"],
        setErrors,
        setFormError,
      });
    }
  }

  const loginParams = new URLSearchParams();
  if (safeNext) loginParams.set("next", safeNext);
  const loginHref = loginParams.size > 0 ? `/login?${loginParams.toString()}` : "/login";

  return (
    <AuthPanel>
      <AuthHeader
        eyebrow="Join SeatNest"
        title="Create your student account"
        description="Set up your profile once, then hold a seat and track every application from one place."
      />

      {formError ? (
        <Alert tone="danger" className="mb-5" title="Couldn't create your account">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="e.g. Ayesha Rahman"
          leading={<UserRound />}
          value={values.name}
          disabled={sending}
          error={errors.name}
          onChange={(event) => updateField("name", event.target.value)}
        />
        <TextField
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          leading={<Mail />}
          value={values.email}
          disabled={sending}
          error={errors.email}
          onChange={(event) => updateField("email", event.target.value)}
        />
        <PasswordField
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Create a password"
          leading={<LockKeyhole />}
          value={values.password}
          disabled={sending}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
          onChange={(event) => updateField("password", event.target.value)}
        />
        <PasswordField
          label="Confirm password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          leading={<LockKeyhole />}
          value={values.confirmPassword}
          disabled={sending}
          error={errors.confirmPassword}
          onChange={(event) => updateField("confirmPassword", event.target.value)}
        />

        <Button type="submit" variant="primary" size="lg" className="w-full" loading={sending} disabled={sending}>
          Create account
        </Button>
      </form>

      <AuthDivider label="or" />
      <GoogleButton next={safeNext || null} disabled={sending} label="Sign up with Google" />

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href={loginHref} className={authLinkClass}>
          Sign in
        </Link>
      </p>
    </AuthPanel>
  );
}
