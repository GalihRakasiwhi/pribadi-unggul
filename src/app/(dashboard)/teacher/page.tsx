import { RoleDashboardCard } from "@/components/shared/role-dashboard-card";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function TeacherDashboardPage() {
  const user = await requireRouteRole(["TEACHER"]);

  return (
    <RoleDashboardCard
      title="Dashboard Guru"
      description="Ringkasan jadwal mengajar, materi, dan rekap sesi Anda."
      user={user}
    />
  );
}
