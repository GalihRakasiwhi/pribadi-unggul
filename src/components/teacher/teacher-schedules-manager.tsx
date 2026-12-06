"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  saveAttendanceAction,
  updateSessionReportAction,
} from "@/actions/attendance.actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AttendanceStatus } from "@/generated/prisma/enums";
import {
  saveAttendanceSchema,
  updateSessionReportSchema,
} from "@/lib/validations/attendance";
import { validateStorageFile } from "@/lib/validations/storage";

export interface TeacherScheduleStudentItem {
  id: string;
  studentId: string;
  fullName: string;
  identifier: string;
  status: AttendanceStatus;
  notes: string | null;
}

export interface TeacherScheduleItem {
  id: string;
  sessionDate: string; // YYYY-MM-DD
  sessionTimeLabel: string;
  subjectName: string;
  gradeLevelName: string;
  isCompleted: boolean;
  topicSummary: string | null;
  materialUrl: string | null;
  materialName: string | null;
  notes: string | null;
  students: TeacherScheduleStudentItem[];
}

interface AttendanceDraftItem {
  status: AttendanceStatus;
  notes: string;
}

interface ReportDraft {
  topicSummary: string;
  isCompleted: boolean;
  removeMaterial: boolean;
  file: File | null;
}

const ATTENDANCE_OPTIONS: { value: AttendanceStatus; label: string }[] = [
  { value: "HADIR", label: "Hadir" },
  { value: "IZIN", label: "Izin" },
  { value: "SAKIT", label: "Sakit" },
  { value: "ALPA", label: "Alpa" },
];

function formatDisplayDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

interface TeacherSchedulesManagerProps {
  month: string;
  todayDate: string;
  schedules: TeacherScheduleItem[];
}

