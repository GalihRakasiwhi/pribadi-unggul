import { StudentSchedulesView } from "@/components/student/student-schedules-view";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

interface StudentSchedulesPageProps {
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

export default async function StudentSchedulesPage({
  searchParams,
}: StudentSchedulesPageProps) {
  const user = await requireRouteRole(["STUDENT"]);

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      monthlyTarget: true,
    },
  });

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

  const resolvedParams = await searchParams;
  const month = resolveMonthParam(resolvedParams.month);
  const { monthStart, monthEnd } = getMonthRange(month);

  const rows = await prisma.scheduleStudent.findMany({
    where: {
      studentId: studentProfile.id,
      schedule: {
        sessionDate: {
          gte: monthStart,
          lt: monthEnd,
        },
      },
    },
    orderBy: [
      { schedule: { sessionDate: "desc" } },
      { schedule: { sessionTime: { startTime: "asc" } } },
    ],
    select: {
      id: true,
      status: true,
      notes: true,
      schedule: {
        select: {
          sessionDate: true,
          topicSummary: true,
          materialUrl: true,
          materialName: true,
          isCompleted: true,
          sessionTime: { select: { label: true } },
          subject: { select: { name: true } },
          gradeLevel: { select: { name: true, level: true } },
          teacher: {
            select: { user: { select: { fullName: true } } },
          },
        },
      },
    },
  });

  const entries = rows.map((row) => ({
    id: row.id,
    status: row.status,
    notes: row.notes,
    sessionDate: row.schedule.sessionDate.toISOString().slice(0, 10),
    sessionTimeLabel: row.schedule.sessionTime.label,
    subjectName: row.schedule.subject.name,
    gradeLevelName: row.schedule.gradeLevel.name,
    educationLevel: row.schedule.gradeLevel.level,
    teacherName: row.schedule.teacher.user.fullName,
    topicSummary: row.schedule.topicSummary,
    materialUrl: row.schedule.materialUrl,
    materialName: row.schedule.materialName,
    isCompleted: row.schedule.isCompleted,
  }));

  return (
    <StudentSchedulesView
      month={month}
      monthlyTarget={studentProfile.monthlyTarget}
      entries={entries}
    />
  );
}
