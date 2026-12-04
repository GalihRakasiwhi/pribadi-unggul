import { RoleOverview } from "@/components/shared/role-overview";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function TeacherDashboardPage() {
  const user = await requireRouteRole(["TEACHER"]);

  return (
    <RoleOverview
      title="Dashboard Guru"
      description="Kelola jadwal mengajar, absensi siswa, materi pertemuan, dan pantau rekap upah."
      user={user}
      baseHref="/teacher"
    />
  );
}
