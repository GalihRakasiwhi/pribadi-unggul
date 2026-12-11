"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  ForbiddenError,
  hashPassword,
  requireRole,
  UnauthorizedError,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile, uploadFile, type UploadResult } from "@/lib/storage";
import {
  changeOwnPasswordSchema,
  selfProfileSchema,
  type ChangeOwnPasswordInput,
} from "@/lib/validations/profile";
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
      identifier: formData.has("identifier")
        ? formData.get("identifier")
        : undefined,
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
        identifier: true,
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
    const isAdmin = existingUser.roles.includes("ADMIN");
    const nextIdentifier = data.identifier;
    const isChangingIdentifier =
      nextIdentifier !== undefined &&
      nextIdentifier !== null &&
      nextIdentifier !== existingUser.identifier;

    if (isChangingIdentifier && !isAdmin) {
      return {
        success: false,
        error: "Hanya ADMIN yang dapat mengubah identifier akun.",
      };
    }

    if (isAdmin && formData.has("identifier") && nextIdentifier === null) {
      return {
        success: false,
        error: "Identifier tidak boleh dikosongkan.",
      };
    }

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

    // Field administratif (roles, isActive, TeacherRate) tidak pernah diubah di sini;
    // kolom identifier hanya boleh diubah oleh akun dengan role ADMIN.
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          ...(isAdmin && isChangingIdentifier
            ? { identifier: nextIdentifier }
            : {}),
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
    revalidatePath("/staff/users");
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
          error: "Identifier atau email tersebut sudah digunakan oleh akun lain.",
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

export async function changeOwnPasswordAction(
  input: ChangeOwnPasswordInput
): Promise<ProfileActionResult> {
  try {
    const user = await requireRole(["ADMIN", "STAFF", "TEACHER", "STUDENT"]);

    const parsed = changeOwnPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input perubahan password tidak valid.",
      };
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        passwordHash: true,
        isActive: true,
      },
    });

    if (!existingUser || !existingUser.isActive) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    const isCurrentValid = await verifyPassword(
      parsed.data.currentPassword,
      existingUser.passwordHash
    );
    if (!isCurrentValid) {
      return {
        success: false,
        error: "Password saat ini tidak sesuai.",
      };
    }

    const nextPasswordHash = await hashPassword(parsed.data.newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: nextPasswordHash },
    });

    return { success: true };
  } catch (error) {
    if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
      return { success: false, error: error.message };
    }

    console.error("Gagal mengubah password akun:", error);
    return {
      success: false,
      error: "Terjadi kesalahan saat mengubah password.",
    };
  }
}
