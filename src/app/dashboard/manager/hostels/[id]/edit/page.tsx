import type { Metadata } from "next";
import { Suspense } from "react";
import { HostelEditSkeleton, HostelEditView } from "@/components/manager/hostel-form";

export const metadata: Metadata = {
  title: "Edit hostel",
  description: "Update your SeatNest hostel details, rooms and seats.",
};

async function HostelEditRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HostelEditView hostelId={id} />;
}

export default function ManagerHostelEditPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<HostelEditSkeleton />}>
      <HostelEditRoute params={params} />
    </Suspense>
  );
}
