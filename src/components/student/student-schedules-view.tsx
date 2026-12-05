"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  ExternalLink,
  FileText,
  GraduationCap,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AttendanceStatus, EducationLevel } from "@/generated/prisma/enums";

export interface StudentScheduleEntry {
  id: string;
  status: AttendanceStatus;
  notes: string | null;
  sessionDate: string; // YYYY-MM-DD
  sessionTimeLabel: string;
  subjectName: string;
  gradeLevelName: string;
  educationLevel: EducationLevel;
  teacherName: string;
  topicSummary: string | null;
  materialUrl: string | null;
  materialName: string | null;
  isCompleted: boolean;
}

const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  HADIR: "Hadir",
  IZIN: "Izin",
  SAKIT: "Sakit",
  ALPA: "Alpa",
};

const ATTENDANCE_BADGE_CLASSES: Record<AttendanceStatus, string> = {
  HADIR:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  IZIN: "bg-blue-500/15 text-blue-700 dark:text-blue-400",
  SAKIT: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  ALPA: "bg-destructive/15 text-destructive",
};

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

interface StudentSchedulesViewProps {
  month: string;
  monthlyTarget: number;
  entries: StudentScheduleEntry[];
}

export function StudentSchedulesView({
  month,
  monthlyTarget,
  entries,
}: StudentSchedulesViewProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AttendanceStatus>(
    "ALL"
  );
  const [onlyWithMaterial, setOnlyWithMaterial] = useState(false);

  const totalSessions = entries.length;
  const progressPercent =
    monthlyTarget > 0
      ? Math.min(100, Math.round((totalSessions / monthlyTarget) * 100))
      : 0;

  const diff = totalSessions - monthlyTarget;
  const quotaStatusText =
    diff < 0
      ? `Kurang ${Math.abs(diff)} sesi dari target bulanan`
      : diff === 0
        ? "Target sesi bulanan tercapai"
        : `Melebihi target bulanan (+${diff} sesi)`;

  const countsByStatus = entries.reduce<Record<AttendanceStatus, number>>(
    (acc, item) => {
      acc[item.status] += 1;
      return acc;
    },
    { HADIR: 0, IZIN: 0, SAKIT: 0, ALPA: 0 }
  );

  const materialCount = entries.filter((e) => Boolean(e.materialUrl)).length;

  const filteredEntries = entries.filter((entry) => {
    const matchesStatus =
      statusFilter === "ALL" || entry.status === statusFilter;
    const matchesMaterial = !onlyWithMaterial || Boolean(entry.materialUrl);

    const q = search.trim().toLowerCase();
    if (!q) {
      return matchesStatus && matchesMaterial;
    }

    const matchesText =
      entry.subjectName.toLowerCase().includes(q) ||
      entry.teacherName.toLowerCase().includes(q) ||
      entry.gradeLevelName.toLowerCase().includes(q) ||
      (entry.topicSummary?.toLowerCase().includes(q) ?? false);

    return matchesStatus && matchesMaterial && matchesText;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Jadwal, Kehadiran &amp; Materi
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantau progres sesi bulanan, riwayat kehadiran, ringkasan materi,
            dan file materi dari guru.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Label
            htmlFor="student-month-picker"
            className="text-xs text-muted-foreground"
          >
            Bulan:
          </Label>
          <Input
            id="student-month-picker"
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) {
                router.push(`/student/schedules?month=${e.target.value}`);
              }
            }}
            className="w-40"
          />
        </div>
      </div>

      {/* Ringkasan Bulanan */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Progres Sesi Bulan {month}</CardDescription>
            <CardTitle className="text-2xl font-bold">
              {totalSessions} / {monthlyTarget} sesi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full transition-all ${
                  diff > 0
                    ? "bg-blue-600"
                    : diff === 0
                      ? "bg-emerald-600"
                      : "bg-primary"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{quotaStatusText}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Rekap Kehadiran</CardDescription>
            <CardTitle className="text-2xl font-bold">
              {countsByStatus.HADIR} Hadir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="rounded bg-muted px-2 py-0.5">
                Izin: {countsByStatus.IZIN}
              </span>
              <span className="rounded bg-muted px-2 py-0.5">
                Sakit: {countsByStatus.SAKIT}
              </span>
              <span className="rounded bg-muted px-2 py-0.5">
                Alpa: {countsByStatus.ALPA}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>File Materi Tersedia</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold">
              <BookOpen className="size-5 text-muted-foreground" />
              {materialCount} materi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Dari {totalSessions} pertemuan terjadwal di bulan {month}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Daftar Sesi */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                Daftar Pertemuan ({filteredEntries.length})
              </CardTitle>
              <CardDescription>
                Menampilkan jadwal belajar Anda pada bulan {month}.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari mapel, guru, atau materi..."
                className="w-full sm:w-56"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | AttendanceStatus)
                }
                aria-label="Filter status kehadiran"
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none"
              >
                <option value="ALL">Semua Kehadiran</option>
                <option value="HADIR">Hadir</option>
                <option value="IZIN">Izin</option>
                <option value="SAKIT">Sakit</option>
                <option value="ALPA">Alpa</option>
              </select>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={onlyWithMaterial}
                  onChange={(e) => setOnlyWithMaterial(e.target.checked)}
                  className="size-3.5 rounded border-input"
                />
                Ada file materi
              </label>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredEntries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Belum ada jadwal pertemuan yang sesuai pada bulan {month}.
            </p>
          ) : (
            <div className="space-y-4">
              {filteredEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="space-y-3 rounded-lg border bg-background p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                          <Calendar className="size-3.5 text-muted-foreground" />
                          {formatDisplayDate(entry.sessionDate)}
                        </span>
                        <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                          {entry.sessionTimeLabel}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-medium ${
                            ATTENDANCE_BADGE_CLASSES[entry.status]
                          }`}
                        >
                          {ATTENDANCE_LABELS[entry.status]}
                        </span>
                        <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          {entry.isCompleted ? "Terlaksana" : "Terjadwal"}
                        </span>
                      </div>

                      <p className="text-sm">
                        <span className="font-medium">{entry.subjectName}</span>{" "}
                        &middot; {entry.gradeLevelName} ({entry.educationLevel})
                      </p>

                      <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <GraduationCap className="size-3.5" />
                        Pengajar:{" "}
                        <span className="font-medium text-foreground">
                          {entry.teacherName}
                        </span>
                      </p>
                    </div>

                    {entry.materialUrl && (
                      <a
                        href={entry.materialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 self-start rounded-lg border bg-muted/40 px-3 py-1.5 text-xs font-medium text-primary hover:bg-muted sm:self-center"
                      >
                        <FileText className="size-3.5" />
                        <span>{entry.materialName ?? "Buka File Materi"}</span>
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>

                  {(entry.topicSummary || entry.notes) && (
                    <div className="space-y-1.5 border-t pt-2.5 text-xs">
                      {entry.topicSummary && (
                        <p className="text-foreground">
                          <span className="font-semibold text-muted-foreground">
                            Ringkasan Materi:{" "}
                          </span>
                          {entry.topicSummary}
                        </p>
                      )}
                      {entry.notes && (
                        <p className="text-muted-foreground">
                          <span className="font-semibold">Catatan Guru: </span>
                          {entry.notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
