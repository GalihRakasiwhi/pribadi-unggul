import { AdminUsersManager } from "@/components/staff/admin-users-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffUsersPage() {
  const currentUser = await requireRouteRole(["ADMIN"]);

  const userRows = await prisma.user.findMany({
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      identifier: true,
      email: true,
      username: true,
      fullName: true,
      gender: true,
      phone: true,
      roles: true,
      isActive: true,
      staffProfile: {
        select: {
          position: true,
          canAssistSessionInput: true,
          canManageTeacherStaffRole: true,
        },
      },
      _count: {
        select: { uploadedDocumentations: true },
      },
      teacherProfile: {
        select: {
          _count: { select: { schedules: true } },
        },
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
  });

  const users = userRows.map((u) => {
    const historicalCount =
      u._count.uploadedDocumentations +
      (u.teacherProfile?._count.schedules ?? 0) +
      (u.studentProfile?._count.scheduleItems ?? 0) +
      (u.studentProfile?._count.academicHistories ?? 0);

    return {
      id: u.id,
      identifier: u.identifier,
      email: u.email,
      username: u.username,
      fullName: u.fullName,
      gender: u.gender,
      phone: u.phone,
      roles: u.roles,
      isActive: u.isActive,
      position: u.staffProfile?.position ?? null,
      canAssistSessionInput: u.staffProfile?.canAssistSessionInput ?? false,
      canManageTeacherStaffRole:
        u.staffProfile?.canManageTeacherStaffRole ?? false,
      historicalCount,
    };
  });

  return <AdminUsersManager currentAdminId={currentUser.id} users={users} />;
}
