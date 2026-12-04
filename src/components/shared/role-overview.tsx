import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NAV_ICONS } from "@/components/shared/nav-icons";
import type { AuthUser } from "@/lib/auth";
import { getNavItemsByRole } from "@/lib/navigation";
import { ROLE_LABELS } from "@/lib/role-routes";

export interface OverviewStat {
  label: string;
  value: number | string;
  helper?: string;
}

interface RoleOverviewProps {
  title: string;
  description: string;
  user: AuthUser;
  stats?: OverviewStat[];
  baseHref: string;
}

export function RoleOverview({
  title,
  description,
  user,
  stats,
  baseHref,
}: RoleOverviewProps) {
  const modules = getNavItemsByRole(user.activeRole).filter(
    (item) => item.href !== baseHref
  );

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">
          {description} Masuk sebagai{" "}
          <span className="font-medium text-foreground">{user.fullName}</span> (
          {ROLE_LABELS[user.activeRole]}).
        </p>
      </div>

      {stats && stats.length > 0 && (
        <section
          aria-label="Statistik Ringkas"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {stats.map((stat) => (
            <Card key={stat.label}>
              <CardHeader className="pb-2">
                <CardDescription>{stat.label}</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {stat.value}
                </CardTitle>
              </CardHeader>
              {stat.helper && (
                <CardContent>
                  <p className="text-xs text-muted-foreground">{stat.helper}</p>
                </CardContent>
              )}
            </Card>
          ))}
        </section>
      )}

      <section aria-label="Daftar Modul" className="space-y-3">
        <h2 className="text-base font-semibold">Modul & Fitur</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const cardContent = (
              <Card className="h-full transition-colors hover:border-foreground/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className="size-4 text-muted-foreground" />
                      <CardTitle className="text-base">{item.label}</CardTitle>
                    </div>
                    <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {item.enabled ? "Buka" : "Segera hadir"}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );

            if (!item.enabled) {
              return (
                <div key={item.href} className="opacity-85">
                  {cardContent}
                </div>
              );
            }

            return (
              <Link key={item.href} href={item.href} className="block">
                {cardContent}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
