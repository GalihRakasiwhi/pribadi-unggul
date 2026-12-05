import { z } from "zod";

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
