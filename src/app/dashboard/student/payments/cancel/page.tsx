import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResult } from "@/components/student/payment-result";
import { FullPageLoader } from "@/components/ui/states";

export const metadata: Metadata = {
  title: "Payment cancelled",
  description: "You left the SeatNest payment page before paying. Your hold may still be active.",
};

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Checking your payment…" />}>
      <PaymentResult kind="cancel" />
    </Suspense>
  );
}
