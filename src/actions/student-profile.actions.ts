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
import { studentSelfProfileSchema } from "@/lib/validations/student-profile";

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
          select: { imagePublicId: true },
        },
      },
    });

    if (!existing) {
      return {
        success: false,
        error: "Profil siswa untuk akun Anda belum tersedia.",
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
