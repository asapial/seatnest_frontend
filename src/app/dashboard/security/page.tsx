import type { Metadata } from "next";
import { SecurityView } from "@/components/account/security-view";

export const metadata: Metadata = {
  title: "Security",
  description: "Change your SeatNest password and manage two-factor authentication.",
};

export default function SecurityPage() {
  return <SecurityView />;
}
