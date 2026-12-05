"use server";

import { revalidatePath } from "next/cache";
import { Prisma, Role } from "@/generated/prisma/client";
import {
  ForbiddenError,
  hashPassword,
  requireRole,
  UnauthorizedError,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile } from "@/lib/storage";
import {
  createStaffUserSchema,
  updateUserIdentifierSchema,
  updateUserRolesSchema,
  type CreateStaffUserInput,
  type UpdateUserIdentifierInput,
  type UpdateUserRolesInput,
} from "@/lib/validations/admin-user";

export interface AdminUserActionResult {
  success: boolean;
  error?: string;
}

function handleAdminUserError(error: unknown): AdminUserActionResult {
  if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
    return { success: false, error: error.message };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return {
        success: false,
        error: "Identifier, email, atau username sudah digunakan akun lain.",
      };
    }
    if (error.code === "P2003") {
      return {
        success: false,
        error:
          "Akun masih terikat dengan data operasional lain. Gunakan opsi Nonaktifkan Akun.",
      };
    }
    if (error.code === "P2025") {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }
  }

  console.error("Gagal memproses akun staff/user:", error);
  return {
    success: false,
    error: "Terjadi kesalahan saat memproses akun pengguna.",
  };
}

function revalidateAdminUserPaths() {
  revalidatePath("/staff/users");
  revalidatePath("/staff");
  revalidatePath("/staff/teachers");
  revalidatePath("/staff/students");
}

async function countOtherActiveAdmins(excludeUserId: string): Promise<number> {
  return prisma.user.count({
    where: {
      id: { not: excludeUserId },
      isActive: true,
      roles: { has: Role.ADMIN },
    },
  });
}

export async function createStaffUserAction(
  input: CreateStaffUserInput
): Promise<AdminUserActionResult> {
  try {
    await requireRole(["ADMIN"]);
    const parsed = createStaffUserSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input akun tidak valid.",
      };
    }

    const data = parsed.data;
    const passwordHash = await hashPassword(data.password);

    const needsStaffProfile =
      data.roles.includes("ADMIN") || data.roles.includes("STAFF");
    const needsTeacherProfile = data.roles.includes("TEACHER");
    const needsStudentProfile = data.roles.includes("STUDENT");

    await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          identifier: data.identifier,
          email: data.email,
          username: data.username,
          passwordHash,
          fullName: data.fullName,
          gender: data.gender,
          phone: data.phone,
          address: data.address,
          roles: data.roles,
          isActive: true,
        },
      });

      if (needsStaffProfile) {
        await tx.staffProfile.create({
          data: {
            userId: user.id,
            position: data.position,
            notes: data.notes,
            canAssistSessionInput: data.canAssistSessionInput,
            canManageTeacherStaffRole: data.canManageTeacherStaffRole,
          },
        });
      }

      if (needsTeacherProfile) {
        await tx.teacherProfile.create({
          data: { userId: user.id },
        });
      }

      if (needsStudentProfile) {
        await tx.studentProfile.create({
          data: { userId: user.id },
        });
      }
    });

    revalidateAdminUserPaths();
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}

export async function updateUserRolesAction(
  input: UpdateUserRolesInput
): Promise<AdminUserActionResult> {
  try {
    await requireRole(["ADMIN"]);
    const parsed = updateUserRolesSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input role tidak valid.",
      };
    }

    const { userId, roles } = parsed.data;

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, roles: true, isActive: true },
    });

    if (!target) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    // Proteksi agar akses ADMIN aktif terakhir tidak hilang secara tidak sengaja
    const isRemovingAdmin =
      target.roles.includes("ADMIN") && !roles.includes("ADMIN");
    if (isRemovingAdmin && target.isActive) {
      const otherActiveAdmins = await countOtherActiveAdmins(userId);
      if (otherActiveAdmins === 0) {
        return {
          success: false,
          error:
            "Tidak dapat mencabut role ADMIN dari satu-satunya akun ADMIN yang aktif.",
        };
      }
    }

    const needsStaffProfile =
      roles.includes("ADMIN") || roles.includes("STAFF");
    const needsTeacherProfile = roles.includes("TEACHER");
    const needsStudentProfile = roles.includes("STUDENT");

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { roles },
      });

      if (needsStaffProfile) {
        await tx.staffProfile.upsert({
          where: { userId },
          update: {},
          create: { userId },
        });
      }

      if (needsTeacherProfile) {
        await tx.teacherProfile.upsert({
          where: { userId },
          update: {},
          create: { userId },
        });
      }

      if (needsStudentProfile) {
        await tx.studentProfile.upsert({
          where: { userId },
          update: {},
          create: { userId },
        });
      }
    });

    revalidateAdminUserPaths();
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}

