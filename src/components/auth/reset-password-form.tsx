"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { useResetPassword } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PasswordField } from "@/components/ui/field";
import { resetPassword as submitResetPassword } from "@/lib/api/auth";
import { setFlash } from "@/lib/flash";
import { resetPasswordSchema, validate } from "@/lib/validation";
import { AuthFormSkeleton, AuthHeader, AuthPanel, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

export function ResetPasswordForm() {
  const router = useRouter();
  const { email, otp, clearReset } = useResetPassword();

  const [values, setValues] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // A reload wipes the memory-only reset context — send the visitor back to step one.
  useEffect(() => {
    if (!email || !otp) router.replace("/forgot-password");
  }, [email, otp, router]);

  if (!email || !otp) return <AuthFormSkeleton fields={2} />;

  function updateField(field: "password" | "confirmPassword", value: string) {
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
    if (sending || !email || !otp) return;
    setFormError(null);
    const result = validate(resetPasswordSchema, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSending(true);
    try {
      await submitResetPassword(email, otp, result.data.password);
      const verifiedEmail = email;
      clearReset();
      setFlash("Password reset. Sign in with your new password.");
      router.push(`/login?email=${encodeURIComponent(verifiedEmail)}`);
    } catch (error) {
      setSending(false);
      applyFormError(error, {
        knownFields: ["password", "confirmPassword"],
        aliases: { newPassword: "password" },
        setErrors,
        setFormError,
      });
    }
  }

  function startOver() {
    clearReset();
    router.push("/forgot-password");
  }

  return (
    <AuthPanel>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-mist text-pine">
        <LockKeyhole className="h-6 w-6" aria-hidden />
      </div>
      <AuthHeader
        eyebrow="Almost done"
        title="Choose a new password"
        description={
          <>
            Set a new password for <span className="font-semibold text-ink">{email}</span>. You&apos;ll use it the next
            time you sign in.
          </>
        }
      />

      {formError ? (
        <Alert tone="danger" className="mb-5" title="Couldn't reset your password">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <PasswordField
          label="New password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          leading={<LockKeyhole />}
          value={values.password}
          disabled={sending}
          error={errors.password}
          hint="Use at least 8 characters, including a letter and a number."
          onChange={(event) => updateField("password", event.target.value)}
        />
        <PasswordField
          label="Confirm new password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          leading={<LockKeyhole />}
          value={values.confirmPassword}
          disabled={sending}
          error={errors.confirmPassword}
          onChange={(event) => updateField("confirmPassword", event.target.value)}
        />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={sending} disabled={sending}>
          Save new password
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Code expired or wrong email?{" "}
        <button type="button" onClick={startOver} className={authLinkClass}>
          Start over
        </button>
      </p>
    </AuthPanel>
  );
}
