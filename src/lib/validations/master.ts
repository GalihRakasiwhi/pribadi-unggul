import { z } from "zod";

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

const optionalUrlSchema = z.preprocess(
  emptyToNull,
  z.string().url("Format URL tidak valid (sertakan http:// atau https://).").nullable()
);

export const educationLevelEnum = z.enum(["SD", "SMP", "SMA"]);
export const schoolStatusEnum = z.enum(["PUBLIC", "PRIVATE"]);

export const schoolSchema = z.object({
  name: z.string().trim().min(1, "Nama sekolah wajib diisi."),
  status: schoolStatusEnum,
  level: educationLevelEnum,
  address: optionalTextSchema,
  maps: optionalTextSchema,
  email: optionalEmailSchema,
  phoneNumber: optionalTextSchema,
  website: optionalUrlSchema,
  linkRef: optionalUrlSchema,
});

export type SchoolInput = z.input<typeof schoolSchema>;

export const subjectSchema = z.object({
  name: z.string().trim().min(1, "Nama mata pelajaran wajib diisi."),
});

export type SubjectInput = z.infer<typeof subjectSchema>;

export const gradeLevelSchema = z.object({
  name: z.string().trim().min(1, "Nama tingkatan kelas wajib diisi."),
  level: educationLevelEnum,
});

export type GradeLevelInput = z.infer<typeof gradeLevelSchema>;

const timeFormatRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const sessionTimeSchema = z
  .object({
    label: z.string().trim().min(1, "Label sesi wajib diisi."),
    startTime: z
      .string()
      .trim()
      .regex(timeFormatRegex, "Jam mulai harus berformat HH:mm."),
    endTime: z
      .string()
      .trim()
      .regex(timeFormatRegex, "Jam selesai harus berformat HH:mm."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "Jam selesai harus lebih besar dari jam mulai.",
    path: ["endTime"],
  });

export type SessionTimeInput = z.infer<typeof sessionTimeSchema>;
