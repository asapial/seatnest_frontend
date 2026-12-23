"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-parts";
import { useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { SmartImage } from "@/components/ui/media";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, GridSkeleton, InlineSpinner } from "@/components/ui/states";
import { getErrorMessage } from "@/lib/api/core";
import { deleteHostel, listManagerHostels } from "@/lib/api/hostels";
import { useApiData } from "@/lib/hooks";
import type { Hostel } from "@/lib/types";
import { cn, formatNumber, genderLabel } from "@/lib/utils";

const PAGE_SIZE = 6;

export function ManagerHostels() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, error, loading, refetch } = useApiData(`manager:hostels:${page}`, () =>
    listManagerHostels({ page, limit: PAGE_SIZE }),
  );
  const [deleteTarget, setDeleteTarget] = useState<Hostel | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const meta = data?.meta ?? null;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const total = meta?.total ?? items.length;
  const currentPage = Math.max(1, meta?.page ?? page);
  const rangeStart = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + items.length - 1);

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteHostel(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" was deleted.`);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
      return;
    }
    setDeleteTarget(null);
    setDeleting(false);
    if (page > 1 && items.length <= 1) setPage((previous) => Math.max(1, previous - 1));
    else refetch();
  }

  return (
    <div>
      <PageHeader
        eyebrow="Manager workspace"
        title="Hostels"
        description="Create and maintain your hostels, rooms and seats. Active hostels with free seats show up in public search."
        actions={
          <Link href="/dashboard/manager/hostels/new" className={buttonClasses({ variant: "primary", size: "md" })}>
            <Plus className="h-4 w-4" aria-hidden />
            Add hostel
          </Link>
        }
      />

      <section aria-label="Your hostels" className="mt-6">
        {loading && !data ? (
          <GridSkeleton count={4} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load your hostels"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          page > 1 ? (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="No hostels on this page"
              description="The last hostel on this page may have been deleted. Head back to the first page to see the rest of your listings."
              action={
                <Button variant="primary" onClick={() => setPage(1)}>
                  Back to first page
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<Building2 className="h-5 w-5" aria-hidden />}
              title="No hostels yet"
              description="Add your first hostel, then create its rooms and seats so students can find and book them."
              action={
                <Link
                  href="/dashboard/manager/hostels/new"
                  className={buttonClasses({ variant: "primary", size: "md" })}
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  Add your first hostel
                </Link>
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
              {items.map((hostel) => (
                <HostelCard
                  key={hostel.id || hostel.name}
                  hostel={hostel}
                  onDelete={() => {
                    setDeleteError(null);
                    setDeleteTarget(hostel);
                  }}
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
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        title={`Delete "${deleteTarget?.name ?? "this hostel"}"?`}
        description="This removes the hostel, its rooms and its seats from your workspace. Students won't be able to find or book it anymore. This can't be undone."
        confirmLabel="Delete hostel"
        tone="danger"
        loading={deleting}
        onConfirm={handleDelete}
      >
        {deleteError ? (
          <Alert tone="danger" title="We couldn't delete this hostel">
            {deleteError}
          </Alert>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}

function HostelCard({ hostel, onDelete }: { hostel: Hostel; onDelete: () => void }) {
  const editHref = `/dashboard/manager/hostels/${encodeURIComponent(hostel.id)}/edit`;
  const free = hostel.seatsAvailable;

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

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          <Link href={editHref} className={buttonClasses({ variant: "primary", size: "sm", className: "flex-1" })}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Edit &amp; rooms
          </Link>
          <Button variant="dangerOutline" size="sm" onClick={onDelete} aria-label={`Delete ${hostel.name}`}>
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Delete
          </Button>
        </div>
      </div>
    </article>
  );
}
