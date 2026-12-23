"use client";

import { Building2, CalendarRange, RefreshCw, UsersRound, Wallet } from "lucide-react";
import { DashCard, PageHeader, StatCard } from "@/components/dashboard/page-parts";
import { Button } from "@/components/ui/button";
import { ColumnChart, SegmentedBar, type Segment } from "@/components/ui/charts";
import { ErrorState, Skeleton, StatCardsSkeleton } from "@/components/ui/states";
import { getErrorMessage } from "@/lib/api/core";
import { getAdminStats } from "@/lib/api/stats";
import { useApiData } from "@/lib/hooks";
import type { RoleCount } from "@/lib/types";
import { cn, formatBDT, formatCompactBDT, formatNumber } from "@/lib/utils";

function roleSegment(row: RoleCount): Segment {
  const key = row.role.toUpperCase();
  const barClassName = key.includes("ADMIN")
    ? "bg-brick"
    : key.includes("MANAGER")
      ? "bg-marigold-deep"
      : "bg-pine";
  return {
    label: row.role,
    value: row.count,
    barClassName,
    dotClassName: barClassName,
  };
}

export function AdminOverview() {
  const { data, error, loading, refetch } = useApiData("admin:stats", () => getAdminStats());

  const roleSegments = (data?.usersByRole ?? []).map(roleSegment);
  const roleTotal = roleSegments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Admin workspace"
        title="Platform overview"
        description="How SeatNest is doing platform-wide — users, bookings, hostels and the money moving through it."
        actions={
          <Button variant="outline" size="md" onClick={refetch} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
            Refresh
          </Button>
        }
      />

      {loading && !data ? (
        <div className="mt-6 space-y-5" aria-busy="true" aria-label="Loading platform overview">
          <StatCardsSkeleton />
          <div className="grid gap-5 lg:grid-cols-5">
            <Skeleton className="h-72 rounded-3xl lg:col-span-2" />
            <Skeleton className="h-72 rounded-3xl lg:col-span-3" />
          </div>
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      ) : error && !data ? (
        <ErrorState
          className="mt-6"
          title="We couldn't load platform stats"
          message={getErrorMessage(error)}
          onRetry={refetch}
        />
      ) : data ? (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatCard
              label="Total users"
              value={formatNumber(data.totalUsers)}
              hint="Across every role on SeatNest"
              icon={UsersRound}
              tone="pine"
            />
            <StatCard
              label="Total bookings"
              value={formatNumber(data.totalBookings)}
              hint="Applications, active stays and closed bookings"
              icon={CalendarRange}
              tone="info"
            />
            <StatCard
              label="Revenue"
              value={formatBDT(data.revenue)}
              hint="Collected across all hostels"
              icon={Wallet}
              tone="marigold"
            />
            <StatCard
              label="Hostels"
              value={data.totalHostels === null ? "—" : formatNumber(data.totalHostels)}
              hint={data.totalHostels === null ? "Not reported by the server" : "Listed on the platform"}
              icon={Building2}
              tone="pine"
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-5">
            <DashCard
              className="lg:col-span-2"
              title="Users by role"
              description="How accounts are split across the platform."
            >
              {roleTotal > 0 ? (
                <SegmentedBar segments={roleSegments} formatValue={formatNumber} />
              ) : (
                <p className="rounded-2xl border border-dashed border-line-strong bg-paper/60 px-4 py-8 text-center text-sm text-ink-muted">
                  No role breakdown yet. Once people sign up, their roles will be charted here.
                </p>
              )}
            </DashCard>

            <DashCard
              className="lg:col-span-3"
              title="Bookings by status"
              description="Every application and stay grouped by where it stands."
            >
              <ColumnChart
                data={data.bookingChart}
                formatValue={formatNumber}
                emptyLabel="No bookings recorded yet. Once students start applying for seats, their statuses will show up here."
              />
            </DashCard>
          </div>

          <DashCard
            title="Revenue by month"
            description={`Collected payments across the platform — ${formatBDT(data.revenue)} in total.`}
          >
            <ColumnChart
              data={data.revenueByMonth}
              formatValue={formatCompactBDT}
              emptyLabel="No revenue recorded yet. Paid bookings will be charted here by month."
            />
          </DashCard>
        </div>
      ) : null}
    </div>
  );
}
