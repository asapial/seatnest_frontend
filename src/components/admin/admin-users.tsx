"use client";

import { useState } from "react";
import { Ban, RefreshCw, Search, SearchX, UserCheck, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-parts";
import { useAuth, useToast } from "@/components/providers";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { SelectField, TextField } from "@/components/ui/field";
import { Avatar } from "@/components/ui/media";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, InlineSpinner, RowsSkeleton } from "@/components/ui/states";
import { listAdminUsers, updateAdminUser } from "@/lib/api/admin";
import { getErrorMessage } from "@/lib/api/core";
import { useApiData, useDebouncedValue } from "@/lib/hooks";
import { roleLabel } from "@/lib/identity";
import type { AdminUser, Role } from "@/lib/types";
import { formatDate, formatNumber } from "@/lib/utils";

const PAGE_SIZE = 8;
const ROLE_OPTIONS: Role[] = ["STUDENT", "MANAGER", "ADMIN"];
const ROLE_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "All roles" },
  { value: "STUDENT", label: "Students" },
  { value: "MANAGER", label: "Managers" },
  { value: "ADMIN", label: "Admins" },
];
const STATUS_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "BLOCKED", label: "Blocked" },
];

type UserAction =
  | { kind: "role"; target: AdminUser; nextRole: Role }
  | { kind: "block"; target: AdminUser; nextActive: boolean };

function roleChangeDescription(name: string, nextRole: Role): string {
  switch (nextRole) {
    case "ADMIN":
      return `${name} will get full admin access: managing users, hostels and payments. Only give this to people you trust.`;
    case "MANAGER":
      return `${name} will get the manager workspace to list hostels, rooms and seats and review student applications.`;
    default:
      return `${name} will use the student workspace to browse rooms and book seats. Manager tools and admin pages will no longer be available to them.`;
  }
}

function roleConfirmLabel(nextRole: Role): string {
  switch (nextRole) {
    case "ADMIN":
      return "Make admin";
    case "MANAGER":
      return "Make manager";
    default:
      return "Make student";
  }
}

/* ── Page ────────────────────────────────────────────────────────────────── */

