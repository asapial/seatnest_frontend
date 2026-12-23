import type { Metadata } from "next";
import { Suspense } from "react";
import { PayBookingSkeleton, PayBookingView } from "@/components/student/pay-booking";

export const metadata: Metadata = {
  title: "Pay for booking",
  description: "Complete the payment for your held SeatNest seat before the countdown ends.",
};

async function PayBookingRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PayBookingView bookingId={id} />;
}

export default function StudentPayBookingPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PayBookingSkeleton />}>
      <PayBookingRoute params={params} />
    </Suspense>
  );
}
