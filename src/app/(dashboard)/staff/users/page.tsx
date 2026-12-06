import { AdminUsersManager } from "@/components/staff/admin-users-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffUsersPage() {
  const currentUser = await requireRouteRole(["ADMIN"]);

  const [userRows, pendingScheduleGroups] = await Promise.all([
    prisma.user.findMany({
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
            id: true,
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
    }),
    prisma.schedule.groupBy({
      by: ["teacherId"],
      where: { isCompleted: false },
      _count: { _all: true },
    }),
  ]);

  const pendingTeacherSchedulesMap = new Map<string, number>(
    pendingScheduleGroups.map((item) => [item.teacherId, item._count._all])
  );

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
      pendingTeacherSchedulesCount: u.teacherProfile
        ? (pendingTeacherSchedulesMap.get(u.teacherProfile.id) ?? 0)
        : 0,
    };
  });

  return <AdminUsersManager currentAdminId={currentUser.id} users={users} />;
}
