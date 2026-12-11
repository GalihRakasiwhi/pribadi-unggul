"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  type AuthUser,
  ForbiddenError,
  requireRole,
  UnauthorizedError,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile, uploadFile, type UploadResult } from "@/lib/storage";
import {
  saveAttendanceSchema,
  updateSessionReportSchema,
  type SaveAttendanceInput,
} from "@/lib/validations/attendance";
import { validateStorageFile } from "@/lib/validations/storage";

export interface AttendanceActionResult {
  success: boolean;
  error?: string;
}

/**
 * Mengizinkan ADMIN, STAFF dengan flag `canAssistSessionInput === true`,
 * serta TEACHER pemilik jadwal tersebut.
 */
async function canManageScheduleSession(
  user: AuthUser,
  scheduleTeacherId: string
): Promise<boolean> {
  if (user.roles.includes("ADMIN")) {
    return true;
  }

  if (user.roles.includes("STAFF")) {
    const staffProfile = await prisma.staffProfile.findUnique({
      where: { userId: user.id },
      select: { canAssistSessionInput: true },
    });
    if (staffProfile?.canAssistSessionInput) {
      return true;
    }
  }

  if (user.roles.includes("TEACHER")) {
    const teacherProfile = await prisma.teacherProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (teacherProfile?.id === scheduleTeacherId) {
      return true;
    }
  }

  return false;
}

function revalidateSessionPaths() {
  revalidatePath("/teacher/schedules");
  revalidatePath("/staff/schedules");
  revalidatePath("/teacher/payroll");
  revalidatePath("/staff/payroll");
  revalidatePath("/teacher");
  revalidatePath("/staff");
}

export async function saveAttendanceAction(
  input: SaveAttendanceInput
): Promise<AttendanceActionResult> {
  try {
    const user = await requireRole(["ADMIN", "STAFF", "TEACHER"]);

    const parsed = saveAttendanceSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Data absensi tidak valid.",
      };
    }

    const { scheduleId, items } = parsed.data;

    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, teacherId: true },
    });

    if (!schedule) {
      return { success: false, error: "Jadwal pertemuan tidak ditemukan." };
    }

    const allowed = await canManageScheduleSession(user, schedule.teacherId);
    if (!allowed) {
      return {
        success: false,
        error: "Anda tidak memiliki izin untuk mengubah absensi jadwal ini.",
      };
    }

    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        await tx.scheduleStudent.updateMany({
          where: {
            id: item.scheduleStudentId,
            scheduleId,
          },
          data: {
            status: item.status,
            notes: item.notes,
          },
        });
      }
    });

    revalidateSessionPaths();
    return { success: true };
  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
      return { success: false, error: error.message };
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return { success: false, error: "Data kehadiran tidak ditemukan." };
      }
    }

    console.error("Gagal menyimpan absensi:", error);
    return {
      success: false,
      error: "Terjadi kesalahan saat menyimpan absensi siswa.",
    };
  }
}

export async function updateSessionReportAction(
  formData: FormData
): Promise<AttendanceActionResult> {
  let uploaded: UploadResult | null = null;

  try {
    const user = await requireRole(["ADMIN", "STAFF", "TEACHER"]);

    const parsed = updateSessionReportSchema.safeParse({
      scheduleId: formData.get("scheduleId"),
      topicSummary: formData.get("topicSummary"),
      isCompleted: formData.get("isCompleted") === "true",
      removeMaterial: formData.get("removeMaterial") === "true",
    });

    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ??
          "Data materi dan status sesi tidak valid.",
      };
    }

    const { scheduleId, topicSummary, isCompleted, removeMaterial } =
      parsed.data;

    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, teacherId: true, materialPublicId: true },
    });

    if (!schedule) {
      return { success: false, error: "Jadwal pertemuan tidak ditemukan." };
    }

    const allowed = await canManageScheduleSession(user, schedule.teacherId);
    if (!allowed) {
      return {
        success: false,
        error: "Anda tidak memiliki izin untuk memperbarui jadwal ini.",
      };
    }

    const fileEntry = formData.get("file");
    const hasNewFile = fileEntry instanceof File && fileEntry.size > 0;

    if (hasNewFile) {
      const fileCheck = validateStorageFile(fileEntry, "materials");
      if (!fileCheck.success) {
        return { success: false, error: fileCheck.error };
      }
      uploaded = await uploadFile(fileEntry, "materials");
    }

    const materialUpdateData = uploaded
      ? {
          materialUrl: uploaded.url,
          materialName: uploaded.fileName,
          materialPublicId: uploaded.fileKey,
        }
      : removeMaterial
        ? {
            materialUrl: null,
            materialName: null,
            materialPublicId: null,
          }
        : {};

    await prisma.schedule.update({
      where: { id: scheduleId },
      data: {
        topicSummary,
        isCompleted,
        ...materialUpdateData,
      },
    });

    // Hapus file materi lama di Cloudinary bila diganti atau dihapus
    if ((uploaded || removeMaterial) && schedule.materialPublicId) {
      await deleteFile(schedule.materialPublicId).catch((storageErr) => {
        console.error(
          "Gagal menghapus file materi lama di storage:",
          storageErr
        );
      });
    }

    revalidateSessionPaths();
    return { success: true };
  } catch (error) {
    // Bersihkan file baru bila update DB gagal setelah upload berhasil
    if (uploaded) {
      await deleteFile(uploaded.fileKey, uploaded.resourceType).catch(
        (cleanupErr) => {
          console.error(
            "Gagal membersihkan file materi setelah error DB:",
            cleanupErr
          );
        }
      );
    }

    if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
      return { success: false, error: error.message };
    }

    console.error("Gagal memperbarui materi & status sesi:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat menyimpan materi & status sesi.",
    };
  }
}
