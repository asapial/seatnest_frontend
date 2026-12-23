import type { Metadata } from "next";
import { ManagerOverview } from "@/components/manager/manager-overview";

export const metadata: Metadata = {
  title: "Manager overview",
  description: "Occupancy, revenue and student applications across your SeatNest hostels.",
};

export default function ManagerOverviewPage() {
  return <ManagerOverview />;
}
