"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, CalendarDays, LogOut, Menu, X } from "lucide-react";
import { logoutAction, switchRoleAction } from "@/actions/auth.actions";
import { NAV_ICONS } from "@/components/shared/nav-icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { Role } from "@/generated/prisma/enums";
import type { AuthUser } from "@/lib/auth";
import { getNavGroupsByRole, getNavItemsByRole } from "@/lib/navigation";
import { ROLE_LABELS } from "@/lib/role-routes";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PU";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatTodayIndonesia(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const navItems = getNavItemsByRole(user.activeRole);
  const navGroups = getNavGroupsByRole(user.activeRole);
  const activeNavItem = navItems.find((item) => item.href === pathname);
  const pageTitle = activeNavItem?.label ?? `Portal ${ROLE_LABELS[user.activeRole]}`;
  const todayLabel = formatTodayIndonesia();

  async function handleSwitchRole(targetRole: Role) {
    if (targetRole === user.activeRole) {
      return;
    }

    setSwitchError(null);
    setIsSwitching(true);

    try {
      const result = await switchRoleAction(targetRole);
      if (result?.error) {
        setSwitchError(result.error);
      } else {
        setIsMobileMenuOpen(false);
      }
    } finally {
      setIsSwitching(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
        <Link
          href={navItems[0]?.href ?? "/"}
          onClick={() => setIsMobileMenuOpen(false)}
          className="flex min-w-0 items-center gap-2.5"
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background p-1.5">
            <Image
              src="/logo_pu_lettermark.svg"
              alt="Logo Pribadi Unggul"
              width={28}
              height={18}
              priority
              className="h-auto w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-bold tracking-tight text-foreground">
              Pribadi Unggul
            </p>
            <p className="truncate text-[11px] font-medium text-muted-foreground">
              Portal {ROLE_LABELS[user.activeRole]}
            </p>
          </div>
        </Link>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-label="Tutup menu"
        >
          <X className="size-4" />
        </Button>
      </div>

      {/* Grouped Navigation */}
      <nav
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
        aria-label="Navigasi Dashboard"
      >
        {navGroups.map((group, groupIndex) => (
          <div key={group.label ?? `group-${groupIndex}`} className="space-y-1">
            {group.label && (
              <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                {group.label}
              </p>
            )}

            {group.items.map((item) => {
              const Icon = NAV_ICONS[item.icon];
              const isActive = pathname === item.href;

              if (!item.enabled) {
                return (
                  <div
                    key={item.href}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground/60"
                    aria-disabled="true"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      Segera
                    </span>
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150",
                    isActive
                      ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                      : "font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      isActive
                        ? "text-sidebar-accent-foreground"
                        : "text-muted-foreground"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Profile & Role Switcher */}
      <div className="shrink-0 space-y-3 border-t border-sidebar-border bg-sidebar p-3.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary-soft-foreground"
            aria-hidden="true"
          >
            {getInitials(user.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.fullName}
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {user.identifier}
            </p>
          </div>
        </div>

        {user.roles.length > 1 && (
          <div className="space-y-1.5">
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <ArrowLeftRight className="size-3" aria-hidden="true" />
              <span>Ganti Mode</span>
            </p>
            <div className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
              {user.roles.map((role) => {
                const isCurrent = role === user.activeRole;
                return (
                  <button
                    key={role}
                    type="button"
                    disabled={isSwitching}
                    onClick={() => handleSwitchRole(role)}
                    className={cn(
                      "flex-1 rounded-md px-2 py-1 text-xs font-medium transition-all duration-150 disabled:pointer-events-none disabled:opacity-50",
                      isCurrent
                        ? "bg-card text-primary shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {ROLE_LABELS[role]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {switchError && (
          <p className="text-xs text-destructive">{switchError}</p>
        )}

        <form action={logoutAction}>
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:bg-destructive-soft hover:text-destructive-soft-foreground"
          >
            <LogOut className="size-4" />
            Keluar
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r lg:border-sidebar-border">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (Base UI Sheet) */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-72 max-w-[85vw] gap-0 border-r border-sidebar-border p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
          {sidebarContent}
        </SheetContent>
      </Sheet>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4" />
            </Button>
            <div className="min-w-0">
              <p className="truncate font-heading text-base font-semibold tracking-tight text-foreground">
                {pageTitle}
              </p>
              <p className="truncate text-xs text-muted-foreground lg:hidden">
                {ROLE_LABELS[user.activeRole]} &middot; {user.fullName}
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 text-xs font-medium text-muted-foreground sm:flex">
            <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
            <span>{todayLabel}</span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
