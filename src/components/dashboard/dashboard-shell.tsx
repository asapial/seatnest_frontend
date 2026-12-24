"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BedDouble,
  Building2,
  ExternalLink,
  FileClock,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ReceiptText,
  ShieldCheck,
  UserRound,
  UsersRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/providers";
import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/media";
import { FullPageLoader } from "@/components/ui/states";
import { requiredRoleForPath, roleHomePath, roleLabel } from "@/lib/identity";
import { loginHref } from "@/lib/next-path";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const WORKSPACE_NAV: Record<Role, NavItem[]> = {
  STUDENT: [
    { href: "/dashboard/student", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/student/bookings", label: "My bookings", icon: BedDouble },
    { href: "/dashboard/student/payments", label: "Payments", icon: Wallet },
  ],
  MANAGER: [
    { href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/manager/hostels", label: "Hostels", icon: Building2 },
    { href: "/dashboard/manager/applications", label: "Applications", icon: FileClock },
  ],
  ADMIN: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/admin/users", label: "Users", icon: UsersRound },
    { href: "/dashboard/admin/hostels", label: "Hostels", icon: Building2 },
    { href: "/dashboard/admin/payments", label: "Payments", icon: ReceiptText },
  ],
};

const ACCOUNT_NAV: NavItem[] = [
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  { href: "/dashboard/security", label: "Security", icon: ShieldCheck },
];

function isActivePath(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const { user, status, logout, isDemoAdmin } = useAuth();
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const requiredRole = requiredRoleForPath(pathname);
  const onDashboardIndex = pathname === "/dashboard" || pathname === "/dashboard/";
  const wrongRole = Boolean(user && requiredRole && user.role !== requiredRole);
  const settling = status === "authenticated" && (!user || onDashboardIndex || wrongRole);

  // Session guard and role routing (proxy.ts already blocks visitors with no
  // session cookie before this ever renders).
  useEffect(() => {
    if (status === "unauthenticated") {
      const target = `${window.location.pathname}${window.location.search}`;
      window.location.replace(loginHref(target));
      return;
    }
    if (status !== "authenticated" || !user) return;
    if (onDashboardIndex) {
      router.replace(roleHomePath(user.role));
      return;
    }
    if (requiredRole && user.role !== requiredRole) {
      router.replace("/403");
    }
  }, [status, user, pathname, onDashboardIndex, requiredRole, router]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    await logout();
  }

  if (status === "loading") {
    return <FullPageLoader className="min-h-dvh" label="Checking your session…" />;
  }

  if (status === "unauthenticated" || !user || settling) {
    return (
      <FullPageLoader
        className="min-h-dvh"
        label={status === "unauthenticated" ? "Redirecting to sign in…" : "Opening your dashboard…"}
      />
    );
  }

  const currentUser = user;
  const workspaceNav = WORKSPACE_NAV[currentUser.role];

  function renderNav(onNavigate?: () => void) {
    return (
      <>
        <div className="flex items-center justify-between px-4 pt-5">
          <Link href="/dashboard" onClick={onNavigate} className="inline-flex rounded-lg">
            <Logo tone="light" />
          </Link>
          <ThemeToggle tone="light" />
        </div>

        <div className="mx-4 mt-6 rounded-2xl border border-paper/10 bg-paper/[0.06] p-3">
          <div className="flex items-center gap-2.5">
            <Avatar name={currentUser.name} src={currentUser.image} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-paper">{currentUser.name}</p>
              <p className="truncate text-[11.5px] text-paper/55">{currentUser.email}</p>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-marigold px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-ink">
              {roleLabel(currentUser.role)}
            </span>
            {isDemoAdmin ? (
              <span className="rounded-full border border-paper/20 px-2 py-0.5 text-[10.5px] font-medium text-paper/70">
                Read-only demo
              </span>
            ) : null}
          </div>
        </div>

        <nav aria-label="Dashboard" className="no-scrollbar mt-6 flex-1 overflow-y-auto px-4 pb-3">
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-paper/40">
            {roleLabel(currentUser.role)} workspace
          </p>
          <ul className="mt-2 space-y-1">
            {workspaceNav.map((item) => {
              const active = isActivePath(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-paper text-pine-deep shadow-sm"
                        : "text-paper/75 hover:bg-paper/10 hover:text-paper",
                    )}
                  >
                    <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 px-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-paper/40">Account</p>
          <ul className="mt-2 space-y-1">
            {ACCOUNT_NAV.map((item) => {
              const active = isActivePath(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-paper text-pine-deep shadow-sm"
                        : "text-paper/75 hover:bg-paper/10 hover:text-paper",
                    )}
                  >
                    <item.icon className="h-4.5 w-4.5 shrink-0" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-paper/10 p-4">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-paper/75 transition-colors hover:bg-paper/10 hover:text-paper"
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
            Back to site
          </Link>
          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            disabled={loggingOut}
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-paper/75 transition-colors hover:bg-paper/10 hover:text-paper disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
            ) : (
              <LogOut className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {loggingOut ? "Signing out…" : "Log out"}
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-paper">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-pine-deep text-paper lg:flex">
        {renderNav()}
      </aside>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
          <div
            aria-hidden
            onClick={() => setDrawerOpen(false)}
            className="animate-fade-in absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
          />
          <aside
            id="dashboard-drawer"
            className="animate-drawer-in relative flex h-full w-72 max-w-[85vw] flex-col bg-pine-deep text-paper shadow-lift"
          >
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-5 z-10 grid h-9 w-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            {renderNav(() => setDrawerOpen(false))}
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-dvh flex-col lg:pl-64">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              aria-controls="dashboard-drawer"
              className="grid h-10 w-10 place-items-center rounded-full border border-line-strong bg-card text-ink transition-colors hover:border-pine"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <Logo />
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-mist px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-pine">
              {roleLabel(user.role)}
            </span>
            <Avatar name={user.name} src={user.image} size="sm" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8 lg:px-8">
          {isDemoAdmin ? (
            <Alert tone="warning" title="Demo admin is read-only" className="mb-6">
              You can browse users, hostels and payments, but changes are disabled in the demo account. Log out and
              create your own account to manage a real workspace.
            </Alert>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
