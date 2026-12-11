import { v2 as cloudinary } from "cloudinary";
import {
  validateStorageFile,
  type StorageFolder,
} from "@/lib/validations/storage";

// Root folder Cloudinary untuk seluruh unggahan project ini (ubah di sini bila perlu)
export const STORAGE_ROOT_FOLDER = process.env.CLOUDINARY_FOLDER || "pribadi-unggul";

export type StorageResourceType = "image" | "raw" | "video";

export interface UploadResult {
  url: string;
  fileKey: string;
  fileName: string;
  mimeType: string;
  size: number;
  resourceType: StorageResourceType;
}

function configureCloudinary(): void {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Kredensial Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) belum dikonfigurasi di .env."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

function normalizeResourceType(value: string | undefined): StorageResourceType {
  if (value === "image" || value === "raw" || value === "video") {
    return value;
  }
  return "raw";
}

/**
 * Mengunggah file (materi guru atau dokumentasi kegiatan) ke Cloudinary
 * di bawah folder `${STORAGE_ROOT_FOLDER}/${folder}` setelah validasi ukuran & MIME type.
 */
export async function uploadFile(
  file: File,
  folder: StorageFolder
): Promise<UploadResult> {
  const validation = validateStorageFile(file, folder);
  if (!validation.success) {
    throw new Error(validation.error);
  }

  configureCloudinary();

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64DataUri = `data:${file.type};base64,${buffer.toString("base64")}`;

  const targetFolder = `${STORAGE_ROOT_FOLDER}/${folder}`;

  const result = await cloudinary.uploader.upload(base64DataUri, {
    folder: targetFolder,
    resource_type: "auto",
    use_filename: true,
    unique_filename: true,
  });

  return {
    url: result.secure_url,
    fileKey: result.public_id,
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
    resourceType: normalizeResourceType(result.resource_type),
  };
}

/**
 * Menghapus file dari Cloudinary berdasarkan `fileKey` (public_id).
 * Jika `resourceType` tidak diketahui, mencoba "image" lalu fallback ke "raw".
 */
export async function deleteFile(
  fileKey: string,
  resourceType?: StorageResourceType
): Promise<void> {
  const trimmedKey = fileKey.trim();
  if (!trimmedKey) {
    throw new Error("fileKey wajib diisi untuk menghapus file.");
  }

  configureCloudinary();

  if (resourceType) {
    await cloudinary.uploader.destroy(trimmedKey, {
      resource_type: resourceType,
    });
    return;
  }

  const imageDestroyResult = await cloudinary.uploader.destroy(trimmedKey, {
    resource_type: "image",
  });

  if (imageDestroyResult.result === "not found") {
    await cloudinary.uploader.destroy(trimmedKey, {
      resource_type: "raw",
    });
  }
}
