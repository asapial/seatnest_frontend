"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  FileText,
  Info,
  RefreshCw,
  Search,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Countdown } from "@/components/ui/countdown";
import { EmptyState, ErrorState, Skeleton, SkeletonText } from "@/components/ui/states";
import { BackLink, DashCard, DetailItem, PageHeader } from "@/components/dashboard/page-parts";
import { ResultPanel } from "@/components/dashboard/result-panel";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/dashboard/booking-bits";
import { useToast } from "@/components/providers";
import { confirmPaymentIntent, getBooking, getBookingPermissions, initiatePayment } from "@/lib/api/bookings";
import { useApiData } from "@/lib/hooks";
import { ApiError, getErrorMessage } from "@/lib/api/core";
import { bookingStatusDescription } from "@/lib/status";
import { formatBDT, formatDate, formatMonths } from "@/lib/utils";

const HOW_IT_WORKS = [
  'Choose "Pay securely" to open our payment partner\'s checkout.',
  "Complete the payment with your preferred method before the hold countdown ends.",
  'Once payment is confirmed, your booking moves to "Awaiting approval" while the hostel manager reviews it.',
];

export function PayBookingView({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data: booking, error, loading, refetch } = useApiData(`student:booking:${bookingId}`, () =>
    getBooking(bookingId),
  );

  const [initiating, setInitiating] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [stripeSession, setStripeSession] = useState<{
    clientSecret: string;
    paymentIntentId: string;
    publishableKey: string;
  } | null>(null);

  const stripePromise = useMemo(
    () => (stripeSession ? loadStripe(stripeSession.publishableKey) : null),
    [stripeSession],
  );

  async function handlePay(id: string) {
    if (initiating) return;
    setPayError(null);
    setInitiating(true);
    try {
      const result = await initiatePayment(id);
      if (result.mode === "stripe" && result.clientSecret && result.paymentIntentId) {
        const key = result.publishableKey || process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
        if (!key) {
          throw new Error("Stripe publishable key is missing. Set NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY.");
        }
        setStripeSession({
          clientSecret: result.clientSecret,
          paymentIntentId: result.paymentIntentId,
          publishableKey: key,
        });
        setInitiating(false);
        return;
      }
      if (result.url) {
        // Full navigation: hosted checkout pages and external gateways can't run inside the app router.
        window.location.assign(result.url);
        return;
      }
      toast.success("Payment started. We'll show the latest status next.");
      router.push(`/dashboard/student/payments/success?bookingId=${encodeURIComponent(id)}`);
    } catch (startError) {
      setInitiating(false);
      setPayError(getErrorMessage(startError));
    }
  }

  if (loading && !booking) return <PayBookingSkeleton />;

  const detailHref = `/dashboard/student/bookings/${encodeURIComponent(bookingId)}`;

  if (!booking) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div>
        <BackLink href="/dashboard/student/bookings">Back to my bookings</BackLink>
        <div className="mt-5">
          {notFound ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" aria-hidden />}
              title="We couldn't find this booking"
              description="It may have been deleted, or the payment link is out of date. Open your bookings to see what's waiting."
              action={
                <Link
                  href="/dashboard/student/bookings"
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  View my bookings
                </Link>
              }
            />
          ) : (
            <ErrorState
              title="We couldn't load this booking"
              message={getErrorMessage(error)}
              onRetry={refetch}
            />
          )}
        </div>
      </div>
    );
  }

  const permissions = getBookingPermissions(booking);
  const holdAt = booking.holdExpiresAt;
  const note = booking.note?.trim();

  let body: ReactNode;

  if (permissions.canPay) {
    body = (
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <DashCard
            title="Booking summary"
            description="Check these details before you pay. Your seat stays held until the countdown ends."
            action={<BookingStatusBadge booking={booking} />}
          >
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <DetailItem label="Hostel">{booking.hostelName}</DetailItem>
              <DetailItem label="Room">{booking.roomName}</DetailItem>
              <DetailItem label="Seat">
                <span className="font-mono text-[13px]">{booking.seatLabel}</span>
              </DetailItem>
              <DetailItem label="Move-in date">{formatDate(booking.startDate)}</DetailItem>
              <DetailItem label="Stay length">{formatMonths(booking.months)}</DetailItem>
              <DetailItem label="Monthly rent">
                <span className="font-mono tabular">{formatBDT(booking.monthlyRent)}</span>
              </DetailItem>
            </dl>
          </DashCard>

          <DashCard title="How payment works">
            <ol className="space-y-3">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-mist font-mono text-[11px] font-semibold text-pine">
                    {index + 1}
                  </span>
                  <span className="min-w-0 pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-2xl border border-line bg-paper px-4 py-3 text-[13px] leading-relaxed text-ink-muted">
              If you close or cancel checkout without paying, nothing is charged — and your seat stays held until the
              countdown ends.
            </p>
          </DashCard>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <section
            aria-label="Payment"
            className="rounded-3xl border border-line bg-card p-5 shadow-lift sm:p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Amount due</p>
            <p className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">
              {formatBDT(booking.totalAmount)}
            </p>
            <p className="mt-1 text-[13px] text-ink-muted">
              {formatBDT(booking.monthlyRent)} × {formatMonths(booking.months)}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-marigold-deep/30 bg-warning-soft/70 px-3.5 py-3 text-sm">
              <Clock3 className="h-4 w-4 shrink-0 text-warning" aria-hidden />
              {holdAt ? (
                <>
                  <span className="font-medium text-ink-soft">Hold ends in</span>
                  <Countdown expiresAt={holdAt} onExpire={refetch} className="text-base text-warning" />
                </>
              ) : (
                <span className="font-medium text-ink-soft">Pay before the hold ends</span>
              )}
            </div>

            {payError ? (
              <Alert tone="danger" title="Payment couldn't start" className="mt-4">
                {payError}
              </Alert>
            ) : null}

            {stripeSession && stripePromise ? (
              <div className="mt-4">
                <Elements stripe={stripePromise} options={{ clientSecret: stripeSession.clientSecret }}>
                  <StripePaymentForm
                    bookingId={booking.id || bookingId}
                    paymentIntentId={stripeSession.paymentIntentId}
                    amountLabel={formatBDT(booking.totalAmount)}
                  />
                </Elements>
              </div>
            ) : (
              <Button
                variant="accent"
                size="lg"
                className="mt-4 w-full"
                loading={initiating}
                disabled={initiating}
                onClick={() => {
                  void handlePay(booking.id || bookingId);
                }}
              >
                {initiating ? (
                  "Opening secure checkout…"
                ) : (
                  <>
                    Pay {formatBDT(booking.totalAmount)} securely
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </>
                )}
              </Button>
            )}
            <p className="mt-3 text-center text-xs leading-relaxed text-ink-muted">
              You&apos;ll be taken to our payment partner to finish paying. SeatNest never stores your card details.
            </p>
            <Link
              href={detailHref}
              className={buttonClasses({ variant: "ghost", size: "sm", className: "mt-2 w-full" })}
            >
              Back to booking details
            </Link>
          </section>
        </aside>
      </div>
    );
  } else if (permissions.holdExpired) {
    body = (
      <ResultPanel
        className="mt-6"
        tone="warning"
        icon={<Clock3 className="h-6 w-6" aria-hidden />}
        eyebrow="Hold expired"
        title="This hold has ended"
        description="The payment window closed before payment was confirmed, so the seat may have been released for other students. Refresh to check the latest status — if the seat is still free you can book it again."
        actions={
          <>
            <Button variant="primary" loading={loading} onClick={refetch}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Refresh status
            </Button>
            <Link href="/rooms" className={buttonClasses({ variant: "outline", size: "md" })}>
              <Search className="h-4 w-4" aria-hidden />
              Find another room
            </Link>
          </>
        }
        footer={
          <p className="text-center text-sm text-ink-muted">
            <Link href={detailHref} className="font-medium text-pine underline-offset-2 hover:underline">
              Open booking details
            </Link>
          </p>
        }
      />
    );
  } else if (permissions.isAwaitingApproval || permissions.isApproved || booking.status === "COMPLETED") {
    body = (
      <ResultPanel
        className="mt-6"
        tone="success"
        icon={<BadgeCheck className="h-6 w-6" aria-hidden />}
        eyebrow="Already paid"
        title="This booking is already paid"
        description={bookingStatusDescription(booking)}
        actions={
          <>
            <Link href={detailHref} className={buttonClasses({ variant: "primary", size: "md" })}>
              View booking
            </Link>
            <Link
              href="/dashboard/student/payments"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              Payment history
            </Link>
          </>
        }
      >
        <dl className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Amount</dt>
            <dd className="font-mono font-semibold tabular text-ink">{formatBDT(booking.totalAmount)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-xs text-ink-muted">Status</dt>
            <dd className="mt-0.5 flex flex-wrap justify-end gap-1.5">
              <BookingStatusBadge booking={booking} />
              <PaymentStatusBadge status={booking.paymentStatus} />
            </dd>
          </div>
        </dl>
      </ResultPanel>
    );
  } else if (permissions.isTerminal) {
    const title =
      booking.status === "REJECTED"
        ? "This application wasn't approved"
        : booking.status === "CANCELLED"
          ? "This booking was cancelled"
          : booking.status === "EXPIRED"
            ? "This hold has expired"
            : "This booking can't be paid";
    body = (
      <ResultPanel
        className="mt-6"
        tone={booking.status === "REJECTED" ? "danger" : "neutral"}
        icon={<Info className="h-6 w-6" aria-hidden />}
        eyebrow="Booking closed"
        title={title}
        description={bookingStatusDescription(booking)}
        actions={
          <>
            <Link href={detailHref} className={buttonClasses({ variant: "primary", size: "md" })}>
              View booking
            </Link>
            <Link href="/rooms" className={buttonClasses({ variant: "outline", size: "md" })}>
              <Search className="h-4 w-4" aria-hidden />
              Browse rooms
            </Link>
          </>
        }
      >
        {note ? (
          <div className="rounded-2xl border border-line bg-paper px-4 py-3 text-sm leading-relaxed text-ink-soft">
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">
              Note from the manager
            </p>
            <p className="mt-1 whitespace-pre-line">{note}</p>
          </div>
        ) : undefined}
      </ResultPanel>
    );
  } else {
    body = (
      <ResultPanel
        className="mt-6"
        tone="info"
        icon={<RefreshCw className="h-6 w-6" aria-hidden />}
        eyebrow="Nothing to pay right now"
        title="We're checking your payment status"
        description={bookingStatusDescription(booking)}
        actions={
          <>
            <Button variant="primary" loading={loading} onClick={refetch}>
              Refresh status
            </Button>
            <Link href={detailHref} className={buttonClasses({ variant: "outline", size: "md" })}>
              View booking
            </Link>
          </>
        }
      />
    );
  }

  return (
    <div>
      <BackLink href={detailHref}>Back to booking</BackLink>
      <div className="mt-4">
        <PageHeader
          eyebrow="Secure checkout"
          title="Pay for your seat"
          description="Complete payment before the hold countdown ends to keep this seat. Your booking updates as soon as the payment is confirmed."
        />
      </div>
      {body}
    </div>
  );
}

