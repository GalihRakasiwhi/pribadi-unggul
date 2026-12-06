"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  createScheduleAction,
  deleteScheduleAction,
  updateScheduleAction,
} from "@/actions/schedule.actions";
import { EmptyState } from "@/components/shared/empty-state";
import { LEVEL_ACCENT_BORDER, LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
import { ScheduleSessionEditor } from "@/components/shared/schedule-session-editor";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AttendanceStatus, EducationLevel } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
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
  educationLevel: EducationLevel;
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

const SELECT_CLASS =
  "flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const LEVEL_FILTER_OPTIONS: readonly ("ALL" | EducationLevel)[] = [
  "ALL",
  "SD",
  "SMP",
  "SMA",
];

function formatFullDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getQuotaBadgeClass(count: number, target: number): string {
  if (count > target) {
    return "bg-primary-soft text-primary-soft-foreground border border-primary/20";
  }
  if (count === target) {
    return "bg-brand-teal-soft text-brand-teal-soft-foreground border border-brand-teal/20";
  }
  return "bg-brand-orange-soft text-brand-orange-soft-foreground border border-brand-orange/25";
}

function groupSchedulesByDate(
  items: ScheduleListItem[]
): { date: string; items: ScheduleListItem[] }[] {
  const groups = new Map<string, ScheduleListItem[]>();
  for (const item of items) {
    const existing = groups.get(item.sessionDate);
    if (existing) {
      existing.push(item);
    } else {
      groups.set(item.sessionDate, [item]);
    }
  }
  return Array.from(groups.entries()).map(([date, groupItems]) => ({
    date,
    items: groupItems,
  }));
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
  const [levelFilter, setLevelFilter] = useState<"ALL" | EducationLevel>("ALL");
  const [teacherFilter, setTeacherFilter] = useState<string>("ALL");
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

  const selectedStudentObjects = students.filter((s) =>
    form.studentIds.includes(s.id)
  );

  const filteredSchedules = schedules.filter((item) => {
    const matchesLevel =
      levelFilter === "ALL" || item.educationLevel === levelFilter;
    const matchesTeacher =
      teacherFilter === "ALL" || item.teacherId === teacherFilter;
    const matchesStatus =
      completionFilter === "ALL" ||
      (completionFilter === "COMPLETED" && item.isCompleted) ||
      (completionFilter === "PENDING" && !item.isCompleted);

    if (!matchesLevel || !matchesTeacher || !matchesStatus) {
      return false;
    }

    const q = search.trim().toLowerCase();
    if (!q) {
      return true;
    }

    return (
      item.teacherName.toLowerCase().includes(q) ||
      item.subjectName.toLowerCase().includes(q) ||
      item.gradeLevelName.toLowerCase().includes(q) ||
      item.students.some(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.identifier.toLowerCase().includes(q)
      )
    );
  });

  const groupedSchedules = groupSchedulesByDate(filteredSchedules);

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
      setFormError(
        parsed.error.issues[0]?.message ?? "Input jadwal tidak valid."
      );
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
      <PageHeader
        title="Manajemen Jadwal Sesi"
        description="Susun jadwal pertemuan dinamis per tanggal, slot waktu, jenjang, mapel, guru, dan pantauan kuota siswa."
        action={
          <Button type="button" onClick={openCreateForm}>
            <Plus className="size-4" />
            Jadwal Baru
          </Button>
        }
      />

      {formError && !isFormOpen && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-destructive"
            aria-hidden="true"
          />
          <span>{formError}</span>
        </div>
      )}

      {/* Filter Toolbar Card */}
      <Card size="sm">
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Pills Filter Jenjang */}
            <div className="flex flex-wrap items-center gap-1.5">
              {LEVEL_FILTER_OPTIONS.map((lvl) => {
                const isActive = levelFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevelFilter(lvl)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150",
                      isActive
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {lvl === "ALL" ? "Semua Jenjang" : lvl}
                  </button>
                );
              })}
            </div>

            {/* Bulan, Guru, Status, Search */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="month-picker"
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  Bulan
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
                  className="w-full sm:w-40"
                />
              </div>

              <select
                value={teacherFilter}
                onChange={(e) => setTeacherFilter(e.target.value)}
                aria-label="Filter guru pengajar"
                className={cn(SELECT_CLASS, "lg:w-44")}
              >
                <option value="ALL">Semua Guru</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>

              <select
                value={completionFilter}
                onChange={(e) =>
                  setCompletionFilter(
                    e.target.value as "ALL" | "PENDING" | "COMPLETED"
                  )
                }
                aria-label="Filter status sesi"
                className={cn(SELECT_CLASS, "lg:w-36")}
              >
                <option value="ALL">Semua Status</option>
                <option value="PENDING">Terjadwal</option>
                <option value="COMPLETED">Selesai</option>
              </select>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari guru, mapel, siswa..."
                  className="pl-8 lg:w-56"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
            <span>
              Menampilkan{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {filteredSchedules.length}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {schedules.length}
              </span>{" "}
              sesi pada bulan {month}.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Daftar Jadwal Dikelompokkan per Tanggal */}
      {groupedSchedules.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="Belum ada jadwal ditemukan"
          description={`Tidak ada jadwal pertemuan yang cocok pada bulan ${month}.`}
          action={
            <Button type="button" onClick={openCreateForm}>
              <Plus className="size-4" />
              Buat Jadwal Baru
            </Button>
          }
        />
      ) : (
        <div className="space-y-6">
          {groupedSchedules.map((group) => (
            <section key={group.date} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <h2 className="font-heading text-sm font-semibold text-foreground sm:text-base">
                    {formatFullDate(group.date)}
                  </h2>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                  {group.items.length} sesi
                </span>
              </div>

              <div className="space-y-3">
                {group.items.map((item) => {
                  const isAssistExpanded = expandedAssistId === item.id;

                  return (
                    <Card
                      key={item.id}
                      size="sm"
                      className={cn(
                        "border-l-4 transition-colors duration-150",
                        LEVEL_ACCENT_BORDER[item.educationLevel]
                      )}
                    >
                      <CardContent className="space-y-3">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-foreground tabular-nums">
                                <Clock
                                  className="size-3.5 text-primary"
                                  aria-hidden="true"
                                />
                                {item.sessionTimeLabel}
                              </span>
                              <LevelBadge level={item.educationLevel} />
                              <StatusBadge
                                status={item.isCompleted ? "selesai" : "terjadwal"}
                              />
                            </div>

                            <div>
                              <h3 className="font-heading text-base font-semibold text-foreground">
                                {item.subjectName} &mdash; {item.gradeLevelName}
                              </h3>
                              <p className="text-sm text-muted-foreground">
                                Pengajar:{" "}
                                <span className="font-medium text-foreground">
                                  {item.teacherName}
                                </span>
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <Users
                                className="size-3.5 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                              />
                              {item.students.map((s) => (
                                <span
                                  key={s.studentId}
                                  className="rounded-md border border-border bg-secondary/70 px-2 py-0.5 text-xs font-medium text-foreground"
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

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                          <div className="border-t border-border pt-3">
                            <ScheduleSessionEditor schedule={item} />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Modal Form Buat & Edit Jadwal (Base UI Dialog) */}
      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeForm();
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {editingId ? "Edit Jadwal Sesi" : "Buat Jadwal Sesi Baru"}
            </DialogTitle>
            <DialogDescription>
              Pilih tanggal, slot waktu, jenjang, mata pelajaran, pengajar, serta
              daftar siswa peserta sesi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
              >
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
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

              <div className="space-y-1.5">
                <Label htmlFor="schedule-slot">Slot Waktu *</Label>
                <select
                  id="schedule-slot"
                  value={form.sessionTimeId}
                  onChange={(e) =>
                    setForm({ ...form, sessionTimeId: e.target.value })
                  }
                  disabled={isBusy}
                  className={SELECT_CLASS}
                >
                  <option value="">-- Pilih Slot --</option>
                  {sessionTimes.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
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
                  className={SELECT_CLASS}
                >
                  <option value="">-- Pilih Jenjang --</option>
                  {gradeLevels.map((grade) => (
                    <option key={grade.id} value={grade.id}>
                      {grade.name} ({grade.level})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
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
                  className={SELECT_CLASS}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="schedule-teacher">Guru Pengajar *</Label>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={showAllTeachers}
                      onChange={(e) => setShowAllTeachers(e.target.checked)}
                      className="size-3.5 rounded border-input"
                    />
                    Semua guru aktif
                  </label>
                </div>
                <select
                  id="schedule-teacher"
                  value={form.teacherId}
                  onChange={(e) =>
                    setForm({ ...form, teacherId: e.target.value })
                  }
                  disabled={isBusy}
                  className={SELECT_CLASS}
                >
                  <option value="">-- Pilih Guru --</option>
                  {matchingTeachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.fullName} ({teacher.identifier})
                    </option>
                  ))}
                </select>
                {matchingTeachers.length === 0 && (
                  <p className="text-xs text-brand-orange-soft-foreground">
                    Belum ada guru untuk kombinasi mapel &amp; jenjang ini.
                    Centang &ldquo;Semua guru aktif&rdquo; bila perlu.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="schedule-notes">Catatan (Opsional)</Label>
                <Input
                  id="schedule-notes"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Contoh: Fokus persiapan ujian tengah semester"
                  disabled={isBusy}
                />
              </div>
            </div>

            {/* Pemilihan Siswa + Removable Chips + Indikator Kuota */}
            <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Pilih Siswa ({form.studentIds.length} dipilih) *
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Proyeksi kuota sesi bulan{" "}
                    <span className="font-medium text-foreground">{month}</span>{" "}
                    dibanding target bulanan.
                  </p>
                </div>

                <Input
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Cari nama / NIS siswa..."
                  className="w-full sm:w-52"
                />
              </div>

              {selectedStudentObjects.length > 0 && (
                <div className="flex flex-wrap gap-1.5 border-b border-border pb-2.5">
                  {selectedStudentObjects.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-soft-foreground"
                    >
                      <span>{s.fullName}</span>
                      <button
                        type="button"
                        onClick={() => toggleStudent(s.id)}
                        disabled={isBusy}
                        aria-label={`Hapus ${s.fullName}`}
                        className="rounded-full p-0.5 hover:bg-primary/15"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {filteredStudents.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  Tidak ada siswa aktif yang sesuai.
                </p>
              ) : (
                <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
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
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors duration-150",
                          isSelected
                            ? "border-primary bg-primary-soft/50"
                            : "border-border bg-card hover:bg-muted/40"
                        )}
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
                            <p className="truncate font-medium text-foreground">
                              {student.fullName}
                            </p>
                            <p className="truncate font-mono text-xs text-muted-foreground">
                              {student.identifier}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
                            getQuotaBadgeClass(
                              displayedCount,
                              student.monthlyTarget
                            )
                          )}
                        >
                          {displayedCount} / {student.monthlyTarget}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <DialogFooter className="-mx-6 -mb-6 px-6">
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
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
