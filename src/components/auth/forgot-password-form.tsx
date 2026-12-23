"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Mail } from "lucide-react";
import { useResetPassword } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { ApiError } from "@/lib/api/core";
import { requestPasswordReset } from "@/lib/api/auth";
import { forgotPasswordSchema, validate } from "@/lib/validation";
import { AuthHeader, AuthPanel, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

export function ForgotPasswordForm() {
  const router = useRouter();
  const { startReset } = useResetPassword();

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setFormError(null);
    const result = validate(forgotPasswordSchema, { email });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSending(true);
    const accepted = result.data.email;
    const proceed = () => {
      // Email + OTP live in memory only; never put them in the URL.
      startReset(accepted);
      router.push("/verify-reset-otp");
    };
    try {
      await requestPasswordReset(accepted);
      proceed();
    } catch (error) {
      // Unknown addresses come back as 404 from some backends; treat them the
      // same as success so the screen never reveals whether an account exists.
      if (error instanceof ApiError && error.status === 404) {
        proceed();
        return;
      }
      setSending(false);
      applyFormError(error, { knownFields: ["email"], setErrors, setFormError });
    }
  }

  return (
    <AuthPanel>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-mist text-pine">
        <KeyRound className="h-6 w-6" aria-hidden />
      </div>
      <AuthHeader
        eyebrow="Account recovery"
        title="Reset your password"
        description="Enter the email tied to your SeatNest account. If it matches an account, we'll send a 6-digit reset code."
      />

      {formError ? (
        <Alert tone="danger" className="mb-5" title="Couldn't send the code">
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
          value={email}
          disabled={sending}
          error={errors.email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) setErrors({});
          }}
        />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={sending} disabled={sending}>
          Send reset code
        </Button>
      </form>

      <p className="mt-4 text-center text-xs leading-relaxed text-ink-muted">
        For your security, the next step looks the same whether or not an account exists for that email.
      </p>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Remembered your password?{" "}
        <Link href="/login" className={authLinkClass}>
          Back to sign in
        </Link>
      </p>
    </AuthPanel>
  );
}
