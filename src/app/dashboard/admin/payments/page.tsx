import type { Metadata } from "next";
import { AdminPayments } from "@/components/admin/admin-payments";

export const metadata: Metadata = {
  title: "Payments",
  description: "Review SeatNest payments and mark manual refunds as done.",
};

export default function AdminPaymentsPage() {
  return <AdminPayments />;
}
