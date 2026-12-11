"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  ForbiddenError,
  requireRole,
  UnauthorizedError,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile, uploadFile, type UploadResult } from "@/lib/storage";
import { validateStorageFile } from "@/lib/validations/storage";
import {
  studentAcademicHistorySchema,
  studentSelfProfileSchema,
  type StudentAcademicHistoryInput,
} from "@/lib/validations/student-profile";

export interface StudentProfileActionResult {
  success: boolean;
  error?: string;
}

export async function updateStudentSelfProfileAction(
  formData: FormData
): Promise<StudentProfileActionResult> {
  let uploaded: UploadResult | null = null;

  try {
    const user = await requireRole(["STUDENT"]);

    const parsed = studentSelfProfileSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      address: formData.get("address"),
      parentName: formData.get("parentName"),
      parentPhone: formData.get("parentPhone"),
      removeAvatar: formData.get("removeAvatar") === "true",
    });

    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input profil siswa tidak valid.",
      };
    }

    const existing = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: {
        id: true,
        user: {
          select: {
            identifier: true,
            imagePublicId: true,
          },
        },
      },
    });

    if (!existing) {
      return {
        success: false,
        error: "Profil siswa untuk akun Anda belum tersedia.",
      };
    }

    const rawIdentifier = formData.get("identifier");
    if (
      typeof rawIdentifier === "string" &&
      rawIdentifier.trim().length > 0 &&
      rawIdentifier.trim() !== existing.user.identifier &&
      !user.roles.includes("ADMIN")
    ) {
      return {
        success: false,
        error: "Hanya ADMIN yang dapat mengubah identifier akun.",
      };
    }

    const fileEntry = formData.get("file");
    const hasNewFile = fileEntry instanceof File && fileEntry.size > 0;

    if (hasNewFile) {
      const fileCheck = validateStorageFile(fileEntry, "avatars");
      if (!fileCheck.success) {
        return { success: false, error: fileCheck.error };
      }
      uploaded = await uploadFile(fileEntry, "avatars");
    }

    const data = parsed.data;
    const avatarUpdateData = uploaded
      ? {
          image: uploaded.url,
          imagePublicId: uploaded.fileKey,
        }
      : data.removeAvatar
        ? {
            image: null,
            imagePublicId: null,
          }
        : {};

    // Hanya field profil yang diizinkan; identifier & monthlyTarget tetap terkunci
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          address: data.address,
          ...avatarUpdateData,
        },
      });

      await tx.studentProfile.update({
        where: { id: existing.id },
        data: {
          parentName: data.parentName,
          parentPhone: data.parentPhone,
        },
      });
    });

    const oldPublicId = existing.user.imagePublicId;
    if ((uploaded || data.removeAvatar) && oldPublicId) {
      await deleteFile(oldPublicId, "image").catch((storageErr) => {
        console.error("Gagal menghapus foto profil lama:", storageErr);
      });
    }

    revalidatePath("/student/profile");
    revalidatePath("/student");
    return { success: true };
  } catch (error) {
    if (uploaded) {
      await deleteFile(uploaded.fileKey, uploaded.resourceType).catch(
        (cleanupErr) => {
          console.error(
            "Gagal membersihkan foto profil baru setelah error DB:",
            cleanupErr
          );
        }
      );
    }

    if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
      return { success: false, error: error.message };
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return {
          success: false,
          error: "Email tersebut sudah digunakan oleh akun lain.",
        };
      }
    }

    console.error("Gagal memperbarui profil siswa:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui profil.",
    };
  }
}

function revalidateStudentAcademicPaths() {
  revalidatePath("/student/academic-history");
  revalidatePath("/student");
  revalidatePath("/staff/students");
}

function handleAcademicHistoryError(
  error: unknown
): StudentProfileActionResult {
  if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
    return { success: false, error: error.message };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2003") {
      return { success: false, error: "Sekolah yang dipilih tidak valid." };
    }
    if (error.code === "P2025") {
      return { success: false, error: "Riwayat sekolah tidak ditemukan." };
    }
  }

  console.error("Gagal memproses riwayat sekolah siswa:", error);
  return {
    success: false,
    error: "Terjadi kesalahan saat memproses riwayat sekolah.",
  };
}

