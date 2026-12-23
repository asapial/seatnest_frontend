import type { Metadata } from "next";
import { ProfileView } from "@/components/account/profile-view";

export const metadata: Metadata = {
  title: "Profile",
  description: "Update your SeatNest name, photo, gender and contact number.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
