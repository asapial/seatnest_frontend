import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/auth/auth-parts";
import { VerifyTotpForm } from "@/components/auth/verify-totp-form";

export const metadata: Metadata = {
  title: "Two-factor verification",
  description: "Enter the 6-digit code from your authenticator app to finish signing in to SeatNest.",
};

export default function VerifyTotpPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={1} />}>
      <VerifyTotpForm />
    </Suspense>
  );
}
