import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomDetailSkeleton, RoomDetailView } from "@/components/rooms/room-detail";

export const metadata: Metadata = {
  title: "Room details",
  description: "See photos, facilities, live seat availability and rent for this hostel room on SeatNest.",
};

async function RoomRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RoomDetailView roomId={id} />;
}

export default function RoomDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<RoomDetailSkeleton />}>
      <RoomRoute params={params} />
    </Suspense>
  );
}
