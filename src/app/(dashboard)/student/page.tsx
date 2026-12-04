import { RoleDashboardCard } from "@/components/shared/role-dashboard-card";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StudentDashboardPage() {
  const user = await requireRouteRole(["STUDENT"]);

  return (
    <RoleDashboardCard
      title="Dashboard Siswa"
      description="Ringkasan jadwal belajar dan progres sesi bulanan Anda."
      user={user}
    />
  );
}
