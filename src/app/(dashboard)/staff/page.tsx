import { RoleOverview } from "@/components/shared/role-overview";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffDashboardPage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  const [studentCount, teacherCount, schoolCount, scheduleCount] =
    await Promise.all([
      prisma.studentProfile.count(),
      prisma.teacherProfile.count(),
      prisma.school.count(),
      prisma.schedule.count(),
    ]);

  return (
    <RoleOverview
      title="Dashboard Admin & Staff"
      description="Pusat pengelolaan operasional Bimbel Pribadi Unggul."
      user={user}
      baseHref="/staff"
      stats={[
        {
          label: "Total Siswa",
          value: studentCount,
          helper: "Siswa terdaftar aktif",
        },
        {
          label: "Total Guru",
          value: teacherCount,
          helper: "Pengajar terdaftar",
        },
        {
          label: "Master Sekolah",
          value: schoolCount,
          helper: "Asal sekolah tercatat",
        },
        {
          label: "Total Jadwal",
          value: scheduleCount,
          helper: "Pertemuan terjadwal",
        },
      ]}
    />
  );
}
