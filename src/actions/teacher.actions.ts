"use server";

import { revalidatePath } from "next/cache";
import { Prisma, Role } from "@/generated/prisma/client";
import {
  type AuthUser,
  ForbiddenError,
  hashPassword,
  requireRole,
  UnauthorizedError,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createWithGeneratedIdentifier } from "@/lib/identifier";
import {
  safeDeleteUserAccount,
  safeToggleUserActiveStatus,
} from "@/lib/user-lifecycle";
import {
  createTeacherSchema,
  teacherRateSchema,
  updateTeacherSchema,
  type CreateTeacherInput,
  type TeacherRateInput,
  type UpdateTeacherInput,
} from "@/lib/validations/teacher";

export interface TeacherActionResult {
  success: boolean;
  error?: string;
  generatedIdentifier?: string;
}

function handleTeacherError(
  error: unknown,
  contextLabel: string
): TeacherActionResult {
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
    if (error.code === "P2025") {
      return {
        success: false,
        error: `${contextLabel} tidak ditemukan.`,
      };
    }
  }

  console.error(`Gagal memproses ${contextLabel}:`, error);
  return {
    success: false,
    error: `Terjadi kesalahan saat memproses ${contextLabel}.`,
  };
}

function revalidateTeacherPaths() {
  revalidatePath("/staff/teachers");
  revalidatePath("/staff");
}

async function canActorManageTeacherStaffRole(
  actor: AuthUser
): Promise<boolean> {
  if (actor.roles.includes("ADMIN")) {
    return true;
  }

  if (actor.roles.includes("STAFF")) {
    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: actor.id },
      select: { canManageTeacherStaffRole: true },
    });
    return Boolean(staffProfile?.canManageTeacherStaffRole);
  }

  return false;
}

export async function createTeacherAction(
  input: CreateTeacherInput
): Promise<TeacherActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);
    const parsed = createTeacherSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input data guru tidak valid.",
      };
    }

    const data = parsed.data;
    if (data.isAlsoStaff) {
      const canManageStaffRole = await canActorManageTeacherStaffRole(actor);
      if (!canManageStaffRole) {
        return {
          success: false,
          error:
            "Anda tidak memiliki izin untuk menetapkan role STAFF pada akun guru.",
        };
      }
    }
    const passwordHash = await hashPassword(data.password);
    const roles: Role[] = data.isAlsoStaff
      ? [Role.TEACHER, Role.STAFF]
      : [Role.TEACHER];

    const generatedIdentifier = await createWithGeneratedIdentifier(
      roles,
      async (tx, identifier) => {
        const user = await tx.user.create({
          data: {
            identifier,
            email: data.email,
            username: data.username,
            passwordHash,
            fullName: data.fullName,
            gender: data.gender,
            phone: data.phone,
            address: data.address,
            roles,
            isActive: true,
          },
        });

        const teacher = await tx.teacherProfile.create({
          data: {
            userId: user.id,
            bio: data.bio,
          },
        });

        if (data.isAlsoStaff) {
          await tx.staffProfile.create({
            data: { userId: user.id },
          });
        }

        if (data.subjectIds.length > 0) {
          await tx.teacherSubject.createMany({
            data: data.subjectIds.map((subjectId) => ({
              teacherId: teacher.id,
              subjectId,
            })),
          });
        }

        if (data.gradeLevelIds.length > 0) {
          await tx.teacherGradeLevel.createMany({
            data: data.gradeLevelIds.map((gradeLevelId) => ({
              teacherId: teacher.id,
              gradeLevelId,
            })),
          });
        }

        return identifier;
      }
    );

    revalidateTeacherPaths();
    return { success: true, generatedIdentifier };
  } catch (error) {
    return handleTeacherError(error, "Data Guru");
  }
}

