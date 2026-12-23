import type { Metadata } from "next";
import { StudentBookings } from "@/components/student/student-bookings";

export const metadata: Metadata = {
  title: "My bookings",
  description: "Pay, edit, cancel or follow every SeatNest booking you've made.",
};

export default function StudentBookingsPage() {
  return <StudentBookings />;
}
