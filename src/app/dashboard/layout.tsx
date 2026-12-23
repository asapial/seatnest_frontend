import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { FullPageLoader } from "@/components/ui/states";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<FullPageLoader className="min-h-dvh" label="Loading your dashboard…" />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
