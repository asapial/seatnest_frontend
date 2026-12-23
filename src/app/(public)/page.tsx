import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "SeatNest — find your hostel seat without the group-chat chase",
  description:
    "Browse verified hostel rooms across Dhaka, hold a seat while you decide, and track every application from payment to move-in. Managers get one calm dashboard for rooms, seats and approvals.",
};

export default function HomePage() {
  return <LandingPage />;
}
