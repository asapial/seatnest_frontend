import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingDetailSkeleton, BookingDetailView } from "@/components/student/student-booking-detail";

export const metadata: Metadata = {
  title: "Booking details",
  description: "Follow the status of your SeatNest booking, pay, edit or cancel it.",
};

async function BookingDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookingDetailView bookingId={id} />;
}

export default function StudentBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<BookingDetailSkeleton />}>
      <BookingDetailRoute params={params} />
    </Suspense>
  );
}
