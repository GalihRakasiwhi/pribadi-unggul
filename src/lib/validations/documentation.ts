import { z } from "zod";
import { validateStorageFile } from "@/lib/validations/storage";

export const MAX_DOCUMENTATION_FILES = 10;

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

export const documentationSchema = z.object({
  title: z.string().trim().min(1, "Judul kegiatan wajib diisi."),
  description: z.preprocess(emptyToNull, z.string().nullable()),
  activityDate: z
    .string()
    .trim()
    .regex(dateStringRegex, "Format tanggal harus YYYY-MM-DD.")
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), {
      message: "Tanggal kegiatan tidak valid.",
    }),
});

export type DocumentationInput = z.input<typeof documentationSchema>;

export const documentationFilesCountSchema = z
  .array(z.unknown())
  .min(1, "Pilih minimal 1 foto dokumentasi.")
  .max(
    MAX_DOCUMENTATION_FILES,
    `Maksimal ${MAX_DOCUMENTATION_FILES} foto per unggahan.`
  );

export function validateDocumentationFiles(
  files: File[]
): { success: true } | { success: false; error: string } {
  const countCheck = documentationFilesCountSchema.safeParse(files);
  if (!countCheck.success) {
    return {
      success: false,
      error: countCheck.error.issues[0]?.message ?? "Jumlah foto tidak valid.",
    };
  }

  for (const file of files) {
    const fileCheck = validateStorageFile(file, "activities");
    if (!fileCheck.success) {
      return {
        success: false,
        error: `${file.name}: ${fileCheck.error}`,
      };
    }
  }

  return { success: true };
}
