"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, FileText, Trash2, Upload } from "lucide-react";
import {
  saveAttendanceAction,
  updateSessionReportAction,
} from "@/actions/attendance.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AttendanceStatus } from "@/generated/prisma/enums";
import {
  saveAttendanceSchema,
  updateSessionReportSchema,
} from "@/lib/validations/attendance";
import { validateStorageFile } from "@/lib/validations/storage";

export interface SessionEditorStudentItem {
  id: string; // ScheduleStudent.id
  fullName: string;
  identifier: string;
  status: AttendanceStatus;
  notes: string | null;
}

export interface SessionEditorScheduleData {
  id: string;
  topicSummary: string | null;
  materialUrl: string | null;
  materialName: string | null;
  isCompleted: boolean;
  students: SessionEditorStudentItem[];
}

const ATTENDANCE_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "HADIR", label: "Hadir" },
  { value: "IZIN", label: "Izin" },
  { value: "SAKIT", label: "Sakit" },
  { value: "ALPA", label: "Alpa" },
];

interface ScheduleSessionEditorProps {
  schedule: SessionEditorScheduleData;
}

export function ScheduleSessionEditor({
  schedule,
}: ScheduleSessionEditorProps) {
  const router = useRouter();

  const [drafts, setDrafts] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >(() => {
    const initial: Record<string, { status: AttendanceStatus; notes: string }> =
      {};
    for (const s of schedule.students) {
      initial[s.id] = { status: s.status, notes: s.notes ?? "" };
    }
    return initial;
  });

  const [topicSummary, setTopicSummary] = useState(
    schedule.topicSummary ?? ""
  );
  const [isCompleted, setIsCompleted] = useState(schedule.isCompleted);
  const [removeMaterial, setRemoveMaterial] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [isSavingAttendance, setIsSavingAttendance] = useState(false);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  function updateDraft(
    scheduleStudentId: string,
    patch: Partial<{ status: AttendanceStatus; notes: string }>
  ) {
    setDrafts((prev) => ({
      ...prev,
      [scheduleStudentId]: {
        status: prev[scheduleStudentId]?.status ?? "HADIR",
        notes: prev[scheduleStudentId]?.notes ?? "",
        ...patch,
      },
    }));
  }

  async function handleSaveAttendance() {
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      scheduleId: schedule.id,
      items: schedule.students.map((s) => ({
        scheduleStudentId: s.id,
        status: drafts[s.id]?.status ?? s.status,
        notes: drafts[s.id]?.notes ?? s.notes ?? "",
      })),
    };

    const parsed = saveAttendanceSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Data absensi tidak valid."
      );
      return;
    }

    setIsSavingAttendance(true);
    try {
      const result = await saveAttendanceAction(payload);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal menyimpan absensi.");
        return;
      }

      setSuccessMsg("Absensi siswa berhasil disimpan.");
      router.refresh();
    } finally {
      setIsSavingAttendance(false);
    }
  }

  async function handleSaveReport() {
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = updateSessionReportSchema.safeParse({
      scheduleId: schedule.id,
      topicSummary,
      isCompleted,
      removeMaterial,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ??
          "Data materi & status sesi tidak valid."
      );
      return;
    }

    if (file) {
      const fileCheck = validateStorageFile(file, "materials");
      if (!fileCheck.success) {
        setErrorMsg(fileCheck.error);
        return;
      }
    }

    const formData = new FormData();
    formData.set("scheduleId", schedule.id);
    formData.set("topicSummary", parsed.data.topicSummary ?? "");
    formData.set("isCompleted", String(parsed.data.isCompleted));
    formData.set("removeMaterial", String(parsed.data.removeMaterial));
    if (file) {
      formData.set("file", file);
    }

    setIsSavingReport(true);
    try {
      const result = await updateSessionReportAction(formData);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal menyimpan materi & status sesi.");
        return;
      }

      setRemoveMaterial(false);
      setFile(null);
      setSuccessMsg("Ringkasan materi dan status sesi berhasil disimpan.");
      router.refresh();
    } finally {
      setIsSavingReport(false);
    }
  }

  return (
    <div className="mt-4 space-y-5 border-t pt-4">
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="rounded-lg border border-brand-teal/20 bg-brand-teal-soft px-3.5 py-2.5 text-sm text-brand-teal-soft-foreground"
        >
          {successMsg}
        </div>
      )}

      {/* Section Absensi Siswa */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Kehadiran Siswa</h3>
        {schedule.students.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada siswa yang dijadwalkan pada sesi ini.
          </p>
        ) : (
          <>
            <div className="divide-y rounded-lg border">
              {schedule.students.map((student) => {
                const draft = drafts[student.id] ?? {
                  status: student.status,
                  notes: student.notes ?? "",
                };

                return (
                  <div
                    key={student.id}
                    className="grid grid-cols-1 gap-3 p-3 md:grid-cols-12 md:items-center"
                  >
                    <div className="md:col-span-4">
                      <p className="text-sm font-medium">{student.fullName}</p>
                      <p className="text-xs text-muted-foreground">
                        {student.identifier}
                      </p>
                    </div>

                    <div className="md:col-span-3">
                      <Label
                        htmlFor={`assist-status-${student.id}`}
                        className="sr-only"
                      >
                        Status Kehadiran
                      </Label>
                      <select
                        id={`assist-status-${student.id}`}
                        value={draft.status}
                        onChange={(e) =>
                          updateDraft(student.id, {
                            status: e.target.value as AttendanceStatus,
                          })
                        }
                        disabled={isSavingAttendance}
                        className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {ATTENDANCE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-5">
                      <Label
                        htmlFor={`assist-notes-${student.id}`}
                        className="sr-only"
                      >
                        Catatan Siswa
                      </Label>
                      <Input
                        id={`assist-notes-${student.id}`}
                        value={draft.notes}
                        onChange={(e) =>
                          updateDraft(student.id, { notes: e.target.value })
                        }
                        placeholder="Catatan singkat siswa (opsional)"
                        disabled={isSavingAttendance}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={handleSaveAttendance}
                disabled={isSavingAttendance}
              >
                <Check className="size-3.5" />
                {isSavingAttendance ? "Menyimpan..." : "Simpan Absensi"}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Section Materi & Status Sesi */}
      <div className="space-y-3 border-t pt-4">
        <h3 className="text-sm font-semibold">Materi &amp; Status Sesi</h3>

        <div className="space-y-2">
          <Label htmlFor={`assist-topic-${schedule.id}`}>
            Ringkasan Materi yang Disampaikan
          </Label>
          <textarea
            id={`assist-topic-${schedule.id}`}
            rows={3}
            value={topicSummary}
            onChange={(e) => setTopicSummary(e.target.value)}
            placeholder="Contoh: Pembahasan persamaan kuadrat & latihan soal..."
            disabled={isSavingReport}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`assist-material-${schedule.id}`}>
            File Materi Belajar (PDF, Office, atau Gambar, maks. 10 MB)
          </Label>

          {schedule.materialUrl && !removeMaterial && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
              <a
                href={schedule.materialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <FileText className="size-3.5" />
                {schedule.materialName ?? "Lihat File Materi"}
                <ExternalLink className="size-3" />
              </a>

              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setRemoveMaterial(true)}
                disabled={isSavingReport}
              >
                <Trash2 className="size-3 text-destructive" />
                Hapus Lampiran
              </Button>
            </div>
          )}

          {removeMaterial && (
            <div className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive-soft px-3 py-2 text-xs text-destructive-soft-foreground">
              <span>
                Lampiran materi akan dihapus saat Anda klik Simpan Materi &amp;
                Status.
              </span>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setRemoveMaterial(false)}
                disabled={isSavingReport}
              >
                Batalkan
              </Button>
            </div>
          )}

          <Input
            id={`assist-material-${schedule.id}`}
            type="file"
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const nextFile = e.target.files?.[0] ?? null;
              if (nextFile) {
                const check = validateStorageFile(nextFile, "materials");
                if (!check.success) {
                  setErrorMsg(check.error);
                  e.target.value = "";
                  return;
                }
                setErrorMsg(null);
              }
              setFile(nextFile);
              setRemoveMaterial(false);
            }}
            disabled={isSavingReport}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={isCompleted}
              onChange={(e) => setIsCompleted(e.target.checked)}
              disabled={isSavingReport}
              className="size-4 rounded border-input"
            />
            <span>
              Tandai sesi sudah terlaksana (dihitung dalam rekap upah)
            </span>
          </label>

          <Button
            type="button"
            size="sm"
            onClick={handleSaveReport}
            disabled={isSavingReport}
          >
            <Upload className="size-3.5" />
            {isSavingReport ? "Menyimpan..." : "Simpan Materi & Status"}
          </Button>
        </div>
      </div>
    </div>
  );
}