export async function updateTeacherAction(
  teacherId: string,
  input: UpdateTeacherInput
): Promise<TeacherActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);
    const parsed = updateTeacherSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input data guru tidak valid.",
      };
    }

    const existing = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      include: {
        user: {
          include: { staffProfile: true },
        },
      },
    });

    if (!existing) {
      return { success: false, error: "Data guru tidak ditemukan." };
    }

    const data = parsed.data;
    const isAdmin = actor.roles.includes("ADMIN");
    if (data.identifier !== existing.user.identifier && !isAdmin) {
      return {
        success: false,
        error: "Hanya ADMIN yang dapat mengubah identifier guru.",
      };
    }

    const nextPasswordHash = data.password
      ? await hashPassword(data.password)
      : undefined;

    const wasStaff = existing.user.roles.includes(Role.STAFF);
    const isChangingStaffRole = data.isAlsoStaff !== wasStaff;

    if (isChangingStaffRole) {
      const canManageStaffRole = await canActorManageTeacherStaffRole(actor);
      if (!canManageStaffRole) {
        return {
          success: false,
          error:
            "Anda tidak memiliki izin untuk mengubah role STAFF pada akun guru.",
        };
      }
    }

    const effectiveIsAlsoStaff = isChangingStaffRole
      ? data.isAlsoStaff
      : wasStaff;

    // Pertahankan role ADMIN bila akun sudah memilikinya
    const nextRoles: Role[] = [Role.TEACHER];
    if (effectiveIsAlsoStaff) {
      nextRoles.push(Role.STAFF);
    }
    if (existing.user.roles.includes(Role.ADMIN)) {
      nextRoles.push(Role.ADMIN);
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          ...(isAdmin ? { identifier: data.identifier } : {}),
          email: data.email,
          username: data.username,
          fullName: data.fullName,
          gender: data.gender,
          phone: data.phone,
          address: data.address,
          roles: nextRoles,
          ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
        },
      });

      await tx.teacherProfile.update({
        where: { id: teacherId },
        data: { bio: data.bio },
      });

      if (effectiveIsAlsoStaff && !existing.user.staffProfile) {
        await tx.staffProfile.create({
          data: { userId: existing.userId },
        });
      }

      await tx.teacherSubject.deleteMany({ where: { teacherId } });
      if (data.subjectIds.length > 0) {
        await tx.teacherSubject.createMany({
          data: data.subjectIds.map((subjectId) => ({
            teacherId,
            subjectId,
          })),
        });
      }

      await tx.teacherGradeLevel.deleteMany({ where: { teacherId } });
      if (data.gradeLevelIds.length > 0) {
        await tx.teacherGradeLevel.createMany({
          data: data.gradeLevelIds.map((gradeLevelId) => ({
            teacherId,
            gradeLevelId,
          })),
        });
      }
    });

    revalidateTeacherPaths();
    return { success: true };
  } catch (error) {
    return handleTeacherError(error, "Data Guru");
  }
}

export async function toggleTeacherStatusAction(
  teacherId: string
): Promise<TeacherActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true },
    });

    if (!existing) {
      return { success: false, error: "Data guru tidak ditemukan." };
    }

    const result = await safeToggleUserActiveStatus({
      targetUserId: existing.userId,
      actorUserId: actor.id,
      actorIsAdmin: actor.roles.includes("ADMIN"),
    });

    if (!result.success) {
      return result;
    }

    revalidateTeacherPaths();
    revalidatePath("/staff/users");
    return { success: true };
  } catch (error) {
    return handleTeacherError(error, "Status Akun Guru");
  }
}

export async function deleteTeacherAction(
  teacherId: string
): Promise<TeacherActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true },
    });

    if (!existing) {
      return { success: false, error: "Data guru tidak ditemukan." };
    }

    const result = await safeDeleteUserAccount({
      targetUserId: existing.userId,
      actorUserId: actor.id,
      actorIsAdmin: actor.roles.includes("ADMIN"),
    });

    if (!result.success) {
      return result;
    }

    revalidateTeacherPaths();
    revalidatePath("/staff/users");
    revalidatePath("/staff/payroll");
    return { success: true };
  } catch (error) {
    return handleTeacherError(error, "Data Guru");
  }
}

export async function upsertTeacherRateAction(
  input: TeacherRateInput
): Promise<TeacherActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = teacherRateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input tarif guru tidak valid.",
      };
    }

    const { teacherId, educationLevel, effectiveYear, ratePerSession } =
      parsed.data;

    // Setiap kombinasi (guru, jenjang, tahun) disimpan terpisah agar riwayat tahun lama tetap utuh
    await prisma.teacherRate.upsert({
      where: {
        teacherId_educationLevel_effectiveYear: {
          teacherId,
          educationLevel,
          effectiveYear,
        },
      },
      update: { ratePerSession },
      create: {
        teacherId,
        educationLevel,
        effectiveYear,
        ratePerSession,
      },
    });

    revalidateTeacherPaths();
    return { success: true };
  } catch (error) {
    return handleTeacherError(error, "Tarif Guru");
  }
}

export async function deleteTeacherRateAction(
  rateId: string
): Promise<TeacherActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    await prisma.teacherRate.delete({ where: { id: rateId } });
    revalidateTeacherPaths();
    return { success: true };
  } catch (error) {
    return handleTeacherError(error, "Tarif Guru");
  }
}
