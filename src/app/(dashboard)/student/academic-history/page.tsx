import { StudentAcademicHistoryManager } from "@/components/student/student-academic-history-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StudentAcademicHistoryPage() {
  const user = await requireRouteRole(["STUDENT"]);

  const [studentProfile, schools] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        academicHistories: {
          orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            schoolId: true,
            level: true,
            className: true,
            academicYear: true,
            isCurrent: true,
            school: {
              select: {
                name: true,
                status: true,
              },
            },
          },
        },
      },
    }),
    prisma.school.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        level: true,
        status: true,
      },
    }),
  ]);

  if (!studentProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profil Siswa Belum Tersedia</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Akun Anda belum terhubung dengan profil siswa. Hubungi Admin atau
            Staff untuk melengkapi data Anda.
          </p>
        </CardContent>
      </Card>
    );
  }

  const histories = studentProfile.academicHistories.map((item) => ({
    id: item.id,
    schoolId: item.schoolId,
    schoolName: item.school.name,
    schoolStatus: item.school.status,
    level: item.level,
    className: item.className,
    academicYear: item.academicYear,
    isCurrent: item.isCurrent,
  }));

  return (
    <StudentAcademicHistoryManager histories={histories} schools={schools} />
  );
}
