import { TeachersManager } from "@/components/staff/teachers-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffTeachersPage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  let canManageTeacherStaffRole = user.roles.includes("ADMIN");
  if (!canManageTeacherStaffRole && user.roles.includes("STAFF")) {
    const actorStaffProfile = await prisma.staffProfile.findUnique({
      where: { userId: user.id },
      select: { canManageTeacherStaffRole: true },
    });
    canManageTeacherStaffRole = Boolean(
      actorStaffProfile?.canManageTeacherStaffRole
    );
  }

  const [teacherRows, subjects, gradeLevels, pendingScheduleGroups] =
    await Promise.all([
      prisma.teacherProfile.findMany({
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        bio: true,
        _count: {
          select: { schedules: true },
        },
        user: {
          select: {
            id: true,
            identifier: true,
            email: true,
            username: true,
            fullName: true,
            gender: true,
            phone: true,
            address: true,
            roles: true,
            isActive: true,
            _count: {
              select: { uploadedDocumentations: true },
            },
            studentProfile: {
              select: {
                _count: {
                  select: {
                    scheduleItems: true,
                    academicHistories: true,
                  },
                },
              },
            },
          },
        },
        subjects: {
          select: {
            subject: { select: { id: true, name: true } },
          },
          orderBy: { subject: { name: "asc" } },
        },
        grades: {
          select: {
            gradeLevel: { select: { id: true, name: true, level: true } },
          },
          orderBy: { gradeLevel: { level: "asc" } },
        },
        rates: {
          select: {
            id: true,
            educationLevel: true,
            effectiveYear: true,
            ratePerSession: true,
          },
          orderBy: [{ effectiveYear: "desc" }, { educationLevel: "asc" }],
        },
      },
    }),
    prisma.subject.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.gradeLevel.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      select: { id: true, name: true, level: true },
    }),
    prisma.schedule.groupBy({
      by: ["teacherId"],
      where: { isCompleted: false },
      _count: { _all: true },
    }),
  ]);

  const pendingSchedulesMap = new Map<string, number>(
    pendingScheduleGroups.map((item) => [item.teacherId, item._count._all])
  );

  const teachers = teacherRows.map((row) => {
    const historicalCount =
      row._count.schedules +
      row.user._count.uploadedDocumentations +
      (row.user.studentProfile?._count.scheduleItems ?? 0) +
      (row.user.studentProfile?._count.academicHistories ?? 0);

    return {
      id: row.id,
      bio: row.bio,
      historicalCount,
      pendingSchedulesCount: pendingSchedulesMap.get(row.id) ?? 0,
      user: {
        id: row.user.id,
        identifier: row.user.identifier,
        email: row.user.email,
        username: row.user.username,
        fullName: row.user.fullName,
        gender: row.user.gender,
        phone: row.user.phone,
        address: row.user.address,
        roles: row.user.roles,
        isActive: row.user.isActive,
      },
      subjects: row.subjects.map((item) => item.subject),
      grades: row.grades.map((item) => item.gradeLevel),
      rates: row.rates,
    };
  });

  return (
    <TeachersManager
      teachers={teachers}
      subjects={subjects}
      gradeLevels={gradeLevels}
      currentUserId={user.id}
      isAdmin={user.roles.includes("ADMIN")}
      canEditIdentifier={user.roles.includes("ADMIN")}
      canManageTeacherStaffRole={canManageTeacherStaffRole}
    />
  );
}
