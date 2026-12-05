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
            isActive: true,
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

  const students = studentRows.map((row) => ({
    id: row.id,
    parentName: row.parentName,
    parentPhone: row.parentPhone,
    monthlyTarget: row.monthlyTarget,
    user: row.user,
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
  }));

  return (
    <StudentsManager
      students={students}
      schools={schools}
      canEditIdentifier={user.roles.includes("ADMIN")}
    />
  );
}
