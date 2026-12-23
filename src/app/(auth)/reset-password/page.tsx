import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your SeatNest account.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
