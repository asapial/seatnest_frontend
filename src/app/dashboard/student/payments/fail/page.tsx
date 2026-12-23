import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResult } from "@/components/student/payment-result";
import { FullPageLoader } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Payment failed",
  description: "Your SeatNest payment didn't go through. See your booking status and try again.",
};

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Checking your payment…" />}>
      <PaymentResult kind="fail" />
    </Suspense>
  );
}
