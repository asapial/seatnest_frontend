"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useResetPassword } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { verifyResetOtp } from "@/lib/api/auth";
import { otpSchema, validate } from "@/lib/validation";
import { AuthFormSkeleton, AuthHeader, AuthPanel, OtpField, authLinkClass } from "./auth-parts";
import { applyFormError } from "./form-errors";

export function VerifyResetOtpForm() {
  const router = useRouter();
  const { email, message, verifyOtp, clearReset } = useResetPassword();

  const [otp, setOtp] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Reloading this page loses the in-memory reset state; start over safely.
  useEffect(() => {
    if (!email) router.replace("/forgot-password");
  }, [email, router]);

  if (!email) return <AuthFormSkeleton fields={1} />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (verifying || !email) return;
    setFormError(null);
    const result = validate(otpSchema, { otp });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setVerifying(true);
    try {
      await verifyResetOtp(email, result.data.otp);
      verifyOtp(result.data.otp);
      router.push("/reset-password");
    } catch (error) {
      setVerifying(false);
      applyFormError(error, { knownFields: ["otp"], aliases: { code: "otp", token: "otp" }, setErrors, setFormError });
    }
  }

  function startOver() {
    clearReset();
    router.push("/forgot-password");
  }

  return (
    <AuthPanel>
      <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-mist text-pine">
        <ShieldCheck className="h-6 w-6" aria-hidden />
      </div>
      <AuthHeader
        eyebrow="Check your inbox"
        title="Enter your reset code"
        description={
          <>
            {message} Enter the 6-digit code we sent to{" "}
            <span className="font-semibold text-ink">{email}</span>.
          </>
        }
      />

      {formError ? (
        <Alert tone="danger" className="mb-5" title="That code didn't work">
          {formError}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <OtpField
          label="Reset code"
          value={otp}
          onChange={(value) => {
            setOtp(value);
            if (errors.otp) setErrors({});
          }}
          error={errors.otp}
          hint="The code is valid for a short time and can only be used once."
          disabled={verifying}
          autoFocus
        />
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={verifying} disabled={verifying}>
          Verify code
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Wrong email or code expired?{" "}
        <button type="button" onClick={startOver} className={authLinkClass}>
          Start over
        </button>
      </p>
    </AuthPanel>
  );
}
