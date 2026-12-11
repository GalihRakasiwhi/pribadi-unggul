import { StudentsManager } from "@/components/staff/students-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffStudentsPage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  const [studentRows, schools] = await Promise.all([
    prisma.studentProfile.findMany({
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        parentName: true,
        parentPhone: true,
        monthlyTarget: true,
        _count: {
          select: {
            scheduleItems: true,
            academicHistories: true,
          },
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
            teacherProfile: {
              select: {
                _count: {
                  select: { schedules: true },
                },
              },
            },
          },
        },
        academicHistories: {
          orderBy: [{ isCurrent: "desc" }, { createdAt: "desc" }],
          select: {
            id: true,
            schoolId: true,
            level: true,
            className: true,
            academicYear: true,
            isCurrent: true,
            createdAt: true,
            school: {
              select: { name: true },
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
      },
    }),
  ]);

  const students = studentRows.map((row) => {
    const historicalCount =
      row._count.scheduleItems +
      row._count.academicHistories +
      row.user._count.uploadedDocumentations +
      (row.user.teacherProfile?._count.schedules ?? 0);

    return {
      id: row.id,
      parentName: row.parentName,
      parentPhone: row.parentPhone,
      monthlyTarget: row.monthlyTarget,
      historicalCount,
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
      academicHistories: row.academicHistories.map((history) => ({
        id: history.id,
        schoolId: history.schoolId,
        schoolName: history.school.name,
        level: history.level,
        className: history.className,
        academicYear: history.academicYear,
        isCurrent: history.isCurrent,
        createdAt: history.createdAt.toISOString(),
      })),
    };
  });

  return (
    <StudentsManager
      students={students}
      schools={schools}
      currentUserId={user.id}
      isAdmin={user.roles.includes("ADMIN")}
      canEditIdentifier={user.roles.includes("ADMIN")}
    />
  );
}
