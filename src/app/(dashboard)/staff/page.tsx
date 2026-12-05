import { RoleOverview } from "@/components/shared/role-overview";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffDashboardPage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  const [
    studentMaleCount,
    studentFemaleCount,
    teacherMaleCount,
    teacherFemaleCount,
    schoolPublicCount,
    schoolPrivateCount,
    scheduleCount,
  ] = await Promise.all([
    prisma.studentProfile.count({ where: { user: { gender: "MALE" } } }),
    prisma.studentProfile.count({ where: { user: { gender: "FEMALE" } } }),
    prisma.teacherProfile.count({ where: { user: { gender: "MALE" } } }),
    prisma.teacherProfile.count({ where: { user: { gender: "FEMALE" } } }),
    prisma.school.count({ where: { status: "PUBLIC" } }),
    prisma.school.count({ where: { status: "PRIVATE" } }),
    prisma.schedule.count(),
  ]);

  const studentTotal = studentMaleCount + studentFemaleCount;
  const teacherTotal = teacherMaleCount + teacherFemaleCount;
  const schoolTotal = schoolPublicCount + schoolPrivateCount;

  return (
    <RoleOverview
      title="Dashboard Admin & Staff"
      description="Pusat pengelolaan operasional Bimbel Pribadi Unggul."
      user={user}
      baseHref="/staff"
      stats={[
        {
          label: "Total Siswa",
          value: studentTotal,
          breakdown: [
            { label: "Male", value: studentMaleCount },
            { label: "Female", value: studentFemaleCount },
          ],
          helper: "Siswa terdaftar aktif",
          href: "/staff/students",
          enabled: false,
        },
        {
          label: "Total Guru",
          value: teacherTotal,
          breakdown: [
            { label: "Male", value: teacherMaleCount },
            { label: "Female", value: teacherFemaleCount },
          ],
          helper: "Pengajar terdaftar",
          href: "/staff/teachers",
          enabled: true,
        },
        {
          label: "Master Sekolah",
          value: schoolTotal,
          breakdown: [
            { label: "Negeri", value: schoolPublicCount },
            { label: "Swasta", value: schoolPrivateCount },
          ],
          helper: "Asal sekolah tercatat",
          href: "/staff/schools",
          enabled: true,
        },
        {
          label: "Total Jadwal",
          value: scheduleCount,
          helper: "Pertemuan terjadwal",
          href: "/staff/schedules",
          enabled: false,
        },
      ]}
    />
  );
}
