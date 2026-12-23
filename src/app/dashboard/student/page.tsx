import type { Metadata } from "next";
import { StudentOverview } from "@/components/student/student-overview";

export const metadata: Metadata = {
  title: "Student overview",
  description: "Your active seat, hold countdown, bookings and payments at a glance.",
};

export default function StudentOverviewPage() {
  return <StudentOverview />;
}
