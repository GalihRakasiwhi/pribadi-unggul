import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  School,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

function formatDayAndMonth(date: Date): { day: string; month: string } {
  const day = new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    timeZone: "UTC",
  }).format(date);
  const month = new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "UTC",
  }).format(date);
  return { day, month };
}

export default async function StudentDashboardPage() {
  const user = await requireRouteRole(["STUDENT"]);

  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const todayStart = new Date(`${todayStr}T00:00:00.000Z`);

  const currentMonth = todayStr.slice(0, 7);
  const monthStart = new Date(`${currentMonth}-01T00:00:00.000Z`);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
      monthlyTarget: true,
      academicHistories: {
        include: {
          school: { select: { name: true } },
        },
        orderBy: [{ isCurrent: "desc" }, { academicYear: "desc" }, { createdAt: "desc" }],
        take: 5,
      },
    },
  });

  let totalSessions = 0;
  let hadirCount = 0;
  let materialCount = 0;
  const monthlyTarget = studentProfile?.monthlyTarget ?? 16;

  type UpcomingSessionItem = {
    id: string;
    schedule: {
      id: string;
      sessionDate: Date;
      materialUrl: string | null;
      materialName: string | null;
      subject: { name: string };
      gradeLevel: { name: string; level: "SD" | "SMP" | "SMA" };
      sessionTime: { startTime: string; endTime: string };
      teacher: { user: { fullName: string } };
    };
  };

  let upcomingSessions: UpcomingSessionItem[] = [];

  if (studentProfile) {
    const [total, hadir, materials, upcoming] = await Promise.all([
      prisma.scheduleStudent.count({
        where: {
          studentId: studentProfile.id,
          schedule: { sessionDate: { gte: monthStart, lt: monthEnd } },
        },
      }),
      prisma.scheduleStudent.count({
        where: {
          studentId: studentProfile.id,
          status: "HADIR",
          schedule: { sessionDate: { gte: monthStart, lt: monthEnd } },
        },
      }),
      prisma.scheduleStudent.count({
        where: {
          studentId: studentProfile.id,
          schedule: {
            sessionDate: { gte: monthStart, lt: monthEnd },
            materialUrl: { not: null },
          },
        },
      }),
      prisma.scheduleStudent.findMany({
        where: {
          studentId: studentProfile.id,
          schedule: { sessionDate: { gte: todayStart } },
        },
        select: {
          id: true,
          schedule: {
            select: {
              id: true,
              sessionDate: true,
              materialUrl: true,
              materialName: true,
              subject: { select: { name: true } },
              gradeLevel: { select: { name: true, level: true } },
              sessionTime: { select: { startTime: true, endTime: true } },
              teacher: { select: { user: { select: { fullName: true } } } },
            },
          },
        },
        orderBy: [
          { schedule: { sessionDate: "asc" } },
          { schedule: { sessionTime: { startTime: "asc" } } },
        ],
        take: 5,
      }),
    ]);

    totalSessions = total;
    hadirCount = hadir;
    materialCount = materials;
    upcomingSessions = upcoming;
  }

  const academicHistories = studentProfile?.academicHistories ?? [];
  const currentHistory = academicHistories.find((h) => h.isCurrent) ?? academicHistories[0];
  const progressPct = Math.min(
    100,
    Math.round((totalSessions / Math.max(monthlyTarget, 1)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Hero Summary Banner */}
      <section className="rounded-xl border border-primary/15 bg-gradient-to-br from-primary-soft/80 via-card to-brand-teal-soft/70 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-3 py-1 text-xs font-medium text-foreground shadow-2xs ring-1 ring-border">
                <GraduationCap className="size-3.5 text-primary" aria-hidden="true" />
                {currentHistory
                  ? `${currentHistory.school.name} • Kelas ${currentHistory.className}`
                  : "Portal Siswa Pribadi Unggul"}
              </span>
              {currentHistory && <LevelBadge level={currentHistory.level} />}
            </div>

            <div className="space-y-1">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Halo, {user.fullName}!
              </h1>
              <p className="text-sm text-muted-foreground">
                Pantau progres kuota belajar bulanan, jadwal pertemuan mendatang,
                dan materi dari pengajar Anda.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-card/90 px-3 py-1.5 ring-1 ring-border tabular-nums">
                <CheckCircle2 className="size-3.5 text-brand-teal" aria-hidden="true" />
                Hadir: {hadirCount} sesi
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-card/90 px-3 py-1.5 ring-1 ring-border tabular-nums">
                <BookOpen className="size-3.5 text-primary" aria-hidden="true" />
                Materi Tersedia: {materialCount} file
              </span>
            </div>
          </div>

          {/* Widget Progres Kuota Sesi Bulanan */}
          <div className="rounded-xl border border-border bg-card p-4 shadow-2xs lg:col-span-5">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Kuota Sesi Bulan Ini ({currentMonth})
                </p>
                <p className="mt-1 font-heading text-2xl font-bold text-foreground tabular-nums">
                  {totalSessions}{" "}
                  <span className="text-sm font-medium text-muted-foreground">
                    dari {monthlyTarget} Sesi
                  </span>
                </p>
              </div>
              <span className="rounded-full bg-brand-teal-soft px-2.5 py-0.5 text-xs font-bold text-brand-teal-soft-foreground tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-teal to-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <p className="mt-2.5 text-xs text-muted-foreground">
              Target standar 16 sesi per bulan (bersifat fleksibel sesuai jadwal).
            </p>
          </div>
        </div>
      </section>

      {/* Grid 2 Kolom: Jadwal Mendatang & Riwayat Akademik */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kiri: Jadwal Belajar Mendatang */}
        <Card className="lg:col-span-7">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Jadwal Belajar Mendatang</CardTitle>
            <CardDescription>
              Pertemuan terdekat beserta tautan materi dari guru.
            </CardDescription>
            <CardAction>
              <Link
                href="/student/schedules"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Lihat Semua
                <ArrowRight className="size-3.5" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-2">
            {upcomingSessions.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Belum ada jadwal mendatang"
                description="Jadwal pertemuan berikutnya akan muncul di sini setelah dijadwalkan oleh Staff."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map(({ id, schedule }) => {
                  const { day, month } = formatDayAndMonth(schedule.sessionDate);
                  return (
                    <div
                      key={id}
                      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-primary/20 bg-primary-soft py-1.5 text-center">
                          <span className="text-base leading-none font-bold text-primary tabular-nums">
                            {day}
                          </span>
                          <span className="mt-0.5 text-[10px] font-semibold tracking-wide text-primary-soft-foreground uppercase">
                            {month}
                          </span>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate font-heading text-sm font-semibold text-foreground">
                              {schedule.subject.name}
                            </p>
                            <LevelBadge level={schedule.gradeLevel.level} />
                          </div>
                          <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="size-3 text-primary" aria-hidden="true" />
                              {schedule.sessionTime.startTime} - {schedule.sessionTime.endTime}
                            </span>
                            <span>&middot;</span>
                            <span className="truncate">
                              {schedule.teacher.user.fullName}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {schedule.materialUrl ? (
                          <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={
                              <a
                                href={schedule.materialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                              />
                            }
                          >
                            <Download className="size-3.5" />
                            Materi
                          </Button>
                        ) : (
                          <span className="inline-block rounded-md bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
                            Belum ada materi
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Kanan: Timeline Riwayat Akademik & Sekolah */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Riwayat Akademik &amp; Sekolah</CardTitle>
            <CardDescription>
              Rekam jejak asal sekolah dan tingkat kelas Anda.
            </CardDescription>
            <CardAction>
              <Link
                href="/student/academic-history"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Detail
                <ArrowRight className="size-3.5" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-2">
            {academicHistories.length === 0 ? (
              <EmptyState
                icon={School}
                title="Belum ada riwayat sekolah"
                description="Tambahkan riwayat sekolah dan kelas pada menu Riwayat Akademik."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <ol className="relative space-y-4 border-l border-border pl-5">
                {academicHistories.map((history) => (
                  <li key={history.id} className="relative">
                    <span
                      className={`absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-card ${
                        history.isCurrent ? "bg-brand-teal" : "bg-muted-foreground/40"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                          {history.academicYear}
                        </span>
                        <LevelBadge level={history.level} />
                        {history.isCurrent && <StatusBadge status="aktif" />}
                      </div>
                      <p className="font-heading text-sm font-semibold text-foreground">
                        {history.school.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Kelas {history.className}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
