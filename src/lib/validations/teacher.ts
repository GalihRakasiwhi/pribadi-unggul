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

const optionalPasswordSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .min(6, "Password minimal 6 karakter.")
    .nullable()
);

const baseTeacherFields = {
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi."),
  gender: z.enum(["MALE", "FEMALE"]).default("MALE"),
  email: optionalEmailSchema,
  username: optionalTextSchema,
  phone: optionalTextSchema,
  address: optionalTextSchema,
  bio: optionalTextSchema,
  isAlsoStaff: z.boolean().default(false),
  subjectIds: z.array(z.string().min(1)).default([]),
  gradeLevelIds: z.array(z.string().min(1)).default([]),
};

export const createTeacherSchema = z.object({
  ...baseTeacherFields,
  password: z.string().min(6, "Password minimal 6 karakter."),
});

export type CreateTeacherInput = z.input<typeof createTeacherSchema>;

export const updateTeacherSchema = z.object({
  identifier: z.string().trim().min(1, "Identifier / kode guru wajib diisi."),
  ...baseTeacherFields,
  password: optionalPasswordSchema,
});

export type UpdateTeacherInput = z.input<typeof updateTeacherSchema>;

export const teacherRateSchema = z.object({
  teacherId: z.string().trim().min(1, "Guru wajib dipilih."),
  educationLevel: educationLevelEnum,
  effectiveYear: z.coerce
    .number()
    .int("Tahun berlaku harus berupa bilangan bulat.")
    .min(2020, "Tahun berlaku minimal 2020.")
    .max(2100, "Tahun berlaku maksimal 2100."),
  ratePerSession: z.coerce
    .number()
    .int("Tarif per sesi harus berupa bilangan bulat.")
    .positive("Tarif per sesi harus lebih dari 0."),
});

export type TeacherRateInput = z.input<typeof teacherRateSchema>;
