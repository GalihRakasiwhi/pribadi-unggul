"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { ScheduleSessionEditor } from "@/components/shared/schedule-session-editor";
import type { AttendanceStatus } from "@/generated/prisma/enums";
import {
  createScheduleAction,
  deleteScheduleAction,
  updateScheduleAction,
} from "@/actions/schedule.actions";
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
import type { EducationLevel } from "@/generated/prisma/enums";
import { scheduleSchema } from "@/lib/validations/schedule";

export interface ScheduleOption {
  id: string;
  label: string;
}

export interface GradeOption {
  id: string;
  name: string;
  level: EducationLevel;
}

export interface TeacherOption {
  id: string;
  fullName: string;
  identifier: string;
  subjectIds: string[];
  gradeLevelIds: string[];
}

export interface StudentQuotaOption {
  id: string;
  fullName: string;
  identifier: string;
  monthlyTarget: number;
  sessionsInMonth: number;
}

export interface ScheduleListItem {
  id: string;
  sessionDate: string; // YYYY-MM-DD
  sessionTimeId: string;
  sessionTimeLabel: string;
  gradeLevelId: string;
  gradeLevelName: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  isCompleted: boolean;
  topicSummary: string | null;
  materialUrl: string | null;
  materialName: string | null;
  notes: string | null;
  students: {
    id: string;
    studentId: string;
    fullName: string;
    identifier: string;
    status: AttendanceStatus;
    notes: string | null;
  }[];
}

interface ScheduleFormState {
  sessionDate: string;
  sessionTimeId: string;
  gradeLevelId: string;
  subjectId: string;
  teacherId: string;
  studentIds: string[];
  notes: string;
}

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

function getQuotaBadgeClass(count: number, target: number): string {
  if (count > target) {
    return "bg-blue-500/15 text-blue-700 dark:text-blue-400";
  }
  if (count === target) {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400";
  }
  return "bg-amber-500/15 text-amber-700 dark:text-amber-400";
}

interface SchedulesManagerProps {
  month: string;
  canAssistSessionInput: boolean;
  schedules: ScheduleListItem[];
  sessionTimes: ScheduleOption[];
  gradeLevels: GradeOption[];
  subjects: ScheduleOption[];
  teachers: TeacherOption[];
  students: StudentQuotaOption[];
}

