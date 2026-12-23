import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthErrorView } from "@/components/auth/auth-error-view";
import { FullPageLoader } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Couldn't sign you in",
  description: "Something interrupted the sign-in flow. Try again or use your email and password.",
};

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Loading…" />}>
      <AuthErrorView />
    </Suspense>
  );
}