export async function createStudentSelfAcademicHistoryAction(
  input: StudentAcademicHistoryInput
): Promise<StudentProfileActionResult> {
  try {
    const user = await requireRole(["STUDENT"]);
    const parsed = studentAcademicHistorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Input riwayat sekolah tidak valid.",
      };
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!studentProfile) {
      return {
        success: false,
        error: "Profil siswa untuk akun Anda belum tersedia.",
      };
    }

    const data = parsed.data;

    // Jika entri baru ditandai aktif, nonaktifkan riwayat aktif lama dalam transaksi
    await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.studentAcademicHistory.updateMany({
          where: { studentId: studentProfile.id, isCurrent: true },
          data: { isCurrent: false },
        });
      }

      await tx.studentAcademicHistory.create({
        data: {
          studentId: studentProfile.id,
          schoolId: data.schoolId,
          level: data.level,
          className: data.className,
          academicYear: data.academicYear,
          isCurrent: data.isCurrent,
        },
      });
    });

    revalidateStudentAcademicPaths();
    return { success: true };
  } catch (error) {
    return handleAcademicHistoryError(error);
  }
}

export async function updateStudentSelfAcademicHistoryAction(
  historyId: string,
  input: StudentAcademicHistoryInput
): Promise<StudentProfileActionResult> {
  try {
    const user = await requireRole(["STUDENT"]);
    const parsed = studentAcademicHistorySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Input riwayat sekolah tidak valid.",
      };
    }

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!studentProfile) {
      return {
        success: false,
        error: "Profil siswa untuk akun Anda belum tersedia.",
      };
    }

    const existing = await prisma.studentAcademicHistory.findUnique({
      where: { id: historyId },
      select: { id: true, studentId: true },
    });

    if (!existing) {
      return { success: false, error: "Riwayat sekolah tidak ditemukan." };
    }

    // Pastikan siswa hanya dapat mengubah riwayat miliknya sendiri (anti-IDOR)
    if (existing.studentId !== studentProfile.id) {
      return {
        success: false,
        error: "Anda tidak memiliki izin untuk mengubah riwayat ini.",
      };
    }

    const data = parsed.data;

    await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.studentAcademicHistory.updateMany({
          where: {
            studentId: studentProfile.id,
            isCurrent: true,
            id: { not: historyId },
          },
          data: { isCurrent: false },
        });
      }

      await tx.studentAcademicHistory.update({
        where: { id: historyId },
        data: {
          schoolId: data.schoolId,
          level: data.level,
          className: data.className,
          academicYear: data.academicYear,
          isCurrent: data.isCurrent,
        },
      });
    });

    revalidateStudentAcademicPaths();
    return { success: true };
  } catch (error) {
    return handleAcademicHistoryError(error);
  }
}

export async function setCurrentAcademicHistoryAction(
  historyId: string
): Promise<StudentProfileActionResult> {
  try {
    const user = await requireRole(["STUDENT"]);

    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!studentProfile) {
      return {
        success: false,
        error: "Profil siswa untuk akun Anda belum tersedia.",
      };
    }

    const existing = await prisma.studentAcademicHistory.findUnique({
      where: { id: historyId },
      select: { id: true, studentId: true },
    });

    if (!existing) {
      return { success: false, error: "Riwayat sekolah tidak ditemukan." };
    }

    if (existing.studentId !== studentProfile.id) {
      return {
        success: false,
        error: "Anda tidak memiliki izin untuk mengubah riwayat ini.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.studentAcademicHistory.updateMany({
        where: {
          studentId: studentProfile.id,
          isCurrent: true,
          id: { not: historyId },
        },
        data: { isCurrent: false },
      });

      await tx.studentAcademicHistory.update({
        where: { id: historyId },
        data: { isCurrent: true },
      });
    });

    revalidateStudentAcademicPaths();
    return { success: true };
  } catch (error) {
    return handleAcademicHistoryError(error);
  }
}
