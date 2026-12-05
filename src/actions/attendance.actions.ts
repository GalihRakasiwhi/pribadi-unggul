"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  ForbiddenError,
  requireRole,
  UnauthorizedError,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  saveAttendanceSchema,
  type SaveAttendanceInput,
} from "@/lib/validations/attendance";

export interface AttendanceActionResult {
  success: boolean;
  error?: string;
}

export async function saveAttendanceAction(
  input: SaveAttendanceInput
): Promise<AttendanceActionResult> {
  try {
    const user = await requireRole(["TEACHER"]);

    const parsed = saveAttendanceSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Data absensi tidak valid.",
      };
    }

    const teacherProfile = await prisma.teacherProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    if (!teacherProfile) {
      return {
        success: false,
        error: "Profil guru untuk akun Anda belum tersedia.",
      };
    }

    const { scheduleId, items } = parsed.data;

    // Pastikan jadwal benar-benar milik guru yang sedang login (anti-IDOR)
    const schedule = await prisma.schedule.findUnique({
      where: { id: scheduleId },
      select: { id: true, teacherId: true },
    });

    if (!schedule) {
      return { success: false, error: "Jadwal pertemuan tidak ditemukan." };
    }

    if (schedule.teacherId !== teacherProfile.id) {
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

    revalidatePath("/teacher/schedules");
    revalidatePath("/teacher");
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
