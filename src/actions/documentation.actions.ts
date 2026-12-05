"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { ForbiddenError, requireRole, UnauthorizedError } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteFile, uploadFile, type UploadResult } from "@/lib/storage";
import {
  documentationSchema,
  validateDocumentationFiles,
} from "@/lib/validations/documentation";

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
      return { success: false, error: "Dokumentasi atau foto tidak ditemukan." };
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

function extractFiles(formData: FormData): File[] {
  return formData
    .getAll("files")
    .filter((entry): entry is File => entry instanceof File);
}

async function cleanupUploadedFiles(items: UploadResult[]): Promise<void> {
  if (items.length === 0) {
    return;
  }
  await Promise.allSettled(
    items.map((item) => deleteFile(item.fileKey, item.resourceType))
  );
}

export async function createDocumentationAction(
  formData: FormData
): Promise<DocumentationActionResult> {
  let uploadedItems: UploadResult[] = [];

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

    const files = extractFiles(formData);
    const filesValidation = validateDocumentationFiles(files);
    if (!filesValidation.success) {
      return { success: false, error: filesValidation.error };
    }

    uploadedItems = await Promise.all(
      files.map((file) => uploadFile(file, "activities"))
    );

    await prisma.$transaction(async (tx) => {
      await tx.activityDocumentation.create({
        data: {
          title: parsed.data.title,
          description: parsed.data.description,
          activityDate: new Date(`${parsed.data.activityDate}T00:00:00.000Z`),
          uploadedById: user.id,
          images: {
            create: uploadedItems.map((item) => ({
              fileUrl: item.url,
              fileName: item.fileName,
              publicId: item.fileKey,
            })),
          },
        },
      });
    });

    revalidatePath("/staff/documentations");
    return { success: true };
  } catch (error) {
    await cleanupUploadedFiles(uploadedItems);
    return handleDocumentationError(error);
  }
}

export async function addDocumentationImagesAction(
  documentationId: string,
  formData: FormData
): Promise<DocumentationActionResult> {
  let uploadedItems: UploadResult[] = [];

  try {
    await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.activityDocumentation.findUnique({
      where: { id: documentationId },
      select: { id: true },
    });

    if (!existing) {
      return { success: false, error: "Kegiatan dokumentasi tidak ditemukan." };
    }

    const files = extractFiles(formData);
    const filesValidation = validateDocumentationFiles(files);
    if (!filesValidation.success) {
      return { success: false, error: filesValidation.error };
    }

    uploadedItems = await Promise.all(
      files.map((file) => uploadFile(file, "activities"))
    );

    await prisma.$transaction(async (tx) => {
      await tx.activityDocumentationImage.createMany({
        data: uploadedItems.map((item) => ({
          documentationId,
          fileUrl: item.url,
          fileName: item.fileName,
          publicId: item.fileKey,
        })),
      });
    });

    revalidatePath("/staff/documentations");
    return { success: true };
  } catch (error) {
    await cleanupUploadedFiles(uploadedItems);
    return handleDocumentationError(error);
  }
}

export async function deleteDocumentationImageAction(
  imageId: string
): Promise<DocumentationActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.activityDocumentationImage.findUnique({
      where: { id: imageId },
      select: { id: true, publicId: true },
    });

    if (!existing) {
      return { success: false, error: "Foto dokumentasi tidak ditemukan." };
    }

    await prisma.activityDocumentationImage.delete({ where: { id: imageId } });

    if (existing.publicId) {
      await deleteFile(existing.publicId, "image").catch((storageErr) => {
        console.error("Gagal menghapus foto di storage:", storageErr);
      });
    }

    revalidatePath("/staff/documentations");
    return { success: true };
  } catch (error) {
    return handleDocumentationError(error);
  }
}

export async function deleteDocumentationAction(
  documentationId: string
): Promise<DocumentationActionResult> {
  try {
    await requireRole(["ADMIN", "STAFF"]);

    const existing = await prisma.activityDocumentation.findUnique({
      where: { id: documentationId },
      select: {
        id: true,
        images: { select: { publicId: true } },
      },
    });

    if (!existing) {
      return { success: false, error: "Dokumentasi tidak ditemukan." };
    }

    await prisma.activityDocumentation.delete({
      where: { id: documentationId },
    });

    const publicIds = existing.images
      .map((img) => img.publicId)
      .filter((key): key is string => Boolean(key));

    if (publicIds.length > 0) {
      await Promise.allSettled(
        publicIds.map((publicId) => deleteFile(publicId, "image"))
      );
    }

    revalidatePath("/staff/documentations");
    return { success: true };
  } catch (error) {
    return handleDocumentationError(error);
  }
}
