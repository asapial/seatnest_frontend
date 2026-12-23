import type { Metadata } from "next";
import { AdminUsers } from "@/components/admin/admin-users";

export const metadata: Metadata = {
  title: "Users",
  description: "Search SeatNest accounts, change roles and block or unblock users.",
};

export default function AdminUsersPage() {
  return <AdminUsers />;
}
