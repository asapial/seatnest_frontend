import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResult } from "@/components/student/payment-result";
import { FullPageLoader } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Payment successful",
  description: "Your SeatNest payment was received. Here's what happens next.",
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Checking your payment…" />}>
      <PaymentResult kind="success" />
    </Suspense>
  );
}
