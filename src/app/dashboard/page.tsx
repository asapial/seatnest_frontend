import type { Metadata } from "next";
import { FullPageLoader } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardIndexPage() {
  return <FullPageLoader label="Opening your dashboard…" />;
}
