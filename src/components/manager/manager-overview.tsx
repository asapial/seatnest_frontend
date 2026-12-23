"use client";

import Link from "next/link";
import { ArrowRight, BedDouble, Building2, CheckCircle2, FileClock, Percent, Plus, Wallet } from "lucide-react";
import { DashCard, PageHeader, StatCard } from "@/components/dashboard/page-parts";
import { useAuth } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { ColumnChart, HorizontalBars, type HorizontalBarItem } from "@/components/ui/charts";
import { Avatar } from "@/components/ui/media";
import { EmptyState, ErrorState, Skeleton, StatCardsSkeleton } from "@/components/ui/states";
import { getErrorMessage } from "@/lib/api/core";
import { getManagerStats } from "@/lib/api/stats";
import { useApiData } from "@/lib/hooks";
import {
  formatBDT,
  formatCompactBDT,
  formatDateShort,
  formatNumber,
  formatPercent,
  pluralize,
} from "@/lib/utils";

export function ManagerOverview() {
  const { user } = useAuth();
  const { data, error, loading, refetch } = useApiData("manager:stats", () => getManagerStats());
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  return (
    <div>
      <PageHeader
        eyebrow="Manager workspace"
        title={`Welcome back, ${firstName}`}
        description="Occupancy, revenue and the applications waiting on you — all in one place."
        actions={
          <>
            <Link href="/dashboard/manager/hostels" className={buttonClasses({ variant: "outline", size: "md" })}>
              <Building2 className="h-4 w-4" aria-hidden />
              Manage hostels
            </Link>
            <Link href="/dashboard/manager/hostels/new" className={buttonClasses({ variant: "primary", size: "md" })}>
              <Plus className="h-4 w-4" aria-hidden />
              Add hostel
            </Link>
          </>
        }
      />

      {loading && !data ? (
        <div className="mt-6 space-y-6" aria-busy="true" aria-label="Loading manager overview">
          <StatCardsSkeleton />
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-3xl" />
            <Skeleton className="h-72 rounded-3xl" />
          </div>
          <Skeleton className="h-60 rounded-3xl" />
        </div>
      ) : error && !data ? (
        <ErrorState
          className="mt-6"
          title="We couldn't load your manager overview"
          message={getErrorMessage(error)}
          onRetry={refetch}
        />
      ) : data ? (
        <div className="mt-6 space-y-5">
          {data.pendingApprovals > 0 ? (
            <Alert
              tone="warning"
              title={`${pluralize(data.pendingApprovals, "application")} waiting for your review`}
              action={
                <Link
                  href="/dashboard/manager/applications"
                  className={buttonClasses({ variant: "accent", size: "sm" })}
                >
                  Review applications
                </Link>
              }
            >
              Students have paid and are waiting for approval. Approve or decline with a note so they know what
              happens next.
            </Alert>
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Occupancy rate"
              value={formatPercent(data.occupancyRate, 0)}
              hint={`${formatNumber(data.occupiedSeats)} of ${formatNumber(data.totalSeats)} seats occupied`}
              icon={Percent}
              tone="pine"
            />
            <StatCard
              label="Occupied seats"
              value={formatNumber(data.occupiedSeats)}
              hint={`${formatNumber(data.totalSeats)} seats across ${pluralize(data.hostels, "hostel")}`}
              icon={BedDouble}
              tone="info"
            />
            <StatCard
              label="Pending approvals"
              value={formatNumber(data.pendingApprovals)}
              hint={data.pendingApprovals > 0 ? "Waiting for your review" : "You're all caught up"}
              icon={FileClock}
              tone={data.pendingApprovals > 0 ? "marigold" : "pine"}
            />
            <StatCard
              label="Revenue"
              value={formatBDT(data.revenue)}
              hint={`This month: ${formatBDT(data.monthlyRevenue)}`}
              icon={Wallet}
              tone="marigold"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <DashCard
              title="Occupancy by hostel"
              description="Occupied seats as a share of every hostel's total seats."
            >
              <HorizontalBars
                items={data.occupancy.map<HorizontalBarItem>((item) => {
                  const percent =
                    item.total > 0
                      ? Math.min(100, Math.max(0, Math.round((item.occupied / item.total) * 100)))
                      : 0;
                  return {
                    label: item.name,
                    value: item.occupied,
                    secondary: `${formatNumber(item.occupied)}/${formatNumber(item.total)} seats · ${percent}%`,
                    percent,
                    tone: percent < 50 ? "marigold" : "pine",
                  };
                })}
                emptyLabel="No occupancy data yet. Add rooms and seats to see how full your hostels are."
              />
            </DashCard>

            <DashCard title="Revenue by month" description="Payments collected across your hostels.">
              <ColumnChart
                data={data.revenueByMonth}
                formatValue={formatCompactBDT}
                emptyLabel="No revenue recorded yet. Paid bookings will show up here by month."
              />
            </DashCard>
          </div>

          <DashCard
            title="Waiting for approval"
            description="Paid applications from students who want one of your seats."
            action={
              <Link
                href="/dashboard/manager/applications"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                All applications
              </Link>
            }
          >
            {data.pendingApprovalsList.length === 0 ? (
              <EmptyState
                compact
                icon={<CheckCircle2 className="h-5 w-5" aria-hidden />}
                title="Nothing waiting for approval"
                description="When a student pays and applies for one of your seats, their application shows up here for you to review."
                action={
                  <Link
                    href="/dashboard/manager/hostels"
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    Manage hostels
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-line/70">
                {data.pendingApprovalsList.slice(0, 4).map((booking, index) => (
                  <li
                    key={booking.id || `${booking.studentName}-${index}`}
                    className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <Avatar name={booking.studentName} size="md" />
                    <div className="min-w-[150px] flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{booking.studentName}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {booking.studentEmail || "No email on file"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">
                        {booking.hostelName} · {booking.roomName} · Seat {booking.seatLabel}
                      </p>
                    </div>
                    <div className="ml-auto flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold tabular text-ink">
                          {formatBDT(booking.totalAmount)}
                        </p>
                        <p className="text-[11.5px] text-ink-muted">
                          Applied {formatDateShort(booking.createdAt)}
                        </p>
                      </div>
                      <Link
                        href="/dashboard/manager/applications"
                        className={buttonClasses({ variant: "subtle", size: "sm" })}
                      >
                        Review
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </DashCard>
        </div>
      ) : null}
    </div>
  );
}
