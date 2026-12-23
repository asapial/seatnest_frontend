import type { Metadata } from "next";
import { HostelNewView } from "@/components/manager/hostel-form";

export const metadata: Metadata = {
  title: "Add hostel",
  description: "Create a new SeatNest hostel, then add its rooms and seats.",
};

export default function ManagerHostelNewPage() {
  return <HostelNewView />;
}
