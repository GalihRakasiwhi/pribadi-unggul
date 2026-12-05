import { RoleOverview } from "@/components/shared/role-overview";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StudentDashboardPage() {
  const user = await requireRouteRole(["STUDENT"]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthStart = new Date(`${currentMonth}-01T00:00:00.000Z`);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      monthlyTarget: true,
    },
  });

  let totalSessions = 0;
  let hadirCount = 0;
  let materialCount = 0;
  const monthlyTarget = studentProfile?.monthlyTarget ?? 16;

  if (studentProfile) {
    const [total, hadir, materials] = await Promise.all([
      prisma.scheduleStudent.count({
        where: {
          studentId: studentProfile.id,
          schedule: { sessionDate: { gte: monthStart, lt: monthEnd } },
        },
      }),
      prisma.scheduleStudent.count({
        where: {
          studentId: studentProfile.id,
          status: "HADIR",
          schedule: { sessionDate: { gte: monthStart, lt: monthEnd } },
        },
      }),
      prisma.scheduleStudent.count({
        where: {
          studentId: studentProfile.id,
          schedule: {
            sessionDate: { gte: monthStart, lt: monthEnd },
            materialUrl: { not: null },
          },
        },
      }),
    ]);

    totalSessions = total;
    hadirCount = hadir;
    materialCount = materials;
  }

  return (
    <RoleOverview
      title="Dashboard Siswa"
      description="Pantau jadwal belajar, progres target sesi per bulan, materi guru, dan riwayat akademik."
      user={user}
      baseHref="/student"
      stats={[
        {
          label: `Progres Sesi (${currentMonth})`,
          value: `${totalSessions} / ${monthlyTarget}`,
          helper: "Target sesi bulanan fleksibel",
          href: "/student/schedules",
          enabled: true,
        },
        {
          label: "Kehadiran (Hadir)",
          value: hadirCount,
          helper: `Dari ${totalSessions} sesi bulan ini`,
          href: "/student/schedules",
          enabled: true,
        },
        {
          label: "Materi Tersedia",
          value: materialCount,
          helper: "File materi siap dibuka/diunduh",
          href: "/student/schedules",
          enabled: true,
        },
      ]}
    />
  );
}
