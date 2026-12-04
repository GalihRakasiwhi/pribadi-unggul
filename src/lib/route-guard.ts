import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/enums";
import { getCurrentUser, type AuthUser } from "@/lib/auth";
import { getDashboardPathByRole } from "@/lib/role-routes";

/**
 * Memastikan user sudah login dan sedang menggunakan role aktif yang diizinkan
 * untuk mengakses rute tertentu. Mencegah akses lintas role di server layer.
 */
export async function requireRouteRole(
  allowedRoles: Role[]
): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const hasRole = allowedRoles.some((role) => user.roles.includes(role));
  const isActiveRoleAllowed = allowedRoles.includes(user.activeRole);

  if (!hasRole || !isActiveRoleAllowed) {
    redirect(getDashboardPathByRole(user.activeRole));
  }

  return user;
}
