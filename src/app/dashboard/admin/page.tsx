import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/admin-overview";

export const metadata: Metadata = {
  title: "Admin overview",
  description: "Platform-wide users, bookings, hostels and revenue on SeatNest.",
};

export default function AdminOverviewPage() {
  return <AdminOverview />;
}
