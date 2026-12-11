import { SchedulesManager } from "@/components/staff/schedules-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

interface StaffSchedulesPageProps {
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

export default async function StaffSchedulesPage({
  searchParams,
}: StaffSchedulesPageProps) {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  const staffProfile = user.roles.includes("ADMIN")
    ? null
    : await prisma.staffProfile.findUnique({
        where: { userId: user.id },
        select: { canAssistSessionInput: true },
      });

  const canAssistSessionInput =
    user.roles.includes("ADMIN") ||
    Boolean(staffProfile?.canAssistSessionInput);

  const resolvedParams = await searchParams;
  const month = resolveMonthParam(resolvedParams.month);
  const { monthStart, monthEnd } = getMonthRange(month);

  const [
    scheduleRows,
    sessionTimeRows,
    gradeLevelRows,
    subjectRows,
    teacherRows,
    studentRows,
    monthlyQuotaGroups,
  ] = await Promise.all([
    prisma.schedule.findMany({
      where: {
        sessionDate: {
          gte: monthStart,
          lt: monthEnd,
        },
      },
      orderBy: [{ sessionDate: "desc" }, { sessionTime: { startTime: "asc" } }],
      select: {
        id: true,
        sessionDate: true,
        sessionTimeId: true,
        sessionTime: { select: { label: true } },
        gradeLevelId: true,
        gradeLevel: { select: { name: true, level: true } },
        subjectId: true,
        subject: { select: { name: true } },
        teacherId: true,
        teacher: {
          select: { user: { select: { fullName: true } } },
        },
        isCompleted: true,
        topicSummary: true,
        materialUrl: true,
        materialName: true,
        notes: true,
        students: {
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
    }),
    prisma.sessionTime.findMany({
      orderBy: [{ startTime: "asc" }, { label: "asc" }],
      select: { id: true, label: true },
    }),
    prisma.gradeLevel.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      select: { id: true, name: true, level: true },
    }),
    prisma.subject.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.teacherProfile.findMany({
      where: { user: { isActive: true } },
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        user: { select: { fullName: true, identifier: true } },
        subjects: { select: { subjectId: true } },
        grades: { select: { gradeLevelId: true } },
      },
    }),
    prisma.studentProfile.findMany({
      where: { user: { isActive: true } },
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        monthlyTarget: true,
        user: { select: { fullName: true, identifier: true } },
      },
    }),
    prisma.scheduleStudent.groupBy({
      by: ["studentId"],
      where: {
        schedule: {
          sessionDate: {
            gte: monthStart,
            lt: monthEnd,
          },
        },
      },
      _count: { _all: true },
    }),
  ]);

  const quotaMap = new Map(
    monthlyQuotaGroups.map((entry) => [entry.studentId, entry._count._all])
  );

  const schedules = scheduleRows.map((row) => ({
    id: row.id,
    sessionDate: row.sessionDate.toISOString().slice(0, 10),
    sessionTimeId: row.sessionTimeId,
    sessionTimeLabel: row.sessionTime.label,
    gradeLevelId: row.gradeLevelId,
    gradeLevelName: row.gradeLevel.name,
    educationLevel: row.gradeLevel.level,
    subjectId: row.subjectId,
    subjectName: row.subject.name,
    teacherId: row.teacherId,
    teacherName: row.teacher.user.fullName,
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

  const subjects = subjectRows.map((s) => ({ id: s.id, label: s.name }));

  const teachers = teacherRows.map((t) => ({
    id: t.id,
    fullName: t.user.fullName,
    identifier: t.user.identifier,
    subjectIds: t.subjects.map((s) => s.subjectId),
    gradeLevelIds: t.grades.map((g) => g.gradeLevelId),
  }));

  const students = studentRows.map((s) => ({
    id: s.id,
    fullName: s.user.fullName,
    identifier: s.user.identifier,
    monthlyTarget: s.monthlyTarget,
    sessionsInMonth: quotaMap.get(s.id) ?? 0,
  }));

  return (
    <SchedulesManager
      month={month}
      canAssistSessionInput={canAssistSessionInput}
      schedules={schedules}
      sessionTimes={sessionTimeRows}
      gradeLevels={gradeLevelRows}
      subjects={subjects}
      teachers={teachers}
      students={students}
    />
  );
}
