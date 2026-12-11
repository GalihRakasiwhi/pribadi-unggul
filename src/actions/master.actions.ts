"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { ForbiddenError, requireRole, UnauthorizedError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  gradeLevelSchema,
  schoolSchema,
  sessionTimeSchema,
  subjectSchema,
  type GradeLevelInput,
  type SchoolInput,
  type SessionTimeInput,
  type SubjectInput,
} from "@/lib/validations/master";

export interface MasterActionResult {
  success: boolean;
  error?: string;
}

function handleMasterActionError(
  error: unknown,
  entityLabel: string
): MasterActionResult {
  if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
    return { success: false, error: error.message };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return {
        success: false,
        error: `${entityLabel} dengan nama/label tersebut sudah ada.`,
      };
    }
    if (error.code === "P2003") {
      return {
        success: false,
        error: `${entityLabel} tidak dapat dihapus karena masih digunakan pada data lain.`,
      };
    }
    if (error.code === "P2025") {
      return {
        success: false,
        error: `${entityLabel} tidak ditemukan.`,
      };
    }
  }

  console.error(`Gagal memproses ${entityLabel}:`, error);
  return {
    success: false,
    error: `Terjadi kesalahan saat memproses ${entityLabel}.`,
  };
}

// --- SCHOOL ---

export async function createSchoolAction(
  input: SchoolInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = schoolSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input sekolah tidak valid.",
      };
    }

    await prisma.school.create({ data: parsed.data });
    revalidatePath("/staff/schools");
    revalidatePath("/staff");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Sekolah");
  }
}

export async function updateSchoolAction(
  id: string,
  input: SchoolInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = schoolSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input sekolah tidak valid.",
      };
    }

    await prisma.school.update({ where: { id }, data: parsed.data });
    revalidatePath("/staff/schools");
    revalidatePath("/staff");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Sekolah");
  }
}

export async function deleteSchoolAction(
  id: string
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    await prisma.school.delete({ where: { id } });
    revalidatePath("/staff/schools");
    revalidatePath("/staff");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Sekolah");
  }
}

// --- SUBJECT ---

export async function createSubjectAction(
  input: SubjectInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = subjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input mata pelajaran tidak valid.",
      };
    }

    await prisma.subject.create({ data: parsed.data });
    revalidatePath("/staff/academics");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Mata Pelajaran");
  }
}

export async function updateSubjectAction(
  id: string,
  input: SubjectInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = subjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input mata pelajaran tidak valid.",
      };
    }

    await prisma.subject.update({ where: { id }, data: parsed.data });
    revalidatePath("/staff/academics");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Mata Pelajaran");
  }
}

export async function deleteSubjectAction(
  id: string
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    await prisma.subject.delete({ where: { id } });
    revalidatePath("/staff/academics");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Mata Pelajaran");
  }
}

// --- GRADE LEVEL ---

export async function createGradeLevelAction(
  input: GradeLevelInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = gradeLevelSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input tingkatan kelas tidak valid.",
      };
    }

    await prisma.gradeLevel.create({ data: parsed.data });
    revalidatePath("/staff/academics");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Tingkatan Kelas");
  }
}

export async function updateGradeLevelAction(
  id: string,
  input: GradeLevelInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = gradeLevelSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input tingkatan kelas tidak valid.",
      };
    }

    await prisma.gradeLevel.update({ where: { id }, data: parsed.data });
    revalidatePath("/staff/academics");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Tingkatan Kelas");
  }
}

export async function deleteGradeLevelAction(
  id: string
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    await prisma.gradeLevel.delete({ where: { id } });
    revalidatePath("/staff/academics");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Tingkatan Kelas");
  }
}

// --- SESSION TIME ---

export async function createSessionTimeAction(
  input: SessionTimeInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = sessionTimeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input slot sesi tidak valid.",
      };
    }

    await prisma.sessionTime.create({ data: parsed.data });
    revalidatePath("/staff/session-times");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Slot Sesi");
  }
}

export async function updateSessionTimeAction(
  id: string,
  input: SessionTimeInput
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    const parsed = sessionTimeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input slot sesi tidak valid.",
      };
    }

    await prisma.sessionTime.update({ where: { id }, data: parsed.data });
    revalidatePath("/staff/session-times");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Slot Sesi");
  }
}

export async function deleteSessionTimeAction(
  id: string
): Promise<MasterActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);
    await prisma.sessionTime.delete({ where: { id } });
    revalidatePath("/staff/session-times");
    return { success: true };
  } catch (error) {
    return handleMasterActionError(error, "Slot Sesi");
  }
}
