import { z } from "zod";
import { educationLevelEnum } from "@/lib/validations/master";

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

const optionalTextSchema = z.preprocess(emptyToNull, z.string().nullable());

const optionalEmailSchema = z.preprocess(
  emptyToNull,
  z.string().email("Format email tidak valid.").nullable()
);

export const studentSelfProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi."),
  email: optionalEmailSchema,
  phone: optionalTextSchema,
  address: optionalTextSchema,
  parentName: optionalTextSchema,
  parentPhone: optionalTextSchema,
  removeAvatar: z.boolean().default(false),
});

export type StudentSelfProfileInput = z.input<typeof studentSelfProfileSchema>;

export const studentAcademicHistorySchema = z.object({
  schoolId: z.string().trim().min(1, "Sekolah wajib dipilih."),
  level: educationLevelEnum,
  className: z.string().trim().min(1, "Nama kelas wajib diisi."),
  academicYear: z.string().trim().min(1, "Tahun ajaran wajib diisi."),
  isCurrent: z.boolean().default(true),
});

export type StudentAcademicHistoryInput = z.input<
  typeof studentAcademicHistorySchema
>;
