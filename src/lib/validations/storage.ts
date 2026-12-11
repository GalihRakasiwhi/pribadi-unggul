import { z } from "zod";

export const STORAGE_FOLDERS = [
  "materials",
  "documentations",
  "activities",
  "avatars",
] as const;
export type StorageFolder = (typeof STORAGE_FOLDERS)[number];

export const storageFolderSchema = z.enum(STORAGE_FOLDERS);

const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

const MATERIAL_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ...IMAGE_MIME_TYPES,
] as const;

export const ALLOWED_MIME_TYPES: Record<StorageFolder, readonly string[]> = {
  materials: MATERIAL_MIME_TYPES,
  documentations: IMAGE_MIME_TYPES,
  activities: IMAGE_MIME_TYPES,
  avatars: IMAGE_MIME_TYPES,
};

export const MAX_FILE_SIZE_BYTES: Record<StorageFolder, number> = {
  materials: 10 * 1024 * 1024, // 10 MB
  documentations: 5 * 1024 * 1024, // 5 MB
  activities: 5 * 1024 * 1024, // 5 MB per foto
  avatars: 2 * 1024 * 1024, // 2 MB
};

export const fileMetadataSchema = z
  .object({
    folder: storageFolderSchema,
    name: z.string().trim().min(1, "Nama file wajib ada."),
    type: z.string().trim().min(1, "Tipe file (MIME type) tidak dikenali."),
    size: z.number().positive("File tidak boleh kosong."),
  })
  .superRefine((data, ctx) => {
    const allowedTypes = ALLOWED_MIME_TYPES[data.folder];
    if (!allowedTypes.includes(data.type)) {
      ctx.addIssue({
        code: "custom",
        message:
          data.folder === "documentations" ||
          data.folder === "activities" ||
          data.folder === "avatars"
            ? "Foto hanya mendukung gambar JPEG, PNG, atau WebP."
            : "Tipe file materi tidak didukung. Gunakan PDF, dokumen Office, atau gambar (JPEG/PNG/WebP).",
        path: ["type"],
      });
    }

    const maxSize = MAX_FILE_SIZE_BYTES[data.folder];
    if (data.size > maxSize) {
      const maxSizeMb = Math.round(maxSize / (1024 * 1024));
      ctx.addIssue({
        code: "custom",
        message: `Ukuran file melebihi batas maksimum ${maxSizeMb} MB.`,
        path: ["size"],
      });
    }
  });

export function validateStorageFile(
  file: File,
  folder: StorageFolder
): { success: true } | { success: false; error: string } {
  const parsed = fileMetadataSchema.safeParse({
    folder,
    name: file.name,
    type: file.type,
    size: file.size,
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "File tidak valid.",
    };
  }

  return { success: true };
}