export function SchedulesManager({
  month,
  canAssistSessionInput,
  schedules,
  sessionTimes,
  gradeLevels,
  subjects,
  teachers,
  students,
}: SchedulesManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [completionFilter, setCompletionFilter] = useState<
    "ALL" | "PENDING" | "COMPLETED"
  >("ALL");

  const defaultDate = `${month}-01`;
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalStudentIds, setOriginalStudentIds] = useState<string[]>([]);
  const [showAllTeachers, setShowAllTeachers] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedAssistId, setExpandedAssistId] = useState<string | null>(null);

  const [form, setForm] = useState<ScheduleFormState>({
    sessionDate: defaultDate,
    sessionTimeId: sessionTimes[0]?.id ?? "",
    gradeLevelId: gradeLevels[0]?.id ?? "",
    subjectId: subjects[0]?.id ?? "",
    teacherId: "",
    studentIds: [],
    notes: "",
  });

  const matchingTeachers = teachers.filter((teacher) => {
    if (showAllTeachers) {
      return true;
    }
    const matchesSubject =
      !form.subjectId || teacher.subjectIds.includes(form.subjectId);
    const matchesGrade =
      !form.gradeLevelId || teacher.gradeLevelIds.includes(form.gradeLevelId);
    return matchesSubject && matchesGrade;
  });

  const filteredStudents = students.filter((student) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return (
      student.fullName.toLowerCase().includes(q) ||
      student.identifier.toLowerCase().includes(q)
    );
  });

  const filteredSchedules = schedules.filter((item) => {
    const matchesStatus =
      completionFilter === "ALL" ||
      (completionFilter === "COMPLETED" && item.isCompleted) ||
      (completionFilter === "PENDING" && !item.isCompleted);

    const q = search.trim().toLowerCase();
    if (!q) {
      return matchesStatus;
    }

    const matchesText =
      item.teacherName.toLowerCase().includes(q) ||
      item.subjectName.toLowerCase().includes(q) ||
      item.gradeLevelName.toLowerCase().includes(q) ||
      item.students.some(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.identifier.toLowerCase().includes(q)
      );

    return matchesStatus && matchesText;
  });

  function openCreateForm() {
    setEditingId(null);
    setOriginalStudentIds([]);
    setShowAllTeachers(false);
    setStudentSearch("");
    setFormError(null);
    setForm({
      sessionDate: defaultDate,
      sessionTimeId: sessionTimes[0]?.id ?? "",
      gradeLevelId: gradeLevels[0]?.id ?? "",
      subjectId: subjects[0]?.id ?? "",
      teacherId: "",
      studentIds: [],
      notes: "",
    });
    setIsFormOpen(true);
  }

  function openEditForm(item: ScheduleListItem) {
    const studentIds = item.students.map((s) => s.studentId);
    setEditingId(item.id);
    setOriginalStudentIds(studentIds);
    setShowAllTeachers(false);
    setStudentSearch("");
    setFormError(null);
    setForm({
      sessionDate: item.sessionDate,
      sessionTimeId: item.sessionTimeId,
      gradeLevelId: item.gradeLevelId,
      subjectId: item.subjectId,
      teacherId: item.teacherId,
      studentIds,
      notes: item.notes ?? "",
    });
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingId(null);
    setOriginalStudentIds([]);
    setFormError(null);
  }

  function toggleStudent(studentId: string) {
    setForm((prev) => ({
      ...prev,
      studentIds: prev.studentIds.includes(studentId)
        ? prev.studentIds.filter((id) => id !== studentId)
        : [...prev.studentIds, studentId],
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = scheduleSchema.safeParse(form);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Input jadwal tidak valid.");
      return;
    }

    setIsBusy(true);
    try {
      const result = editingId
        ? await updateScheduleAction(editingId, form)
        : await createScheduleAction(form);

      if (!result.success) {
        setFormError(result.error ?? "Gagal menyimpan jadwal.");
        return;
      }

      closeForm();
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete(scheduleId: string) {
    setFormError(null);
    setIsBusy(true);
    try {
      const result = await deleteScheduleAction(scheduleId);
      if (!result.success) {
        setFormError(result.error ?? "Gagal menghapus jadwal.");
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Jadwal Dinamis / Privat
          </h1>
          <p className="text-sm text-muted-foreground">
            Susun jadwal pertemuan dinamis per tanggal, slot waktu, mapel,
            jenjang, guru, dan siswa beserta pantauan kuota sesi bulanan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="month-picker" className="text-xs text-muted-foreground">
              Bulan:
            </Label>
            <Input
              id="month-picker"
              type="month"
              value={month}
              onChange={(e) => {
                if (e.target.value) {
                  router.push(`/staff/schedules?month=${e.target.value}`);
                }
              }}
              className="w-40"
            />
          </div>

          <Button type="button" onClick={openCreateForm}>
            <Plus className="size-4" />
            Buat Jadwal
          </Button>
        </div>
      </div>

      {formError && !isFormOpen && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </div>
      )}

      {isFormOpen && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>
                {editingId ? "Edit Jadwal Pertemuan" : "Buat Jadwal Pertemuan"}
              </CardTitle>
              <CardDescription>
                Pilih tanggal, slot waktu, jenjang, mapel, guru yang sesuai,
                serta satu atau beberapa siswa.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={closeForm}
              aria-label="Tutup form jadwal"
            >
              <X className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="schedule-date">Tanggal Pertemuan *</Label>
                  <Input
                    id="schedule-date"
                    type="date"
                    value={form.sessionDate}
                    onChange={(e) =>
                      setForm({ ...form, sessionDate: e.target.value })
                    }
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schedule-slot">Slot Waktu *</Label>
                  <select
                    id="schedule-slot"
                    value={form.sessionTimeId}
                    onChange={(e) =>
                      setForm({ ...form, sessionTimeId: e.target.value })
                    }
                    disabled={isBusy}
                    className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
                  >
                    <option value="">-- Pilih Slot --</option>
                    {sessionTimes.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schedule-grade">Tingkatan Kelas *</Label>
                  <select
                    id="schedule-grade"
                    value={form.gradeLevelId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gradeLevelId: e.target.value,
                        teacherId: "",
                      })
                    }
                    disabled={isBusy}
                    className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
                  >
                    <option value="">-- Pilih Jenjang --</option>
                    {gradeLevels.map((grade) => (
                      <option key={grade.id} value={grade.id}>
                        {grade.name} ({grade.level})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schedule-subject">Mata Pelajaran *</Label>
                  <select
                    id="schedule-subject"
                    value={form.subjectId}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        subjectId: e.target.value,
                        teacherId: "",
                      })
                    }
                    disabled={isBusy}
                    className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
                  >
                    <option value="">-- Pilih Mapel --</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="schedule-teacher">Guru Pengajar *</Label>
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={showAllTeachers}
                        onChange={(e) => setShowAllTeachers(e.target.checked)}
                        className="size-3.5 rounded border-input"
                      />
                      Tampilkan semua guru aktif
                    </label>
                  </div>
                  <select
                    id="schedule-teacher"
                    value={form.teacherId}
                    onChange={(e) =>
                      setForm({ ...form, teacherId: e.target.value })
                    }
                    disabled={isBusy}
                    className="flex h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
                  >
                    <option value="">-- Pilih Guru --</option>
                    {matchingTeachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.fullName} ({teacher.identifier})
                      </option>
                    ))}
                  </select>
                  {matchingTeachers.length === 0 && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Belum ada guru yang ditugaskan untuk kombinasi mapel &amp;
                      jenjang ini. Centang &ldquo;Tampilkan semua guru
                      aktif&rdquo; bila perlu.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="schedule-notes">Catatan (Opsional)</Label>
                  <Input
                    id="schedule-notes"
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder="Contoh: Fokus persiapan ujian tengah semester"
                    disabled={isBusy}
                  />
                </div>
              </div>

              {/* Pemilihan Siswa + Indikator Kuota Bulanan */}
              <div className="space-y-3 rounded-lg border p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">
                      Pilih Siswa ({form.studentIds.length} dipilih) *
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Indikator menampilkan jumlah sesi terjadwal pada bulan{" "}
                      <span className="font-medium text-foreground">
                        {month}
                      </span>{" "}
                      dibanding target bulanan (standar 16 sesi).
                    </p>
                  </div>

                  <Input
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Cari nama / NIS siswa..."
                    className="w-full sm:w-56"
                  />
                </div>

                {filteredStudents.length === 0 ? (
                  <p className="py-3 text-center text-xs text-muted-foreground">
                    Tidak ada siswa aktif yang sesuai.
                  </p>
                ) : (
                  <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                    {filteredStudents.map((student) => {
                      const isSelected = form.studentIds.includes(student.id);
                      const wasOriginallySelected =
                        editingId !== null &&
                        originalStudentIds.includes(student.id);
                      const projectedDelta =
                        isSelected && !wasOriginallySelected
                          ? 1
                          : !isSelected && wasOriginallySelected
                            ? -1
                            : 0;
                      const displayedCount =
                        student.sessionsInMonth + projectedDelta;

                      return (
                        <label
                          key={student.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleStudent(student.id)}
                              disabled={isBusy}
                              className="size-4 shrink-0 rounded border-input"
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {student.fullName}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {student.identifier}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${getQuotaBadgeClass(
                              displayedCount,
                              student.monthlyTarget
                            )}`}
                          >
                            {displayedCount} / {student.monthlyTarget} sesi
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isBusy}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isBusy}>
                  {isBusy
                    ? "Menyimpan..."
                    : editingId
                      ? "Simpan Perubahan"
                      : "Simpan Jadwal"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                Daftar Jadwal ({filteredSchedules.length})
              </CardTitle>
              <CardDescription>
                Menampilkan jadwal pertemuan untuk bulan {month}.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari guru, mapel, atau siswa..."
                className="w-full sm:w-56"
              />
              <select
                value={completionFilter}
                onChange={(e) =>
                  setCompletionFilter(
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
            <p className="py-6 text-center text-sm text-muted-foreground">
              Belum ada jadwal pertemuan pada bulan {month}.
            </p>
          ) : (
            <div className="divide-y">
              {filteredSchedules.map((item) => {
                const isAssistExpanded = expandedAssistId === item.id;

                return (
                  <div key={item.id} className="py-3.5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex items-center gap-1.5 text-sm font-semibold">
                            <Calendar className="size-3.5 text-muted-foreground" />
                            {formatDisplayDate(item.sessionDate)}
                          </span>
                          <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                            {item.sessionTimeLabel}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-medium ${
                              item.isCompleted
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {item.isCompleted ? "Terlaksana" : "Terjadwal"}
                          </span>
                        </div>

                        <p className="text-sm">
                          <span className="font-medium">{item.subjectName}</span>{" "}
                          &middot; {item.gradeLevelName} &middot; Guru:{" "}
                          <span className="font-medium">{item.teacherName}</span>
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <Users className="size-3.5" />
                          {item.students.map((s) => (
                            <span
                              key={s.studentId}
                              className="rounded border px-1.5 py-0.5 text-foreground"
                            >
                              {s.fullName}
                            </span>
                          ))}
                        </div>

                        {item.notes && (
                          <p className="text-xs text-muted-foreground">
                            Catatan: {item.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canAssistSessionInput && (
                          <Button
                            type="button"
                            variant={isAssistExpanded ? "secondary" : "outline"}
                            size="sm"
                            onClick={() =>
                              setExpandedAssistId(
                                isAssistExpanded ? null : item.id
                              )
                            }
                            disabled={isBusy}
                          >
                            <ClipboardCheck className="size-3.5" />
                            Absensi &amp; Materi
                            {isAssistExpanded ? (
                              <ChevronUp className="size-3.5" />
                            ) : (
                              <ChevronDown className="size-3.5" />
                            )}
                          </Button>
                        )}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditForm(item)}
                          disabled={isBusy}
                        >
                          <Pencil className="size-3.5" />
                          Edit
                        </Button>

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(item.id)}
                              disabled={isBusy}
                            >
                              Ya, Hapus
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isBusy}
                            >
                              Batal
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => setConfirmDeleteId(item.id)}
                            disabled={isBusy}
                          >
                            <Trash2 className="size-3.5" />
                            Hapus
                          </Button>
                        )}
                      </div>
                    </div>

                    {canAssistSessionInput && isAssistExpanded && (
                      <ScheduleSessionEditor schedule={item} />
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
