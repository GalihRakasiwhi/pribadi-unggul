import { TeacherSchedulesManager } from "@/components/teacher/teacher-schedules-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

interface TeacherSchedulesPageProps {
  searchParams: Promise<{ month?: string }>;
}

function resolveMonthParam(rawMonth: string | undefined): string {
  if (rawMonth && /^\d{4}-\d{2}$/.test(rawMonth)) {
    return rawMonth;
  }
  return new Date().toISOString().slice(0, 7);
}

function getMonthRange(month: string): { monthStart: Date; monthEnd: Date } {
  const monthStart = new Date(`${month}-01T00:00:00.000Z`);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);
  return { monthStart, monthEnd };
}

export default async function TeacherSchedulesPage({
  searchParams,
}: TeacherSchedulesPageProps) {
  const user = await requireRouteRole(["TEACHER"]);

  const teacherProfile = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  if (!teacherProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profil Guru Belum Tersedia</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Akun Anda belum terhubung dengan profil guru. Hubungi Admin atau
            Staff untuk melengkapi data guru Anda.
          </p>
        </CardContent>
      </Card>
    );
  }

  const resolvedParams = await searchParams;
  const month = resolveMonthParam(resolvedParams.month);
  const { monthStart, monthEnd } = getMonthRange(month);

  const scheduleRows = await prisma.schedule.findMany({
    where: {
      teacherId: teacherProfile.id,
      sessionDate: {
        gte: monthStart,
        lt: monthEnd,
      },
    },
    orderBy: [{ sessionDate: "asc" }, { sessionTime: { startTime: "asc" } }],
    select: {
      id: true,
      sessionDate: true,
      sessionTime: { select: { label: true } },
      subject: { select: { name: true } },
      gradeLevel: { select: { name: true } },
      isCompleted: true,
      topicSummary: true,
      materialUrl: true,
      materialName: true,
      notes: true,
      students: {
        orderBy: { student: { user: { fullName: "asc" } } },
        select: {
          id: true,
          studentId: true,
          status: true,
          notes: true,
          student: {
            select: {
              user: { select: { fullName: true, identifier: true } },
            },
          },
        },
      },
    },
  });

  const schedules = scheduleRows.map((row) => ({
    id: row.id,
    sessionDate: row.sessionDate.toISOString().slice(0, 10),
    sessionTimeLabel: row.sessionTime.label,
    subjectName: row.subject.name,
    gradeLevelName: row.gradeLevel.name,
    isCompleted: row.isCompleted,
    topicSummary: row.topicSummary,
    materialUrl: row.materialUrl,
    materialName: row.materialName,
    notes: row.notes,
    students: row.students.map((s) => ({
      id: s.id,
      studentId: s.studentId,
      fullName: s.student.user.fullName,
      identifier: s.student.user.identifier,
      status: s.status,
      notes: s.notes,
    })),
  }));

  return <TeacherSchedulesManager month={month} schedules={schedules} />;
}
