import { Suspense, type ReactNode } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { FullPageLoader } from "@/components/ui/states";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader className="min-h-dvh" label="Loading…" />}>
      <AuthShell>{children}</AuthShell>
    </Suspense>
  );
}
