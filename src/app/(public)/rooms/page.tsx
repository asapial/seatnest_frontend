import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomsExplorer, RoomsExplorerSkeleton } from "@/components/rooms/rooms-explorer";

export const metadata: Metadata = {
  title: "Browse rooms",
  description:
    "Search verified hostel rooms across Dhaka by area, gender, rent and AC. Compare free seats and apply in minutes on SeatNest.",
};

export default function RoomsPage() {
  return (
    <Suspense fallback={<RoomsExplorerSkeleton />}>
      <RoomsExplorer />
    </Suspense>
  );
}
