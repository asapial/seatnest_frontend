"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { verifyLoginTotp } from "@/lib/api/auth";
import { loginHref, safeNextOrFallback } from "@/lib/next-path";
import { otpSchema, validate } from "@/lib/validation";
import { AuthHeader, AuthPanel, OtpField, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

export function VerifyTotpForm() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  const [otp, setOtp] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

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
      await verifyLoginTotp(result.data.otp);
      // Session is complete now — reload so the app picks up the signed-in user.
      window.location.assign(safeNextOrFallback(nextParam));
    } catch (error) {
      setVerifying(false);
      applyFormError(error, { knownFields: ["otp"], aliases: { code: "otp", token: "otp" }, setErrors, setFormError });
    }
  }

  return (
    <AuthPanel>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-mist text-pine">
        <ShieldCheck className="h-6 w-6" aria-hidden />
      </div>
      <AuthHeader
        eyebrow="Two-factor security"
        title="Enter your authenticator code"
        description="Your account has two-factor authentication turned on. Open your authenticator app and enter the current 6-digit code for SeatNest."
      />

      {formError ? (
        <Alert tone="danger" className="mb-5" title="That code didn't work">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <OtpField
          label="Authenticator code"
          value={otp}
          onChange={(value) => {
            setOtp(value);
            if (errors.otp) setErrors({});
          }}
          error={errors.otp}
          hint="The code changes every 30 seconds. Make sure your phone's clock is set automatically."
          disabled={verifying}
          autoFocus
        />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={verifying} disabled={verifying}>
          Verify &amp; sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Lost access to your app?{" "}
        <Link href={loginHref(nextParam)} className={authLinkClass}>
          Start sign-in again
        </Link>
      </p>
    </AuthPanel>
  );
}
