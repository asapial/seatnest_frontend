import type { Metadata } from "next";
import { AdminHostels } from "@/components/admin/admin-hostels";

export const metadata: Metadata = {
  title: "Hostels",
  description: "Review every hostel on SeatNest and activate or deactivate listings.",
};

export default function AdminHostelsPage() {
  return <AdminHostels />;
}