export async function updateUserIdentifierAction(
  input: UpdateUserIdentifierInput
): Promise<AdminUserActionResult> {
  try {
    await requireRole(["ADMIN"]);
    const parsed = updateUserIdentifierSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input identifier tidak valid.",
      };
    }

    const { userId, identifier } = parsed.data;

    await prisma.user.update({
      where: { id: userId },
      data: { identifier },
    });

    revalidateAdminUserPaths();
    revalidatePath("/staff/profile");
    revalidatePath("/teacher/profile");
    revalidatePath("/student/profile");
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}

export async function toggleStaffUserStatusAction(
  userId: string
): Promise<AdminUserActionResult> {
  try {
    const admin = await requireRole(["ADMIN"]);

    if (userId === admin.id) {
      return {
        success: false,
        error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
      };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isActive: true, roles: true },
    });

    if (!target) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    if (target.isActive && target.roles.includes("ADMIN")) {
      const otherActiveAdmins = await countOtherActiveAdmins(userId);
      if (otherActiveAdmins === 0) {
        return {
          success: false,
          error:
            "Tidak dapat menonaktifkan satu-satunya akun ADMIN yang aktif.",
        };
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: { isActive: !target.isActive },
    });

    revalidateAdminUserPaths();
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}

export async function deleteStaffUserAction(
  userId: string
): Promise<AdminUserActionResult> {
  try {
    const admin = await requireRole(["ADMIN"]);

    if (userId === admin.id) {
      return {
        success: false,
        error: "Anda tidak dapat menghapus akun Anda sendiri.",
      };
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        isActive: true,
        roles: true,
        imagePublicId: true,
        _count: {
          select: {
            uploadedDocumentations: true,
          },
        },
        teacherProfile: {
          select: {
            _count: {
              select: { schedules: true },
            },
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

    if (!target) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    if (target.isActive && target.roles.includes("ADMIN")) {
      const otherActiveAdmins = await countOtherActiveAdmins(userId);
      if (otherActiveAdmins === 0) {
        return {
          success: false,
          error: "Tidak dapat menghapus satu-satunya akun ADMIN yang aktif.",
        };
      }
    }

    const docsCount = target._count.uploadedDocumentations;
    const teacherSchedulesCount = target.teacherProfile?._count.schedules ?? 0;
    const studentSessionsCount =
      target.studentProfile?._count.scheduleItems ?? 0;
    const studentHistoriesCount =
      target.studentProfile?._count.academicHistories ?? 0;

    const totalHistoricalRefs =
      docsCount +
      teacherSchedulesCount +
      studentSessionsCount +
      studentHistoriesCount;

    if (totalHistoricalRefs > 0) {
      return {
        success: false,
        error:
          "Akun ini sudah memiliki riwayat data (dokumentasi/jadwal/riwayat akademik) sehingga tidak dapat dihapus permanen. Gunakan opsi Nonaktifkan Akun.",
      };
    }

    await prisma.user.delete({ where: { id: userId } });

    if (target.imagePublicId) {
      await deleteFile(target.imagePublicId, "image").catch((storageErr) => {
        console.error("Gagal menghapus avatar user di storage:", storageErr);
      });
    }

    revalidateAdminUserPaths();
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}

export async function toggleStaffAssistPermissionAction(
  userId: string
): Promise<AdminUserActionResult> {
  try {
    await requireRole(["ADMIN"]);

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        roles: true,
        staffProfile: {
          select: { canAssistSessionInput: true },
        },
      },
    });

    if (!target) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    if (!target.roles.includes("STAFF") && !target.roles.includes("ADMIN")) {
      return {
        success: false,
        error: "Izin ini hanya berlaku untuk akun ber-role STAFF.",
      };
    }

    const nextValue = !(target.staffProfile?.canAssistSessionInput ?? false);

    await prisma.staffProfile.upsert({
      where: { userId },
      update: { canAssistSessionInput: nextValue },
      create: { userId, canAssistSessionInput: nextValue },
    });

    revalidateAdminUserPaths();
    revalidatePath("/staff/schedules");
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}

export async function toggleStaffTeacherRolePermissionAction(
  userId: string
): Promise<AdminUserActionResult> {
  try {
    await requireRole(["ADMIN"]);

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        roles: true,
        staffProfile: {
          select: { canManageTeacherStaffRole: true },
        },
      },
    });

    if (!target) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    if (!target.roles.includes("STAFF") && !target.roles.includes("ADMIN")) {
      return {
        success: false,
        error: "Izin ini hanya berlaku untuk akun ber-role STAFF.",
      };
    }

    const nextValue = !(target.staffProfile?.canManageTeacherStaffRole ?? false);

    await prisma.staffProfile.upsert({
      where: { userId },
      update: { canManageTeacherStaffRole: nextValue },
      create: { userId, canManageTeacherStaffRole: nextValue },
    });

    revalidateAdminUserPaths();
    revalidatePath("/staff/teachers");
    return { success: true };
  } catch (error) {
    return handleAdminUserError(error);
  }
}
