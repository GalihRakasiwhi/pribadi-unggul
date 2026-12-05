import { z } from "zod";

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

export const attendanceStatusEnum = z.enum(["HADIR", "IZIN", "SAKIT", "ALPA"]);

export const attendanceItemSchema = z.object({
  scheduleStudentId: z.string().trim().min(1, "ID kehadiran siswa wajib ada."),
  status: attendanceStatusEnum,
  notes: z.preprocess(emptyToNull, z.string().nullable()),
});

export const saveAttendanceSchema = z.object({
  scheduleId: z.string().trim().min(1, "ID jadwal wajib ada."),
  items: z
    .array(attendanceItemSchema)
    .min(1, "Minimal ada 1 siswa untuk dicatat kehadirannya."),
});

export type SaveAttendanceInput = z.input<typeof saveAttendanceSchema>;

export const updateSessionReportSchema = z.object({
  scheduleId: z.string().trim().min(1, "ID jadwal wajib ada."),
  topicSummary: z.preprocess(emptyToNull, z.string().nullable()),
  isCompleted: z.boolean(),
  removeMaterial: z.boolean().default(false),
});

export type UpdateSessionReportInput = z.input<typeof updateSessionReportSchema>;