export function PayBookingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading checkout">
      <Skeleton className="h-4 w-32" />
      <div className="mt-4 space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
            <Skeleton className="h-5 w-40" />
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-card p-5 shadow-card sm:p-6">
            <Skeleton className="h-5 w-36" />
            <SkeletonText lines={4} className="mt-4" />
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-card p-5 shadow-lift sm:p-6">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-2 h-9 w-36" />
          <Skeleton className="mt-4 h-12 w-full rounded-2xl" />
          <Skeleton className="mt-4 h-12 w-full rounded-full" />
          <Skeleton className="mt-3 h-3.5 w-full" />
          <Skeleton className="mt-2 h-3.5 w-4/5" />
        </div>
      </div>
    </div>
  );
}

function StripePaymentForm({
  bookingId,
  paymentIntentId,
  amountLabel,
}: {
  bookingId: string;
  paymentIntentId: string;
  amountLabel: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const router = useRouter();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements || submitting) return;
    setError(null);
    setSubmitting(true);

    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });

    if (confirmError) {
      setError(confirmError.message ?? "Payment could not be completed.");
      setSubmitting(false);
      return;
    }

    const intentId = paymentIntent?.id || paymentIntentId;
    try {
      await confirmPaymentIntent(bookingId, intentId);
      toast.success("Payment confirmed.");
      router.push(`/dashboard/student/payments/success?bookingId=${encodeURIComponent(bookingId)}`);
    } catch (verifyError) {
      setError(getErrorMessage(verifyError));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="rounded-2xl border border-line bg-paper p-3">
        <PaymentElement />
      </div>
      {error ? (
        <Alert tone="danger" title="Card payment failed">
          {error}
        </Alert>
      ) : null}
      <Button type="submit" variant="accent" size="lg" className="w-full" loading={submitting} disabled={!stripe || submitting}>
        {submitting ? "Confirming payment…" : `Confirm ${amountLabel}`}
      </Button>
    </form>
  );
}
