import { RoleDashboardCard } from "@/components/shared/role-dashboard-card";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffDashboardPage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  return (
    <RoleDashboardCard
      title="Dashboard Admin & Staff"
      description="Pusat pengelolaan operasional Bimbel Pribadi Unggul."
      user={user}
    />
  );
}
