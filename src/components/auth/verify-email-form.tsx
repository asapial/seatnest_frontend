"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck, RotateCw } from "lucide-react";
import { useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { resendVerificationEmail, verifyEmailOtp } from "@/lib/api/auth";
import { setFlash } from "@/lib/flash";
import { sanitizeNextPath } from "@/lib/next-path";
import { otpSchema, validate } from "@/lib/validation";
import { AuthFormSkeleton, AuthHeader, AuthPanel, OtpField, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

const RESEND_SECONDS = 60;

export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const email = (searchParams.get("email") ?? "").trim();
  const nextParam = searchParams.get("next");
  const safeNext = nextParam ? sanitizeNextPath(nextParam, "") : "";

  const [otp, setOtp] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);
  const ticking = cooldown > 0;

  useEffect(() => {
    if (!email) router.replace("/register");
  }, [email, router]);

  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => {
      setCooldown((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [ticking]);

  if (!email) return <AuthFormSkeleton fields={1} />;

  const loginParams = new URLSearchParams({ email });
  if (safeNext) loginParams.set("next", safeNext);
  const loginHref = `/login?${loginParams.toString()}`;
  const registerParams = new URLSearchParams();
  if (safeNext) registerParams.set("next", safeNext);
  const registerHref = registerParams.size > 0 ? `/register?${registerParams.toString()}` : "/register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (verifying) return;
    setFormError(null);
    const result = validate(otpSchema, { otp });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setVerifying(true);
    try {
      await verifyEmailOtp(email, result.data.otp);
      setFlash("Email verified. Sign in to continue.");
      router.push(loginHref);
    } catch (error) {
      setVerifying(false);
      applyFormError(error, { knownFields: ["otp"], aliases: { code: "otp" }, setErrors, setFormError });
    }
  }

  async function handleResend() {
    if (resending || ticking) return;
    setResending(true);
    setFormError(null);
    try {
      await resendVerificationEmail(email);
      setCooldown(RESEND_SECONDS);
      setOtp("");
      setErrors({});
      toast.success("A fresh code is on its way. Check your inbox.");
    } catch (error) {
      applyFormError(error, { knownFields: [], setErrors, setFormError });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthPanel>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-mist text-pine">
        <MailCheck className="h-6 w-6" aria-hidden />
      </div>
      <AuthHeader
        eyebrow="One last step"
        title="Verify your email"
        description={
          <>
            We sent a 6-digit code to{" "}
            <span className="font-semibold text-ink">{email}</span>. Enter it below to activate your account.
          </>
        }
      />

      {formError ? (
        <Alert tone="danger" className="mb-5" title="We couldn't verify that code">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <OtpField
          label="Verification code"
          value={otp}
          onChange={(value) => {
            setOtp(value);
            if (errors.otp) setErrors({});
          }}
          error={errors.otp}
          hint="Check your spam folder if it doesn't arrive within a minute."
          disabled={verifying}
          autoFocus
        />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={verifying} disabled={verifying}>
          Verify email
        </Button>
      </form>

      <div className="mt-5 flex flex-col items-center gap-2.5 text-center">
        <Button
          variant="outline"
          size="sm"
          loading={resending}
          disabled={resending || ticking}
          onClick={() => {
            void handleResend();
          }}
        >
          {!resending ? <RotateCw className="h-3.5 w-3.5" aria-hidden /> : null}
          {ticking ? `Resend code in ${cooldown}s` : "Resend code"}
        </Button>
        <p className="text-xs text-ink-muted">The code expires after a short while, so use the newest one.</p>
      </div>

      <div className="mt-6 flex flex-col items-center gap-2 border-t border-line/70 pt-5 text-sm text-ink-muted">
        <p>
          Wrong email?{" "}
          <Link href={registerHref} className={authLinkClass}>
            Start again
          </Link>
        </p>
        <Link href={loginHref} className={buttonClasses({ variant: "ghost", size: "sm" })}>
          Already verified? Sign in
        </Link>
      </div>
    </AuthPanel>
  );
}
