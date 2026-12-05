"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Users,
} from "lucide-react";
import { saveAttendanceAction } from "@/actions/attendance.actions";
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
import { saveAttendanceSchema } from "@/lib/validations/attendance";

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
  notes: string | null;
  students: TeacherScheduleStudentItem[];
}

interface AttendanceDraftItem {
  status: AttendanceStatus;
  notes: string;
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
  schedules: TeacherScheduleItem[];
}

export function TeacherSchedulesManager({
  month,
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
  const [savingScheduleId, setSavingScheduleId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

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

  function openAttendanceEditor(schedule: TeacherScheduleItem) {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Jadwal Mengajar &amp; Absensi
          </h1>
          <p className="text-sm text-muted-foreground">
            Lihat jadwal pertemuan Anda dan catat kehadiran serta catatan singkat
            masing-masing siswa.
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
                const isSaving = savingScheduleId === schedule.id;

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
                        onClick={() => openAttendanceEditor(schedule)}
                      >
                        <ClipboardCheck className="size-3.5" />
                        Catat Absensi
                        {isExpanded ? (
                          <ChevronUp className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                      </Button>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 space-y-3 border-t pt-4">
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
                                        disabled={isSaving}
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
                                        disabled={isSaving}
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
                                disabled={isSaving}
                              >
                                <Check className="size-3.5" />
                                {isSaving ? "Menyimpan..." : "Simpan Absensi"}
                              </Button>
                            </div>
                          </>
                        )}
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
