"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { logoutAction, switchRoleAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";
import type { Role } from "@/generated/prisma/enums";
import type { AuthUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/role-routes";

interface DashboardHeaderProps {
  user: AuthUser;
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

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
      }
    } finally {
      setIsSwitching(false);
    }
  }

  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div>
          <p className="text-sm font-semibold">Bimbel Pribadi Unggul</p>
          <p className="text-xs text-muted-foreground">
            {user.fullName} ({user.identifier}) &middot; Role aktif:{" "}
            <span className="font-medium text-foreground">
              {ROLE_LABELS[user.activeRole]}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.roles.length > 1 && (
            <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
              {user.roles.map((role) => (
                <Button
                  key={role}
                  type="button"
                  size="xs"
                  variant={role === user.activeRole ? "default" : "ghost"}
                  disabled={isSwitching}
                  onClick={() => handleSwitchRole(role)}
                >
                  {ROLE_LABELS[role]}
                </Button>
              ))}
            </div>
          )}

          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="size-4" />
              Keluar
            </Button>
          </form>
        </div>
      </div>

      {switchError && (
        <div className="mx-auto max-w-6xl px-4 pb-2 text-xs text-destructive">
          {switchError}
        </div>
      )}
    </header>
  );
}
