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
import { selfProfileSchema } from "@/lib/validations/profile";
import { validateStorageFile } from "@/lib/validations/storage";

export interface ProfileActionResult {
  success: boolean;
  error?: string;
}

export async function updateSelfProfileAction(
  formData: FormData
): Promise<ProfileActionResult> {
  let uploaded: UploadResult | null = null;

  try {
    const user = await requireRole(["ADMIN", "STAFF", "TEACHER"]);

    const parsed = selfProfileSchema.safeParse({
      fullName: formData.get("fullName"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      address: formData.get("address"),
      position: formData.get("position"),
      notes: formData.get("notes"),
      bio: formData.get("bio"),
      removeAvatar: formData.get("removeAvatar") === "true",
    });

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Input profil tidak valid.",
      };
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        imagePublicId: true,
        roles: true,
      },
    });

    if (!existingUser) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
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

    const hasStaffAccess =
      existingUser.roles.includes("ADMIN") ||
      existingUser.roles.includes("STAFF");
    const hasTeacherAccess = existingUser.roles.includes("TEACHER");

    // Field administratif (identifier, roles, isActive, TeacherRate) tidak pernah dibaca/diubah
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

      if (hasStaffAccess) {
        await tx.staffProfile.upsert({
          where: { userId: user.id },
          update: {
            position: data.position,
            notes: data.notes,
          },
          create: {
            userId: user.id,
            position: data.position,
            notes: data.notes,
          },
        });
      }

      if (hasTeacherAccess) {
        await tx.teacherProfile.upsert({
          where: { userId: user.id },
          update: {
            bio: data.bio,
          },
          create: {
            userId: user.id,
            bio: data.bio,
          },
        });
      }
    });

    const oldPublicId = existingUser.imagePublicId;
    if ((uploaded || data.removeAvatar) && oldPublicId) {
      await deleteFile(oldPublicId, "image").catch((storageErr) => {
        console.error("Gagal menghapus foto profil lama:", storageErr);
      });
    }

    revalidatePath("/staff/profile");
    revalidatePath("/teacher/profile");
    revalidatePath("/staff");
    revalidatePath("/teacher");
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

    console.error("Gagal memperbarui profil:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat memperbarui profil.",
    };
  }
}
