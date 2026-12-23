import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/auth/auth-parts";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";

export const metadata: Metadata = {
  title: "Verify email",
  description: "Enter the 6-digit code we emailed you to activate your SeatNest account.",
};

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={1} />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
