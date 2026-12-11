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
  z.string().min(6, "Password minimal 6 karakter.").nullable()
);

const baseStudentFields = {
  identifier: z.string().trim().min(1, "Identifier / NIS siswa wajib diisi."),
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi."),
  gender: z.enum(["MALE", "FEMALE"]).default("MALE"),
  email: optionalEmailSchema,
  username: optionalTextSchema,
  phone: optionalTextSchema,
  address: optionalTextSchema,
  parentName: optionalTextSchema,
  parentPhone: optionalTextSchema,
  monthlyTarget: z.coerce
    .number()
    .int("Target sesi bulanan harus bilangan bulat.")
    .min(1, "Target sesi bulanan minimal 1.")
    .max(60, "Target sesi bulanan maksimal 60.")
    .default(16),
};

export const createStudentSchema = z
  .object({
    ...baseStudentFields,
    password: z.string().min(6, "Password minimal 6 karakter."),
    initialSchoolId: optionalTextSchema,
    initialLevel: educationLevelEnum.default("SD"),
    initialClassName: optionalTextSchema,
    initialAcademicYear: optionalTextSchema,
  })
  .superRefine((data, ctx) => {
    if (data.initialSchoolId) {
      if (!data.initialClassName) {
        ctx.addIssue({
          code: "custom",
          message: "Nama kelas wajib diisi jika sekolah awal dipilih.",
          path: ["initialClassName"],
        });
      }
      if (!data.initialAcademicYear) {
        ctx.addIssue({
          code: "custom",
          message: "Tahun ajaran wajib diisi jika sekolah awal dipilih.",
          path: ["initialAcademicYear"],
        });
      }
    }
  });

export type CreateStudentInput = z.input<typeof createStudentSchema>;

export const updateStudentSchema = z.object({
  ...baseStudentFields,
  password: optionalPasswordSchema,
});

export type UpdateStudentInput = z.input<typeof updateStudentSchema>;

export const academicHistorySchema = z.object({
  studentId: z.string().trim().min(1, "Siswa wajib dipilih."),
  schoolId: z.string().trim().min(1, "Sekolah wajib dipilih."),
  level: educationLevelEnum,
  className: z.string().trim().min(1, "Nama kelas wajib diisi."),
  academicYear: z.string().trim().min(1, "Tahun ajaran wajib diisi."),
});

export type AcademicHistoryInput = z.input<typeof academicHistorySchema>;
