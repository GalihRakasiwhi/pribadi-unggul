import { z } from "zod";

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

const dateStringRegex = /^\d{4}-\d{2}-\d{2}$/;

export const scheduleSchema = z.object({
  sessionDate: z
    .string()
    .trim()
    .regex(dateStringRegex, "Format tanggal harus YYYY-MM-DD.")
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), {
      message: "Tanggal pertemuan tidak valid.",
    }),
  sessionTimeId: z.string().trim().min(1, "Slot waktu sesi wajib dipilih."),
  gradeLevelId: z.string().trim().min(1, "Tingkatan kelas wajib dipilih."),
  subjectId: z.string().trim().min(1, "Mata pelajaran wajib dipilih."),
  teacherId: z.string().trim().min(1, "Guru wajib dipilih."),
  studentIds: z
    .array(z.string().trim().min(1))
    .transform((ids) => Array.from(new Set(ids)))
    .refine((ids) => ids.length >= 1, {
      message: "Pilih minimal 1 siswa untuk jadwal pertemuan.",
    }),
  notes: z.preprocess(emptyToNull, z.string().nullable()),
});

export type ScheduleInput = z.input<typeof scheduleSchema>;
