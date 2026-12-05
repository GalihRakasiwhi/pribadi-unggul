"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { ForbiddenError, requireRole, UnauthorizedError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile, uploadFile, type UploadResult } from "@/lib/storage";
import { documentationSchema } from "@/lib/validations/documentation";
import { validateStorageFile } from "@/lib/validations/storage";

export interface DocumentationActionResult {
  success: boolean;
  error?: string;
}

function handleDocumentationError(error: unknown): DocumentationActionResult {
  if (error instanceof UnauthorizedError || error instanceof ForbiddenError) {
    return { success: false, error: error.message };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      return { success: false, error: "Dokumentasi tidak ditemukan." };
    }
  }

  console.error("Gagal memproses dokumentasi kegiatan:", error);
  return {
    success: false,
    error:
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat memproses dokumentasi.",
  };
}

export async function createDocumentationAction(
  formData: FormData
): Promise<DocumentationActionResult> {
  let uploaded: UploadResult | null = null;

  try {
    const user = await requireRole(["ADMIN", "STAFF"]);

    const parsed = documentationSchema.safeParse({
      title: formData.get("title"),
      description: formData.get("description"),
      activityDate: formData.get("activityDate"),
    });

    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Input dokumentasi tidak valid.",
      };
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return { success: false, error: "File foto dokumentasi wajib dipilih." };
    }

    const fileValidation = validateStorageFile(fileEntry, "documentations");
    if (!fileValidation.success) {
      return { success: false, error: fileValidation.error };
    }

    uploaded = await uploadFile(fileEntry, "documentations");

    await prisma.activityDocumentation.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        activityDate: new Date(`${parsed.data.activityDate}T00:00:00.000Z`),
        fileUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileKey: uploaded.fileKey,
        uploadedById: user.id,
      },
    });

    revalidatePath("/staff/documentations");
    return { success: true };
  } catch (error) {
    // Bersihkan file di Cloudinary bila gagal menyimpan metadata ke database
    if (uploaded) {
      await deleteFile(uploaded.fileKey, uploaded.resourceType).catch(
        (cleanupErr) => {
          console.error("Gagal membersihkan file setelah error DB:", cleanupErr);
        }
      );
    }
    return handleDocumentationError(error);
  }
}

export async function deleteDocumentationAction(
  id: string
): Promise<DocumentationActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.activityDocumentation.findUnique({
      where: { id },
      select: { id: true, fileKey: true },
    });

    if (!existing) {
      return { success: false, error: "Dokumentasi tidak ditemukan." };
    }

    await prisma.activityDocumentation.delete({ where: { id } });

    if (existing.fileKey) {
      await deleteFile(existing.fileKey, "image").catch((storageErr) => {
        console.error("Gagal menghapus file dokumentasi di storage:", storageErr);
      });
    }

    revalidatePath("/staff/documentations");
    return { success: true };
  } catch (error) {
    return handleDocumentationError(error);
  }
}
