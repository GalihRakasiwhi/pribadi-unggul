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
import { createWithGeneratedIdentifier } from "@/lib/identifier";
import {
  safeDeleteUserAccount,
  safeToggleUserActiveStatus,
} from "@/lib/user-lifecycle";
import {
  academicHistorySchema,
  createStudentSchema,
  updateStudentSchema,
  type AcademicHistoryInput,
  type CreateStudentInput,
  type UpdateStudentInput,
} from "@/lib/validations/student";

export interface StudentActionResult {
  success: boolean;
  error?: string;
  generatedIdentifier?: string;
}

function handleStudentError(
  error: unknown,
  contextLabel: string
): StudentActionResult {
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
        error: "Referensi sekolah atau siswa tidak ditemukan.",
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

function revalidateStudentPaths() {
  revalidatePath("/staff/students");
  revalidatePath("/staff");
}

export async function createStudentAction(
  input: CreateStudentInput
): Promise<StudentActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = createStudentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input data siswa tidak valid.",
      };
    }

    const data = parsed.data;
    const passwordHash = await hashPassword(data.password);

    const generatedIdentifier = await createWithGeneratedIdentifier(
      [Role.STUDENT],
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
            roles: [Role.STUDENT],
            isActive: true,
          },
        });

        const student = await tx.studentProfile.create({
          data: {
            userId: user.id,
            parentName: data.parentName,
            parentPhone: data.parentPhone,
            monthlyTarget: data.monthlyTarget,
          },
        });

        if (
          data.initialSchoolId &&
          data.initialClassName &&
          data.initialAcademicYear
        ) {
          await tx.studentAcademicHistory.create({
            data: {
              studentId: student.id,
              schoolId: data.initialSchoolId,
              level: data.initialLevel,
              className: data.initialClassName,
              academicYear: data.initialAcademicYear,
              isCurrent: true,
            },
          });
        }

        return identifier;
      }
    );

    revalidateStudentPaths();
    return { success: true, generatedIdentifier };
  } catch (error) {
    return handleStudentError(error, "Data Siswa");
  }
}

export async function updateStudentAction(
  studentId: string,
  input: UpdateStudentInput
): Promise<StudentActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);
    const parsed = updateStudentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input data siswa tidak valid.",
      };
    }

    const existing = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: {
        userId: true,
        user: {
          select: { identifier: true },
        },
      },
    });

    if (!existing) {
      return { success: false, error: "Data siswa tidak ditemukan." };
    }

    const data = parsed.data;
    const isAdmin = actor.roles.includes("ADMIN");
    if (data.identifier !== existing.user.identifier && !isAdmin) {
      return {
        success: false,
        error: "Hanya ADMIN yang dapat mengubah identifier siswa.",
      };
    }

    const nextPasswordHash = data.password
      ? await hashPassword(data.password)
      : undefined;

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
          ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
        },
      });

      await tx.studentProfile.update({
        where: { id: studentId },
        data: {
          parentName: data.parentName,
          parentPhone: data.parentPhone,
          monthlyTarget: data.monthlyTarget,
        },
      });
    });

    revalidateStudentPaths();
    return { success: true };
  } catch (error) {
    return handleStudentError(error, "Data Siswa");
  }
}

export async function toggleStudentStatusAction(
  studentId: string
): Promise<StudentActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { userId: true },
    });

    if (!existing) {
      return { success: false, error: "Data siswa tidak ditemukan." };
    }

    const result = await safeToggleUserActiveStatus({
      targetUserId: existing.userId,
      actorUserId: actor.id,
      actorIsAdmin: actor.roles.includes("ADMIN"),
    });

    if (!result.success) {
      return result;
    }

    revalidateStudentPaths();
    revalidatePath("/staff/users");
    return { success: true };
  } catch (error) {
    return handleStudentError(error, "Status Akun Siswa");
  }
}

export async function deleteStudentAction(
  studentId: string
): Promise<StudentActionResult> {
  try {
    const actor = await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.studentProfile.findUnique({
      where: { id: studentId },
      select: { userId: true },
    });

    if (!existing) {
      return { success: false, error: "Data siswa tidak ditemukan." };
    }

    const result = await safeDeleteUserAccount({
      targetUserId: existing.userId,
      actorUserId: actor.id,
      actorIsAdmin: actor.roles.includes("ADMIN"),
    });

    if (!result.success) {
      return result;
    }

    revalidateStudentPaths();
    revalidatePath("/staff/users");
    revalidatePath("/staff/schedules");
    return { success: true };
  } catch (error) {
    return handleStudentError(error, "Data Siswa");
  }
}

/**
 * Menambahkan riwayat sekolah & kelas aktif baru dengan menonaktifkan
 * status isCurrent pada riwayat lama dalam satu transaksi agar histori tetap utuh.
 */
export async function addAcademicHistoryAction(
  input: AcademicHistoryInput
): Promise<StudentActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = academicHistorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Input riwayat akademik tidak valid.",
      };
    }

    const { studentId, schoolId, level, className, academicYear } = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.studentAcademicHistory.updateMany({
        where: { studentId, isCurrent: true },
        data: { isCurrent: false },
      });

      await tx.studentAcademicHistory.create({
        data: {
          studentId,
          schoolId,
          level,
          className,
          academicYear,
          isCurrent: true,
        },
      });
    });

    revalidateStudentPaths();
    return { success: true };
  } catch (error) {
    return handleStudentError(error, "Riwayat Akademik Siswa");
  }
}
