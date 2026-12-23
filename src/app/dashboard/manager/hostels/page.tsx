import type { Metadata } from "next";
import { ManagerHostels } from "@/components/manager/manager-hostels";

export const metadata: Metadata = {
  title: "Hostels",
  description: "Create and maintain your SeatNest hostels, rooms and seats.",
};

export default function ManagerHostelsPage() {
  return <ManagerHostels />;
}