export function AdminUsers() {
  const toast = useToast();
  const { user: me, isDemoAdmin } = useAuth();
  const readOnly = isDemoAdmin;

  const [searchText, setSearchText] = useState("");
  const debouncedSearch = useDebouncedValue(searchText.trim(), 400);
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const filterKey = `${debouncedSearch}|${role}|${status}`;
  const [knownFilter, setKnownFilter] = useState(filterKey);

  // Any change to the effective filters (typed search, role, status) sends the
  // list back to page 1 before the next request goes out.
  if (knownFilter !== filterKey) {
    setKnownFilter(filterKey);
    setPage(1);
  }

  const { data, error, loading, refetch } = useApiData(`admin:users:${filterKey}|${page}`, () =>
    listAdminUsers({
      search: debouncedSearch || undefined,
      role: role || undefined,
      status: status || undefined,
      page,
      limit: PAGE_SIZE,
    }),
  );

  const [action, setAction] = useState<UserAction | null>(null);
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const items = data?.items ?? [];
  const meta = data?.meta ?? null;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const total = meta?.total ?? items.length;
  const currentPage = Math.max(1, meta?.page ?? page);
  const rangeStart = total > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const rangeEnd = Math.min(total, rangeStart + items.length - 1);
  const searchPending = searchText.trim() !== debouncedSearch;
  const hasFilters = searchText.trim() !== "" || role !== "" || status !== "";

  function clearFilters() {
    setSearchText("");
    setRole("");
    setStatus("");
  }

  function roleLockReason(user: AdminUser): string | null {
    if (readOnly) return "Demo admin is read-only — roles and access can't be changed here.";
    if (me && user.id === me.id) return "You can't change your own role.";
    if (!user.id) return "This user has no ID, so it can't be updated.";
    return null;
  }

  function blockLockReason(user: AdminUser): string | null {
    if (readOnly) return "Demo admin is read-only — roles and access can't be changed here.";
    if (me && user.id === me.id) return "You can't block your own account.";
    if (!user.id) return "This user has no ID, so it can't be updated.";
    return null;
  }

  function requestRole(user: AdminUser, nextRole: Role) {
    if (nextRole === user.role || roleLockReason(user)) return;
    setActionError(null);
    setAction({ kind: "role", target: user, nextRole });
  }

  function requestActive(user: AdminUser, nextActive: boolean) {
    if (blockLockReason(user)) return;
    setActionError(null);
    setAction({ kind: "block", target: user, nextActive });
  }

  function closeAction() {
    if (acting) return;
    setAction(null);
    setActionError(null);
  }

  function refreshAfterChange(removedFromFilter: boolean) {
    if (removedFromFilter && page > 1 && items.length <= 1) setPage(page - 1);
    else refetch();
  }

  async function confirmAction() {
    if (!action || acting) return;
    const target = action.target;
    // Defensive re-check: never mutate a missing account, the signed-in
    // account, or anything while the demo admin lock is active.
    if (!target.id || target.id === me?.id || readOnly) {
      setAction(null);
      setActionError(null);
      return;
    }

    setActing(true);
    setActionError(null);
    try {
      if (action.kind === "role") {
        await updateAdminUser(target.id, { role: action.nextRole });
        const label = roleLabel(action.nextRole);
        toast.success(
          `${target.name} is now ${label === "Admin" ? "an admin" : `a ${label.toLowerCase()}`}.`,
        );
      } else {
        await updateAdminUser(target.id, { isActive: action.nextActive });
        toast.success(
          action.nextActive
            ? `${target.name} was unblocked and can sign in again.`
            : `${target.name} was blocked and can no longer sign in.`,
        );
      }
    } catch (err) {
      setActionError(getErrorMessage(err));
      setActing(false);
      return;
    }

    const removedFromFilter =
      action.kind === "role" ? role !== "" && action.nextRole !== role : status !== "";
    setAction(null);
    setActing(false);
    refreshAfterChange(removedFromFilter);
  }

  let dialogTitle = "";
  let dialogDescription = "";
  let dialogConfirmLabel = "Confirm";
  let dialogTone: "danger" | "primary" = "primary";
  if (action) {
    const name = action.target.name || "this user";
    if (action.kind === "role") {
      dialogTitle = `Change ${name}'s role?`;
      dialogDescription = roleChangeDescription(name, action.nextRole);
      dialogConfirmLabel = roleConfirmLabel(action.nextRole);
      dialogTone = "primary";
    } else {
      dialogTitle = action.nextActive ? `Unblock ${name}?` : `Block ${name}?`;
      dialogDescription = action.nextActive
        ? "They'll be able to sign in again and use their account as usual. Their bookings, payments and hostels were kept while blocked."
        : "They'll be signed out on their next request and can't sign back in until you unblock them. Their bookings, payments and hostels are kept.";
      dialogConfirmLabel = action.nextActive ? "Unblock user" : "Block user";
      dialogTone = action.nextActive ? "primary" : "danger";
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin workspace"
        title="Users"
        description="Search every account on SeatNest, change roles and block or unblock people. You can never change your own role or block your own account."
      />

      {readOnly ? (
        <Alert tone="info" className="mt-5" title="Demo admin is read-only">
          You can browse and search users, but changing roles and blocking accounts is disabled for this demo
          account.
        </Alert>
      ) : null}

      <div className="mt-6 rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <TextField
            containerClassName="sm:col-span-2 lg:col-span-1"
            label="Search users"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search by name or email"
            leading={<Search aria-hidden />}
            maxLength={120}
          />
          <SelectField
            label="Role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            {ROLE_FILTER_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs leading-relaxed text-ink-muted">
            The list updates as you type and when you change role or status.
          </p>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      <section aria-label="Users" className="mt-5">
        {loading && !data ? (
          <RowsSkeleton rows={5} />
        ) : error && !data ? (
          <ErrorState
            title="We couldn't load users"
            message={getErrorMessage(error)}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          page > 1 ? (
            <EmptyState
              icon={<UsersRound className="h-5 w-5" aria-hidden />}
              title="No users on this page"
              description="The list may have shrunk since you opened this page. Head back to the first page to see the current users."
              action={
                <Button variant="primary" onClick={() => setPage(1)}>
                  Back to first page
                </Button>
              }
            />
          ) : hasFilters ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" aria-hidden />}
              title="No users match these filters"
              description="Try a different name, email, role or status — or clear the filters to see everyone."
              action={
                <Button variant="primary" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<UsersRound className="h-5 w-5" aria-hidden />}
              title="No users yet"
              description="Once students, managers and admins sign up, their accounts will show up here for you to manage."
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
                {total === 1 ? "user" : "users"}
              </p>
              {loading || searchPending ? (
                <span className="inline-flex items-center gap-2 text-[13px] text-ink-muted">
                  <InlineSpinner />
                  {searchPending ? "Searching…" : "Refreshing…"}
                </span>
              ) : null}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-3xl border border-line bg-card shadow-card md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-paper text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        User
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Role
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Joined
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {items.map((user, index) => {
                      const isSelf = Boolean(me && user.id === me.id);
                      const roleReason = roleLockReason(user);
                      const blockReason = blockLockReason(user);
                      return (
                        <tr key={user.id || `${user.email}-${index}`} className="align-middle">
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar name={user.name} src={user.image} size="sm" />
                              <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                                  <span className="break-words">{user.name}</span>
                                  {isSelf ? <Badge tone="info">You</Badge> : null}
                                </p>
                                <p className="break-all text-[13px] text-ink-muted">
                                  {user.email || "No email on file"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <RoleSelect
                              user={user}
                              label={`Role for ${user.name}`}
                              lockedReason={roleReason}
                              onChange={(next) => requestRole(user, next)}
                            />
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge tone={user.isActive ? "success" : "danger"} dot>
                              {user.isActive ? "Active" : "Blocked"}
                            </Badge>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5 text-[13px] text-ink-muted">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <AccessButton
                              user={user}
                              lockedReason={blockReason}
                              onToggle={() => requestActive(user, !user.isActive)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {items.map((user, index) => {
                const isSelf = Boolean(me && user.id === me.id);
                const roleReason = roleLockReason(user);
                const blockReason = blockLockReason(user);
                return (
                  <article
                    key={user.id || `${user.email}-${index}`}
                    className="rounded-3xl border border-line bg-card p-4 shadow-card"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar name={user.name} src={user.image} size="md" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                          <span className="break-words">{user.name}</span>
                          {isSelf ? <Badge tone="info">You</Badge> : null}
                        </p>
                        <p className="break-all text-[13px] text-ink-muted">
                          {user.email || "No email on file"}
                        </p>
                      </div>
                      <Badge tone={user.isActive ? "success" : "danger"} dot>
                        {user.isActive ? "Active" : "Blocked"}
                      </Badge>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <SelectField
                        label="Role"
                        aria-label={`Role for ${user.name}`}
                        value={user.role}
                        onChange={(event) => requestRole(user, event.target.value as Role)}
                        disabled={Boolean(roleReason)}
                        title={roleReason ?? undefined}
                      >
                        {ROLE_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {roleLabel(option)}
                          </option>
                        ))}
                      </SelectField>
                      <div className="flex flex-col">
                        <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">Access</span>
                        <AccessButton
                          user={user}
                          lockedReason={blockReason}
                          onToggle={() => requestActive(user, !user.isActive)}
                          className="w-full"
                        />
                        <p className="mt-1.5 text-[12.5px] text-ink-muted">
                          Joined {formatDate(user.createdAt)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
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
        open={Boolean(action)}
        onOpenChange={(open) => {
          if (!open) closeAction();
        }}
        title={dialogTitle}
        description={dialogDescription}
        confirmLabel={dialogConfirmLabel}
        tone={dialogTone}
        loading={acting}
        onConfirm={confirmAction}
      >
        <div className="space-y-4">
          {action ? <UserSummary user={action.target} /> : null}
          {actionError ? (
            <Alert tone="danger" title="We couldn't update this user">
              {actionError}
            </Alert>
          ) : null}
        </div>
      </ConfirmDialog>
    </div>
  );
}

/* ── Shared bits ─────────────────────────────────────────────────────────── */

function RoleSelect({
  user,
  label,
  lockedReason,
  onChange,
}: {
  user: AdminUser;
  label: string;
  lockedReason: string | null;
  onChange: (next: Role) => void;
}) {
  return (
    <SelectField
      aria-label={label}
      value={user.role}
      onChange={(event) => onChange(event.target.value as Role)}
      disabled={Boolean(lockedReason)}
      title={lockedReason ?? undefined}
    >
      {ROLE_OPTIONS.map((option) => (
        <option key={option} value={option}>
          {roleLabel(option)}
        </option>
      ))}
    </SelectField>
  );
}

function AccessButton({
  user,
  lockedReason,
  onToggle,
  className,
}: {
  user: AdminUser;
  lockedReason: string | null;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <Button
      variant={user.isActive ? "dangerOutline" : "outline"}
      size="sm"
      onClick={onToggle}
      disabled={Boolean(lockedReason)}
      title={lockedReason ?? undefined}
      aria-label={user.isActive ? `Block ${user.name}` : `Unblock ${user.name}`}
      className={className}
    >
      {user.isActive ? (
        <Ban className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <UserCheck className="h-3.5 w-3.5" aria-hidden />
      )}
      {user.isActive ? "Block" : "Unblock"}
    </Button>
  );
}

function UserSummary({ user }: { user: AdminUser }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-line bg-paper px-4 py-3 text-sm">
      <div className="col-span-2 min-w-0">
        <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">User</dt>
        <dd className="mt-0.5 break-words font-medium text-ink">{user.name}</dd>
        <dd className="break-all text-[13px] text-ink-muted">{user.email || "No email on file"}</dd>
      </div>
      <div>
        <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Current role</dt>
        <dd className="mt-0.5 font-medium text-ink">{roleLabel(user.role)}</dd>
      </div>
      <div>
        <dt className="text-[11.5px] font-semibold uppercase tracking-wide text-ink-muted">Status</dt>
        <dd className="mt-0.5 font-medium text-ink">{user.isActive ? "Active" : "Blocked"}</dd>
      </div>
    </dl>
  );
}
