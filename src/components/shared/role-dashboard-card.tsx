import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AuthUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/role-routes";

interface RoleDashboardCardProps {
  title: string;
  description: string;
  user: AuthUser;
}

export function RoleDashboardCard({
  title,
  description,
  user,
}: RoleDashboardCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          Selamat datang, <span className="font-medium">{user.fullName}</span>.
        </p>
        <p className="text-muted-foreground">
          ID Akun: <span className="text-foreground">{user.identifier}</span>{" "}
          &middot; Role Aktif:{" "}
          <span className="text-foreground">
            {ROLE_LABELS[user.activeRole]}
          </span>
        </p>
      </CardContent>
    </Card>
  );
}
