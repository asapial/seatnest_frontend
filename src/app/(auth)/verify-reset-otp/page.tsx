import type { Metadata } from "next";
import { VerifyResetOtpForm } from "@/components/auth/verify-reset-otp-form";

export const metadata: Metadata = {
  title: "Enter reset code",
  description: "Enter the 6-digit code we emailed you to reset your SeatNest password.",
};

export default function VerifyResetOtpPage() {
  return <VerifyResetOtpForm />;
}
