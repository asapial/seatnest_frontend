import type { Metadata } from "next";
import { ManagerApplications } from "@/components/manager/manager-applications";

export const metadata: Metadata = {
  title: "Applications",
  description: "Review student applications for your hostels, approve or decline with a note, and mark stays completed.",
};

export default function ManagerApplicationsPage() {
  return <ManagerApplications />;
}
