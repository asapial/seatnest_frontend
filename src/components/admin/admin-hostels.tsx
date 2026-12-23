"use client";

import { useState } from "react";
import { Building2, MapPin, Power, PowerOff, RefreshCw, UserRound } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-parts";
import { useAuth, useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { SmartImage } from "@/components/ui/media";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, GridSkeleton, InlineSpinner } from "@/components/ui/states";
import { listAdminHostels, updateAdminHostel } from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/api/core";
import { useApiData } from "@/lib/hooks";
import type { Hostel } from "@/lib/types";
import { cn, formatNumber, genderLabel } from "@/lib/utils";

const PAGE_SIZE = 6;

export function AdminHostels() {
  const toast = useToast();
  const { isDemoAdmin } = useAuth();
  const readOnly = isDemoAdmin;
  const [page, setPage] = useState(1);

  const { data, error, loading, refetch } = useApiData(`admin:hostels:${page}`, () =>
    listAdminHostels({ page, limit: PAGE_SIZE }),
  );

  const [target, setTarget] = useState<Hostel | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const meta = data?.meta ?? null;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const total = meta?.total ?? items.length;
  const currentPage = Math.max(1, meta?.page ?? page);
  const rangeStart = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + items.length - 1);

  function openDialog(hostel: Hostel) {
    if (readOnly) return;
    setDialogError(null);
    setTarget(hostel);
  }

  function closeDialog() {
    if (saving) return;
    setTarget(null);
    setDialogError(null);
  }

  async function handleToggle() {
    if (!target || saving || readOnly) return;
    const hostel = target;
    const nextActive = !hostel.isActive;
    setSaving(true);
    setDialogError(null);
    try {
      await updateAdminHostel(hostel.id, { isActive: nextActive });
    } catch (err) {
      setDialogError(getErrorMessage(err));
      setSaving(false);
      return;
    }
    toast.success(
      nextActive
        ? `"${hostel.name}" is active again and visible in public search.`
        : `"${hostel.name}" was deactivated and hidden from public search.`,
    );
    setTarget(null);
    setSaving(false);
    refetch();
  }

  const deactivating = Boolean(target?.isActive);

  return (
    <div>
      <PageHeader
        eyebrow="Admin workspace"
        title="Hostels"
        description="Every hostel on the platform. Deactivated hostels are hidden from public search and new bookings, while existing bookings are kept."
        actions={
          <Button variant="outline" size="md" onClick={refetch} disabled={loading}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
            Refresh
          </Button>
        }
      />

      {readOnly ? (
        <Alert tone="info" className="mt-5" title="Demo admin is read-only">
          You can review every hostel, but activating and deactivating is disabled for this demo account.
        </Alert>
      ) : null}

      <section aria-label="All hostels" className="mt-6">
        {loading && !data ? (
          <GridSkeleton count={4} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load hostels"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          page > 1 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="No hostels on this page"
              description="The last hostel on this page may have been removed. Head back to the first page to see the rest of the listings."
              action={
                <Button variant="primary" onClick={() => setPage(1)}>
                  Back to first page
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="No hostels on the platform yet"
              description="When managers add their hostels, they'll show up here so you can review them and activate or deactivate listings."
              action={
                <Button variant="outline" onClick={refetch}>
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Refresh
                </Button>
              }
            />
          )
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink-soft">
                Showing <span className="font-semibold text-ink">{formatNumber(rangeStart)}</span>–
                <span className="font-semibold text-ink">{formatNumber(rangeEnd)}</span> of{" "}
                <span className="font-semibold text-ink">{formatNumber(total)}</span>{" "}
                {total === 1 ? "hostel" : "hostels"}
              </p>
              {loading ? (
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <InlineSpinner />
                  Refreshing…
                </span>
              ) : null}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {items.map((hostel, index) => (
                <AdminHostelCard
                  key={hostel.id || `${hostel.name}-${index}`}
                  hostel={hostel}
                  readOnly={readOnly}
                  onToggle={() => openDialog(hostel)}
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <Pagination
                className="mt-6"
                page={Math.min(currentPage, totalPages)}
                totalPages={totalPages}
                disabled={loading}
                onPageChange={setPage}
              />
            ) : null}
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
        title={
          target
            ? `${deactivating ? "Deactivate" : "Activate"} "${target.name}"?`
            : "Update hostel?"
        }
        description={
          deactivating
            ? "Students won't see this hostel or its rooms in public search, and new bookings will be blocked. Existing bookings, payments and the rooms themselves are kept."
            : "This hostel will be listed in public search again so students can find its rooms and book free seats."
        }
        confirmLabel={deactivating ? "Deactivate hostel" : "Activate hostel"}
        tone={deactivating ? "danger" : "primary"}
        loading={saving}
        onConfirm={handleToggle}
      >
        <div className="space-y-4">
          {target ? <HostelSummary hostel={target} /> : null}
          {dialogError ? (
            <Alert tone="danger" title="We couldn't update this hostel">
              {dialogError}
            </Alert>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}

/* ── Hostel card ─────────────────────────────────────────────────────────── */

function AdminHostelCard({
  hostel,
  readOnly,
  onToggle,
}: {
  hostel: Hostel;
  readOnly: boolean;
  onToggle: () => void;
}) {
  const free = hostel.seatsAvailable;
  const readOnlyReason = readOnly ? "Demo admin is read-only." : undefined;

  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-card">
      <div className="relative">
        <SmartImage src={hostel.image} alt={hostel.name} className="h-40 w-full" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone={hostel.isActive ? "success" : "neutral"} dot>
            {hostel.isActive ? "Active" : "Inactive"}
          </Badge>
          <Badge tone="neutral">{genderLabel(hostel.gender)}</Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[11.5px] font-semibold uppercase tracking-wide text-pine">
          {hostel.area || "Area not set"}
        </p>
        <h2 className="mt-1 break-words font-display text-lg font-semibold tracking-tight text-ink">
          {hostel.name}
        </h2>
        <p className="mt-1 flex items-start gap-1.5 text-[13px] leading-snug text-ink-muted">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="line-clamp-2">{hostel.address || "No address added"}</span>
        </p>

        <p className="mt-3 flex min-w-0 items-center gap-1.5 text-[13px] text-ink-soft">
          <UserRound className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden />
          <span className="truncate font-medium">{hostel.managerName || "Manager not listed"}</span>
          {hostel.managerEmail ? (
            <span className="truncate text-ink-muted">· {hostel.managerEmail}</span>
          ) : null}
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-paper px-3 py-2.5 text-center">
          <div>
            <dt className="text-[11px] text-ink-muted">Rooms</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-ink">
              {hostel.roomsCount === null ? "—" : formatNumber(hostel.roomsCount)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-muted">Seats</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-ink">
              {hostel.seatsTotal === null ? "—" : formatNumber(hostel.seatsTotal)}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-muted">Free seats</dt>
            <dd
              className={cn(
                "mt-0.5 font-mono text-sm font-semibold tabular",
                free !== null && free > 0 ? "text-success" : "text-ink",
              )}
            >
              {free === null ? "—" : formatNumber(free)}
            </dd>
          </div>
        </dl>

        <div className="mt-auto pt-4">
          <Button
            variant={hostel.isActive ? "dangerOutline" : "primary"}
            size="md"
            className="w-full"
            disabled={readOnly || !hostel.id}
            title={readOnlyReason}
            onClick={onToggle}
          >
            {hostel.isActive ? (
              <PowerOff className="h-4 w-4" aria-hidden />
            ) : (
              <Power className="h-4 w-4" aria-hidden />
            )}
            {hostel.isActive ? "Deactivate hostel" : "Activate hostel"}
          </Button>
        </div>
      </div>
    </article>
  );
}

/* ── Summary inside the confirm dialog ───────────────────────────────────── */

function HostelSummary({ hostel }: { hostel: Hostel }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-line bg-paper px-4 py-3 text-sm">
      <div className="col-span-2 min-w-0">
        <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Hostel</dt>
        <dd className="mt-0.5 break-words font-medium text-ink">{hostel.name}</dd>
        <dd className="text-[13px] text-ink-muted">
          {[hostel.area, hostel.address].filter(Boolean).join(" · ") || "No address on file"}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Manager</dt>
        <dd className="mt-0.5 break-words font-medium text-ink">
          {hostel.managerName || "Not listed"}
        </dd>
        {hostel.managerEmail ? (
          <dd className="break-all text-[13px] text-ink-muted">{hostel.managerEmail}</dd>
        ) : null}
      </div>
      <div>
        <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Listings</dt>
        <dd className="mt-0.5 font-medium text-ink">
          {hostel.roomsCount === null ? "—" : formatNumber(hostel.roomsCount)} rooms ·{" "}
          {hostel.seatsTotal === null ? "—" : formatNumber(hostel.seatsTotal)} seats
        </dd>
      </div>
    </dl>
  );
}
