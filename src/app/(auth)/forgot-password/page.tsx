import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a 6-digit reset code for your SeatNest account.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