export function TeacherSchedulesManager({
  month,
  todayDate,
  schedules,
}: TeacherSchedulesManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "PENDING" | "COMPLETED"
  >("ALL");

  const [expandedScheduleId, setExpandedScheduleId] = useState<string | null>(
    null
  );
  const [drafts, setDrafts] = useState<Record<string, AttendanceDraftItem>>({});
  const [reportDraft, setReportDraft] = useState<ReportDraft>({
    topicSummary: "",
    isCompleted: false,
    removeMaterial: false,
    file: null,
  });

  const [savingScheduleId, setSavingScheduleId] = useState<string | null>(null);
  const [savingReportId, setSavingReportId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const totalCount = schedules.length;
  const overduePendingCount = schedules.filter(
    (item) => !item.isCompleted && item.sessionDate < todayDate
  ).length;
  const pendingCount = schedules.filter((item) => !item.isCompleted).length;
  const completedCount = schedules.filter((item) => item.isCompleted).length;

  const filteredSchedules = schedules.filter((item) => {
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "COMPLETED" && item.isCompleted) ||
      (statusFilter === "PENDING" && !item.isCompleted);

    const q = search.trim().toLowerCase();
    if (!q) {
      return matchesStatus;
    }

    const matchesText =
      item.subjectName.toLowerCase().includes(q) ||
      item.gradeLevelName.toLowerCase().includes(q) ||
      item.students.some(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.identifier.toLowerCase().includes(q)
      );

    return matchesStatus && matchesText;
  });

  function openScheduleDetail(schedule: TeacherScheduleItem) {
    if (expandedScheduleId === schedule.id) {
      setExpandedScheduleId(null);
      return;
    }

    const initialDrafts: Record<string, AttendanceDraftItem> = {};
    for (const s of schedule.students) {
      initialDrafts[s.id] = {
        status: s.status,
        notes: s.notes ?? "",
      };
    }
    setDrafts(initialDrafts);
    setReportDraft({
      topicSummary: schedule.topicSummary ?? "",
      isCompleted: schedule.isCompleted,
      removeMaterial: false,
      file: null,
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setExpandedScheduleId(schedule.id);
  }

  function updateDraft(
    scheduleStudentId: string,
    patch: Partial<AttendanceDraftItem>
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

  async function handleSaveAttendance(schedule: TeacherScheduleItem) {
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

    setSavingScheduleId(schedule.id);
    try {
      const result = await saveAttendanceAction(payload);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal menyimpan absensi.");
        return;
      }

      setSuccessMsg("Absensi siswa berhasil disimpan.");
      router.refresh();
    } finally {
      setSavingScheduleId(null);
    }
  }

  async function handleSaveReport(schedule: TeacherScheduleItem) {
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = updateSessionReportSchema.safeParse({
      scheduleId: schedule.id,
      topicSummary: reportDraft.topicSummary,
      isCompleted: reportDraft.isCompleted,
      removeMaterial: reportDraft.removeMaterial,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ??
          "Data materi & status sesi tidak valid."
      );
      return;
    }

    if (reportDraft.file) {
      const fileCheck = validateStorageFile(reportDraft.file, "materials");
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
    if (reportDraft.file) {
      formData.set("file", reportDraft.file);
    }

    setSavingReportId(schedule.id);
    try {
      const result = await updateSessionReportAction(formData);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal menyimpan materi & status sesi.");
        return;
      }

      setReportDraft((prev) => ({
        ...prev,
        removeMaterial: false,
        file: null,
      }));
      setSuccessMsg("Ringkasan materi dan status sesi berhasil disimpan.");
      router.refresh();
    } finally {
      setSavingReportId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Jadwal Mengajar, Absensi &amp; Materi
          </h1>
          <p className="text-sm text-muted-foreground">
            Catat kehadiran siswa, ringkasan materi, lampiran materi belajar,
            serta status sesi terlaksana.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Label
            htmlFor="teacher-month-picker"
            className="text-xs text-muted-foreground"
          >
            Bulan:
          </Label>
          <Input
            id="teacher-month-picker"
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) {
                router.push(`/teacher/schedules?month=${e.target.value}`);
              }
            }}
            className="w-40"
          />
        </div>
      </div>

      {/* Ringkasan Jadwal Bulan Ini */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Total Jadwal</p>
          <p className="mt-1 text-2xl font-bold">{totalCount}</p>
        </div>

        <div className="rounded-lg border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Belum Selesai</p>
          <p className="mt-1 text-2xl font-bold">{pendingCount}</p>
        </div>

        <div
          className={`rounded-lg border p-3.5 ${
            overduePendingCount > 0
              ? "border-amber-500/40 bg-amber-500/10"
              : "bg-card"
          }`}
        >
          <p className="text-xs text-muted-foreground">
            Belum Selesai (Lewat Tanggal)
          </p>
          <p
            className={`mt-1 text-2xl font-bold ${
              overduePendingCount > 0
                ? "text-amber-700 dark:text-amber-400"
                : ""
            }`}
          >
            {overduePendingCount}
          </p>
        </div>

        <div className="rounded-lg border bg-card p-3.5">
          <p className="text-xs text-muted-foreground">Sudah Terlaksana</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {completedCount}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                Daftar Jadwal ({filteredSchedules.length})
              </CardTitle>
              <CardDescription>
                Menampilkan jadwal mengajar Anda pada bulan {month}.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari mapel, jenjang, atau siswa..."
                className="w-full sm:w-56"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "ALL" | "PENDING" | "COMPLETED"
                  )
                }
                aria-label="Filter status sesi"
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
              >
                <option value="ALL">Semua Status</option>
                <option value="PENDING">Terjadwal</option>
                <option value="COMPLETED">Terlaksana</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredSchedules.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Belum ada jadwal mengajar pada bulan {month}.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredSchedules.map((schedule) => {
                const isExpanded = expandedScheduleId === schedule.id;
                const isSavingAttendance = savingScheduleId === schedule.id;
                const isSavingReport = savingReportId === schedule.id;

                const countByStatus = schedule.students.reduce<
                  Record<AttendanceStatus, number>
                >(
                  (acc, s) => {
                    acc[s.status] += 1;
                    return acc;
                  },
                  { HADIR: 0, IZIN: 0, SAKIT: 0, ALPA: 0 }
                );

                return (
                  <div
                    key={schedule.id}
                    className="rounded-lg border bg-background p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1.5 text-sm font-semibold">
                            <Calendar className="size-3.5 text-muted-foreground" />
                            {formatDisplayDate(schedule.sessionDate)}
                          </span>
                          <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                            {schedule.sessionTimeLabel}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-medium ${
                              schedule.isCompleted
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {schedule.isCompleted ? "Terlaksana" : "Terjadwal"}
                          </span>
                          {!schedule.isCompleted &&
                            schedule.sessionDate < todayDate && (
                              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                                Lewat Tanggal
                              </span>
                            )}
                          {schedule.materialUrl && (
                            <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs text-foreground">
                              <FileText className="size-3" />
                              Materi terlampir
                            </span>
                          )}
                        </div>

                        <p className="text-sm">
                          <span className="font-medium">
                            {schedule.subjectName}
                          </span>{" "}
                          &middot; {schedule.gradeLevelName}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5" />
                            {schedule.students.length} siswa
                          </span>
                          <span>&middot;</span>
                          <span>Hadir: {countByStatus.HADIR}</span>
                          <span>Izin: {countByStatus.IZIN}</span>
                          <span>Sakit: {countByStatus.SAKIT}</span>
                          <span>Alpa: {countByStatus.ALPA}</span>
                        </div>

                        {schedule.notes && (
                          <p className="text-xs text-muted-foreground">
                            Catatan Jadwal: {schedule.notes}
                          </p>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant={isExpanded ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => openScheduleDetail(schedule)}
                      >
                        <ClipboardCheck className="size-3.5" />
                        Detail &amp; Absensi
                        {isExpanded ? (
                          <ChevronUp className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                      </Button>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-6 border-t pt-4">
                        {errorMsg && (
                          <div
                            role="alert"
                            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                          >
                            {errorMsg}
                          </div>
                        )}

                        {successMsg && (
                          <div
                            role="status"
                            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400"
                          >
                            {successMsg}
                          </div>
                        )}

                        {/* Section Absensi Siswa */}
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold">
                            Kehadiran Siswa
                          </h3>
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
                                        <p className="text-sm font-medium">
                                          {student.fullName}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                          {student.identifier}
                                        </p>
                                      </div>

                                      <div className="md:col-span-3">
                                        <Label
                                          htmlFor={`status-${student.id}`}
                                          className="sr-only"
                                        >
                                          Status Kehadiran
                                        </Label>
                                        <select
                                          id={`status-${student.id}`}
                                          value={draft.status}
                                          onChange={(e) =>
                                            updateDraft(student.id, {
                                              status: e.target
                                                .value as AttendanceStatus,
                                            })
                                          }
                                          disabled={isSavingAttendance}
                                          className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
                                        >
                                          {ATTENDANCE_OPTIONS.map((opt) => (
                                            <option
                                              key={opt.value}
                                              value={opt.value}
                                            >
                                              {opt.label}
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      <div className="md:col-span-5">
                                        <Label
                                          htmlFor={`notes-${student.id}`}
                                          className="sr-only"
                                        >
                                          Catatan Siswa
                                        </Label>
                                        <Input
                                          id={`notes-${student.id}`}
                                          value={draft.notes}
                                          onChange={(e) =>
                                            updateDraft(student.id, {
                                              notes: e.target.value,
                                            })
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
                                  onClick={() => handleSaveAttendance(schedule)}
                                  disabled={isSavingAttendance}
                                >
                                  <Check className="size-3.5" />
                                  {isSavingAttendance
                                    ? "Menyimpan..."
                                    : "Simpan Absensi"}
                                </Button>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Section Materi & Status Sesi */}
                        <div className="space-y-3 border-t pt-4">
                          <h3 className="text-sm font-semibold">
                            Materi &amp; Status Sesi
                          </h3>

                          <div className="space-y-2">
                            <Label htmlFor={`topic-${schedule.id}`}>
                              Ringkasan Materi yang Disampaikan
                            </Label>
                            <textarea
                              id={`topic-${schedule.id}`}
                              rows={3}
                              value={reportDraft.topicSummary}
                              onChange={(e) =>
                                setReportDraft((prev) => ({
                                  ...prev,
                                  topicSummary: e.target.value,
                                }))
                              }
                              placeholder="Contoh: Pembahasan persamaan kuadrat & latihan soal cerita..."
                              disabled={isSavingReport}
                              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`material-${schedule.id}`}>
                              File Materi Belajar (PDF, Office, atau Gambar,
                              maks. 10 MB)
                            </Label>

                            {schedule.materialUrl && !reportDraft.removeMaterial && (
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
                                  onClick={() =>
                                    setReportDraft((prev) => ({
                                      ...prev,
                                      removeMaterial: true,
                                    }))
                                  }
                                  disabled={isSavingReport}
                                >
                                  <Trash2 className="size-3 text-destructive" />
                                  Hapus Lampiran
                                </Button>
                              </div>
                            )}

                            {reportDraft.removeMaterial && (
                              <div className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                                <span>
                                  Lampiran materi akan dihapus saat Anda klik
                                  Simpan Materi &amp; Status.
                                </span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="xs"
                                  onClick={() =>
                                    setReportDraft((prev) => ({
                                      ...prev,
                                      removeMaterial: false,
                                    }))
                                  }
                                  disabled={isSavingReport}
                                >
                                  Batalkan
                                </Button>
                              </div>
                            )}

                            <Input
                              id={`material-${schedule.id}`}
                              type="file"
                              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,image/jpeg,image/png,image/webp"
                              onChange={(e) => {
                                const file = e.target.files?.[0] ?? null;
                                if (file) {
                                  const check = validateStorageFile(
                                    file,
                                    "materials"
                                  );
                                  if (!check.success) {
                                    setErrorMsg(check.error);
                                    e.target.value = "";
                                    return;
                                  }
                                  setErrorMsg(null);
                                }
                                setReportDraft((prev) => ({
                                  ...prev,
                                  file,
                                  removeMaterial: false,
                                }));
                              }}
                              disabled={isSavingReport}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                              <input
                                type="checkbox"
                                checked={reportDraft.isCompleted}
                                onChange={(e) =>
                                  setReportDraft((prev) => ({
                                    ...prev,
                                    isCompleted: e.target.checked,
                                  }))
                                }
                                disabled={isSavingReport}
                                className="size-4 rounded border-input"
                              />
                              <span>
                                Tandai sesi sudah terlaksana (dihitung dalam
                                rekap upah)
                              </span>
                            </label>

                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleSaveReport(schedule)}
                              disabled={isSavingReport}
                            >
                              <Upload className="size-3.5" />
                              {isSavingReport
                                ? "Menyimpan..."
                                : "Simpan Materi & Status"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
