"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { logoutAction, switchRoleAction } from "@/actions/auth.actions";
import { NAV_ICONS } from "@/components/shared/nav-icons";
import { Button } from "@/components/ui/button";
import type { Role } from "@/generated/prisma/enums";
import type { AuthUser } from "@/lib/auth";
import { getNavItemsByRole } from "@/lib/navigation";
import { ROLE_LABELS } from "@/lib/role-routes";

interface DashboardShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const navItems = getNavItemsByRole(user.activeRole);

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
    <div className="flex h-full flex-col justify-between bg-background">
      <div className="space-y-4 p-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <p className="text-sm font-bold tracking-tight">Pribadi Unggul</p>
            <p className="text-xs text-muted-foreground">
              Panel {ROLE_LABELS[user.activeRole]}
            </p>
          </div>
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

        <nav className="space-y-1" aria-label="Navigasi Dashboard">
          {navItems.map((item) => {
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
                    <span>{item.label}</span>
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
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/80 hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t p-4">
        <div className="space-y-0.5">
          <p className="truncate text-sm font-medium">{user.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">
            {user.identifier} &middot; {ROLE_LABELS[user.activeRole]}
          </p>
        </div>

        {user.roles.length > 1 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Ganti Role
            </p>
            <div className="flex flex-wrap gap-1">
              {user.roles.map((role) => (
                <Button
                  key={role}
                  type="button"
                  size="xs"
                  variant={role === user.activeRole ? "default" : "outline"}
                  disabled={isSwitching}
                  onClick={() => handleSwitchRole(role)}
                >
                  {ROLE_LABELS[role]}
                </Button>
              ))}
            </div>
          </div>
        )}

        {switchError && (
          <p className="text-xs text-destructive">{switchError}</p>
        )}

        <form action={logoutAction}>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="w-full justify-start"
          >
            <LogOut className="size-4" />
            Keluar
          </Button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/20 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64 lg:shrink-0 lg:border-r">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r bg-background shadow-lg">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="size-4" />
            </Button>
            <div>
              <p className="text-sm font-semibold leading-none">
                Pribadi Unggul
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {ROLE_LABELS[user.activeRole]}
              </p>
            </div>
          </div>

          <span className="truncate text-xs font-medium text-muted-foreground">
            {user.fullName}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
