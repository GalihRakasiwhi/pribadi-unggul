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

  const [teacherRows, subjects, gradeLevels] = await Promise.all([
    prisma.teacherProfile.findMany({
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        bio: true,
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
  ]);

  const teachers = teacherRows.map((row) => ({
    id: row.id,
    bio: row.bio,
    user: row.user,
    subjects: row.subjects.map((item) => item.subject),
    grades: row.grades.map((item) => item.gradeLevel),
    rates: row.rates,
  }));

  return (
    <TeachersManager
      teachers={teachers}
      subjects={subjects}
      gradeLevels={gradeLevels}
      canEditIdentifier={user.roles.includes("ADMIN")}
      canManageTeacherStaffRole={canManageTeacherStaffRole}
    />
  );
}
