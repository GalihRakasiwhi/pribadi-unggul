import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  Clock,
  GraduationCap,
  School,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LEVEL_ACCENT_BORDER, LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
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
import { cn } from "@/lib/utils";

export const instant = false;

export default async function StaffDashboardPage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);

  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const todayStart = new Date(`${todayStr}T00:00:00.000Z`);
  const todayEnd = new Date(todayStart);
  todayEnd.setUTCDate(todayEnd.getUTCDate() + 1);

  const currentMonth = todayStr.slice(0, 7);
  const monthStart = new Date(`${currentMonth}-01T00:00:00.000Z`);
  const monthEnd = new Date(monthStart);
  monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

  const [
    studentMaleCount,
    studentFemaleCount,
    teacherMaleCount,
    teacherFemaleCount,
    schoolPublicCount,
    schoolPrivateCount,
    todaySchedules,
    studentsWithQuota,
  ] = await Promise.all([
    prisma.studentProfile.count({
      where: { user: { isActive: true, gender: "MALE" } },
    }),
    prisma.studentProfile.count({
      where: { user: { isActive: true, gender: "FEMALE" } },
    }),
    prisma.teacherProfile.count({
      where: { user: { isActive: true, gender: "MALE" } },
    }),
    prisma.teacherProfile.count({
      where: { user: { isActive: true, gender: "FEMALE" } },
    }),
    prisma.school.count({ where: { status: "PUBLIC" } }),
    prisma.school.count({ where: { status: "PRIVATE" } }),
    prisma.schedule.findMany({
      where: {
        sessionDate: { gte: todayStart, lt: todayEnd },
      },
      include: {
        subject: { select: { name: true } },
        gradeLevel: { select: { name: true, level: true } },
        sessionTime: { select: { label: true, startTime: true, endTime: true } },
        teacher: { select: { user: { select: { fullName: true } } } },
        _count: { select: { students: true } },
      },
      orderBy: [{ sessionTime: { startTime: "asc" } }, { createdAt: "asc" }],
      take: 8,
    }),
    prisma.studentProfile.findMany({
      where: { user: { isActive: true } },
      select: {
        id: true,
        monthlyTarget: true,
        user: { select: { fullName: true } },
        scheduleItems: {
          where: {
            schedule: { sessionDate: { gte: monthStart, lt: monthEnd } },
          },
          select: { id: true },
        },
      },
      orderBy: { user: { fullName: "asc" } },
      take: 6,
    }),
  ]);

  const studentTotal = studentMaleCount + studentFemaleCount;
  const teacherTotal = teacherMaleCount + teacherFemaleCount;
  const schoolTotal = schoolPublicCount + schoolPrivateCount;
  const completedTodayCount = todaySchedules.filter((s) => s.isCompleted).length;

  const kpiCards = [
    {
      label: "Total Siswa Aktif",
      value: studentTotal,
      href: "/staff/students",
      icon: Users,
      iconBg: "bg-primary-soft text-primary",
      chips: [
        { label: "L", value: studentMaleCount },
        { label: "P", value: studentFemaleCount },
      ],
      helper: "Siswa aktif terdaftar",
    },
    {
      label: "Guru Aktif",
      value: teacherTotal,
      href: "/staff/teachers",
      icon: GraduationCap,
      iconBg: "bg-brand-teal-soft text-brand-teal",
      chips: [
        { label: "L", value: teacherMaleCount },
        { label: "P", value: teacherFemaleCount },
      ],
      helper: "Pengajar aktif terdaftar",
    },
    {
      label: "Sesi Hari Ini",
      value: todaySchedules.length,
      href: "/staff/schedules",
      icon: CalendarClock,
      iconBg: "bg-brand-orange-soft text-brand-orange",
      chips: [],
      helper: `${completedTodayCount} sesi sudah selesai`,
    },
    {
      label: "Master Sekolah",
      value: schoolTotal,
      href: "/staff/schools",
      icon: School,
      iconBg: "bg-secondary text-foreground",
      chips: [
        { label: "Negeri", value: schoolPublicCount },
        { label: "Swasta", value: schoolPrivateCount },
      ],
      helper: "Asal sekolah tercatat",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Operasional"
        description={`Selamat datang kembali, ${user.fullName}. Pantau aktivitas bimbingan belajar hari ini.`}
        action={
          <Button nativeButton={false} render={<Link href="/staff/schedules" />}>
            <CalendarPlus className="size-4" />
            Kelola Jadwal
          </Button>
        }
      />

      {/* Row 1: 4 KPI Cards */}
      <section
        aria-label="Ringkasan Metrik Operasional"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpiCards.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} href={item.href} className="group block">
              <Card className="h-full transition-colors duration-150 group-hover:border-primary/40">
                <CardHeader className="pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <CardDescription className="font-medium text-muted-foreground">
                      {item.label}
                    </CardDescription>
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg",
                        item.iconBg
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle className="text-3xl font-bold tracking-tight tabular-nums">
                    {item.value}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {item.chips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.chips.map((chip) => (
                        <span
                          key={chip.label}
                          className="rounded-md bg-secondary px-2 py-0.5 text-xs text-muted-foreground tabular-nums"
                        >
                          {chip.label}:{" "}
                          <span className="font-semibold text-foreground">
                            {chip.value}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{item.helper}</span>
                    <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-primary" />
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </section>

      {/* Row 2: Grid Asimetris (Jadwal Hari Ini & Pemantauan Kuota) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kiri: Jadwal Sesi Hari Ini */}
        <Card className="lg:col-span-7 xl:col-span-8">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Jadwal Sesi Hari Ini</CardTitle>
            <CardDescription>
              Daftar sesi pembelajaran privat &amp; kelompok yang dijadwalkan hari ini.
            </CardDescription>
            <CardAction>
              <Link
                href="/staff/schedules"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Lihat Semua
                <ArrowRight className="size-3.5" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-2">
            {todaySchedules.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Belum ada jadwal hari ini"
                description="Tambahkan jadwal sesi baru pada halaman Manajemen Jadwal Dinamis."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <div className="space-y-3">
                {todaySchedules.map((session) => (
                  <div
                    key={session.id}
                    className={cn(
                      "flex flex-col gap-3 rounded-lg border border-border border-l-4 bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between",
                      LEVEL_ACCENT_BORDER[session.gradeLevel.level]
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
                          <Clock className="size-3 text-primary" aria-hidden="true" />
                          {session.sessionTime.startTime} - {session.sessionTime.endTime}
                        </span>
                        <LevelBadge level={session.gradeLevel.level} />
                      </div>
                      <p className="truncate font-heading text-sm font-semibold text-foreground">
                        {session.subject.name} &mdash; {session.gradeLevel.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Pengajar:{" "}
                        <span className="font-medium text-foreground">
                          {session.teacher.user.fullName}
                        </span>{" "}
                        &middot; {session._count.students} Siswa
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <StatusBadge
                        status={session.isCompleted ? "selesai" : "terjadwal"}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Kanan: Pemantauan Kuota Siswa */}
        <Card className="lg:col-span-5 xl:col-span-4">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Pemantauan Kuota Siswa</CardTitle>
            <CardDescription>
              Progres sesi bulan {currentMonth} (target standar 16 sesi).
            </CardDescription>
            <CardAction>
              <Link
                href="/staff/students"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Semua Siswa
                <ArrowRight className="size-3.5" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-2">
            {studentsWithQuota.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Belum ada siswa aktif"
                description="Tambahkan data siswa untuk mulai memantau kuota sesi bulanan."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <div className="space-y-4">
                {studentsWithQuota.map((student) => {
                  const used = student.scheduleItems.length;
                  const target = Math.max(student.monthlyTarget, 1);
                  const pct = Math.min(100, Math.round((used / target) * 100));
                  const isLow = pct < 50;

                  return (
                    <div key={student.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="truncate font-medium text-foreground">
                          {student.user.fullName}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
                          <span className="text-foreground">{used}</span> /{" "}
                          {student.monthlyTarget} sesi
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-300",
                            isLow
                              ? "bg-brand-orange"
                              : "bg-gradient-to-r from-brand-teal to-primary"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
