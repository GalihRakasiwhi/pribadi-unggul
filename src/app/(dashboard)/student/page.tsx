import { RoleOverview } from "@/components/shared/role-overview";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StudentDashboardPage() {
  const user = await requireRouteRole(["STUDENT"]);

  return (
    <RoleOverview
      title="Dashboard Siswa"
      description="Pantau jadwal belajar, progres target standar 16 sesi per bulan, dan riwayat akademik."
      user={user}
      baseHref="/student"
    />
  );
}
