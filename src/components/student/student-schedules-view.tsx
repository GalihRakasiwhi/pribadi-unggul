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
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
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
    "border border-brand-teal/20 bg-brand-teal-soft text-brand-teal-soft-foreground",
  IZIN: "border border-primary/20 bg-primary-soft text-primary-soft-foreground",
  SAKIT:
    "border border-brand-orange/25 bg-brand-orange-soft text-brand-orange-soft-foreground",
  ALPA: "border border-destructive/20 bg-destructive-soft text-destructive-soft-foreground",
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
      <PageHeader
        title="Jadwal, Kehadiran & Materi"
        description="Pantau progres sesi bulanan, riwayat kehadiran, ringkasan materi, dan file materi dari guru."
        action={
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
        }
      />

      {/* Ringkasan Bulanan */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Progres Sesi Bulan {month}</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {totalSessions} / {monthlyTarget} sesi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full transition-all ${
                  diff > 0
                    ? "bg-primary"
                    : diff === 0
                      ? "bg-brand-teal"
                      : "bg-gradient-to-r from-brand-teal to-primary"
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
            <CardTitle className="text-2xl font-bold tabular-nums">
              {countsByStatus.HADIR} Hadir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5 text-xs tabular-nums">
              <span className="rounded-md bg-secondary px-2 py-0.5">
                Izin: {countsByStatus.IZIN}
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5">
                Sakit: {countsByStatus.SAKIT}
              </span>
              <span className="rounded-md bg-secondary px-2 py-0.5">
                Alpa: {countsByStatus.ALPA}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>File Materi Tersedia</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold tabular-nums">
              <BookOpen className="size-5 text-primary" />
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
                className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
            <EmptyState
              icon={Calendar}
              title={`Belum ada jadwal pertemuan yang sesuai pada bulan ${month}`}
              description="Jadwal belajar Anda yang sesuai dengan filter akan tampil di sini."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="space-y-4">
              {filteredEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="space-y-3 rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                          <Calendar className="size-3.5 text-primary" />
                          {formatDisplayDate(entry.sessionDate)}
                        </span>
                        <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-medium tabular-nums">
                          {entry.sessionTimeLabel}
                        </span>
                        <LevelBadge level={entry.educationLevel} />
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
