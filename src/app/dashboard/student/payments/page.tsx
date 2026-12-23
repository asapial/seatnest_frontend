import type { Metadata } from "next";
import { StudentPayments } from "@/components/student/student-payments";

export const metadata: Metadata = {
  title: "Payments",
  description: "Every payment you've made on SeatNest, with its status and refund state.",
};

export default function StudentPaymentsPage() {
  return <StudentPayments />;
}
