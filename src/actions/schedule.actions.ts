"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { ForbiddenError, requireRole, UnauthorizedError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  scheduleSchema,
  type ScheduleInput,
} from "@/lib/validations/schedule";

export interface ScheduleActionResult {
  success: boolean;
  error?: string;
}

function toUtcDateRange(dateStr: string): {
  sessionDate: Date;
  dayStart: Date;
  dayEnd: Date;
} {
  const dayStart = new Date(`${dateStr}T00:00:00.000Z`);
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);
  return { sessionDate: dayStart, dayStart, dayEnd };
}

function handleScheduleError(error: unknown): ScheduleActionResult {
  if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
    return { success: false, error: error.message };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2003") {
      return {
        success: false,
        error: "Referensi guru, mapel, jenjang, slot waktu, atau siswa tidak valid.",
      };
    }
    if (error.code === "P2025") {
      return { success: false, error: "Jadwal tidak ditemukan." };
    }
  }

  console.error("Gagal memproses jadwal:", error);
  return {
    success: false,
    error: "Terjadi kesalahan saat memproses jadwal pertemuan.",
  };
}

function revalidateSchedulePaths() {
  revalidatePath("/staff/schedules");
  revalidatePath("/staff");
}

async function hasTeacherConflict(params: {
  teacherId: string;
  sessionTimeId: string;
  dayStart: Date;
  dayEnd: Date;
  excludeScheduleId?: string;
}): Promise<boolean> {
  const existing = await prisma.schedule.findFirst({
    where: {
      teacherId: params.teacherId,
      sessionTimeId: params.sessionTimeId,
      sessionDate: {
        gte: params.dayStart,
        lt: params.dayEnd,
      },
      ...(params.excludeScheduleId
        ? { id: { not: params.excludeScheduleId } }
        : {}),
    },
    select: { id: true },
  });

  return Boolean(existing);
}

export async function createScheduleAction(
  input: ScheduleInput
): Promise<ScheduleActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = scheduleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input jadwal tidak valid.",
      };
    }

    const data = parsed.data;
    const { sessionDate, dayStart, dayEnd } = toUtcDateRange(data.sessionDate);

    const conflict = await hasTeacherConflict({
      teacherId: data.teacherId,
      sessionTimeId: data.sessionTimeId,
      dayStart,
      dayEnd,
    });

    if (conflict) {
      return {
        success: false,
        error:
          "Guru tersebut sudah memiliki jadwal pada tanggal dan slot waktu yang sama.",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.schedule.create({
        data: {
          sessionDate,
          sessionTimeId: data.sessionTimeId,
          gradeLevelId: data.gradeLevelId,
          subjectId: data.subjectId,
          teacherId: data.teacherId,
          notes: data.notes,
          students: {
            create: data.studentIds.map((studentId) => ({ studentId })),
          },
        },
      });
    });

    revalidateSchedulePaths();
    return { success: true };
  } catch (error) {
    return handleScheduleError(error);
  }
}

export async function updateScheduleAction(
  scheduleId: string,
  input: ScheduleInput
): Promise<ScheduleActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = scheduleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input jadwal tidak valid.",
      };
    }

    const data = parsed.data;
    const { sessionDate, dayStart, dayEnd } = toUtcDateRange(data.sessionDate);

    const conflict = await hasTeacherConflict({
      teacherId: data.teacherId,
      sessionTimeId: data.sessionTimeId,
      dayStart,
      dayEnd,
      excludeScheduleId: scheduleId,
    });

    if (conflict) {
      return {
        success: false,
        error:
          "Guru tersebut sudah memiliki jadwal lain pada tanggal dan slot waktu yang sama.",
      };
    }

    await prisma.$transaction(async (tx) => {
      const existingStudents = await tx.scheduleStudent.findMany({
        where: { scheduleId },
        select: { studentId: true },
      });

      const existingIds = new Set(existingStudents.map((s) => s.studentId));
      const nextIds = new Set(data.studentIds);

      const toRemove = [...existingIds].filter((id) => !nextIds.has(id));
      const toAdd = [...nextIds].filter((id) => !existingIds.has(id));

      await tx.schedule.update({
        where: { id: scheduleId },
        data: {
          sessionDate,
          sessionTimeId: data.sessionTimeId,
          gradeLevelId: data.gradeLevelId,
          subjectId: data.subjectId,
          teacherId: data.teacherId,
          notes: data.notes,
        },
      });

      // Sinkronisasi selektif agar status absensi siswa yang tetap ada tidak hilang
      if (toRemove.length > 0) {
        await tx.scheduleStudent.deleteMany({
          where: {
            scheduleId,
            studentId: { in: toRemove },
          },
        });
      }

      if (toAdd.length > 0) {
        await tx.scheduleStudent.createMany({
          data: toAdd.map((studentId) => ({ scheduleId, studentId })),
        });
      }
    });

    revalidateSchedulePaths();
    return { success: true };
  } catch (error) {
    return handleScheduleError(error);
  }
}

export async function deleteScheduleAction(
  scheduleId: string
): Promise<ScheduleActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    await prisma.schedule.delete({ where: { id: scheduleId } });
    revalidateSchedulePaths();
    return { success: true };
  } catch (error) {
    return handleScheduleError(error);
  }
}
