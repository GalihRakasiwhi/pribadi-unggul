import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  Clock,
  User,
  Wallet,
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

function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

const QUICK_LINKS = [
  {
    href: "/teacher/schedules",
    label: "Jadwal Mengajar & Materi",
    description: "Kelola absensi siswa dan unggah materi pertemuan.",
    icon: Calendar,
  },
  {
    href: "/teacher/payroll",
    label: "Rekap Upah Mengajar",
    description: "Pantau honor sesi terlaksana per jenjang & tahun.",
    icon: Wallet,
  },
  {
    href: "/teacher/profile",
    label: "Profil Pengajar",
    description: "Perbarui biodata, nomor kontak, dan foto profil.",
    icon: User,
  },
] as const;

export default async function TeacherDashboardPage() {
  const user = await requireRouteRole(["TEACHER"]);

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

  const teacherProfile = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });

  let monthTotal = 0;
  let monthCompleted = 0;
  let todayCount = 0;

  type TeacherUpcomingSchedule = {
    id: string;
    sessionDate: Date;
    isCompleted: boolean;
    subject: { name: string };
    gradeLevel: { name: string; level: "SD" | "SMP" | "SMA" };
    sessionTime: { startTime: string; endTime: string };
    _count: { students: number };
  };

  let upcomingSchedules: TeacherUpcomingSchedule[] = [];

  if (teacherProfile) {
    const [total, completed, today, upcoming] = await Promise.all([
      prisma.schedule.count({
        where: {
          teacherId: teacherProfile.id,
          sessionDate: { gte: monthStart, lt: monthEnd },
        },
      }),
      prisma.schedule.count({
        where: {
          teacherId: teacherProfile.id,
          isCompleted: true,
          sessionDate: { gte: monthStart, lt: monthEnd },
        },
      }),
      prisma.schedule.count({
        where: {
          teacherId: teacherProfile.id,
          sessionDate: { gte: todayStart, lt: todayEnd },
        },
      }),
      prisma.schedule.findMany({
        where: {
          teacherId: teacherProfile.id,
          sessionDate: { gte: todayStart },
        },
        select: {
          id: true,
          sessionDate: true,
          isCompleted: true,
          subject: { select: { name: true } },
          gradeLevel: { select: { name: true, level: true } },
          sessionTime: { select: { startTime: true, endTime: true } },
          _count: { select: { students: true } },
        },
        orderBy: [{ sessionDate: "asc" }, { sessionTime: { startTime: "asc" } }],
        take: 5,
      }),
    ]);

    monthTotal = total;
    monthCompleted = completed;
    todayCount = today;
    upcomingSchedules = upcoming;
  }

  const kpis = [
    {
      label: `Sesi Bulan Ini (${currentMonth})`,
      value: monthTotal,
      helper: "Total jadwal mengajar bulan ini",
      href: "/teacher/schedules",
      icon: Calendar,
      iconBg: "bg-primary-soft text-primary",
    },
    {
      label: "Sesi Terlaksana",
      value: monthCompleted,
      helper: "Dasar perhitungan rekap upah",
      href: "/teacher/payroll",
      icon: CalendarCheck2,
      iconBg: "bg-brand-teal-soft text-brand-teal",
    },
    {
      label: "Jadwal Hari Ini",
      value: todayCount,
      helper: "Pertemuan mengajar hari ini",
      href: "/teacher/schedules",
      icon: CalendarClock,
      iconBg: "bg-brand-orange-soft text-brand-orange",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Guru"
        description={`Selamat datang, ${user.fullName}. Kelola jadwal mengajar, absensi siswa, materi, dan rekap upah.`}
        action={
          <Button nativeButton={false} render={<Link href="/teacher/schedules" />}>
            <Calendar className="size-4" />
            Jadwal Mengajar
          </Button>
        }
      />

      {/* Row 1: 3 KPI Cards */}
      <section
        aria-label="Ringkasan Aktivitas Mengajar"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {kpis.map((item) => {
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
                <CardContent>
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

      {/* Row 2: Jadwal Mendatang & Akses Cepat */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Jadwal Mengajar Mendatang</CardTitle>
            <CardDescription>
              5 pertemuan terdekat yang dijadwalkan untuk Anda.
            </CardDescription>
            <CardAction>
              <Link
                href="/teacher/schedules"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Lihat Semua
                <ArrowRight className="size-3.5" />
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-2">
            {upcomingSchedules.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Belum ada jadwal mengajar mendatang"
                description="Jadwal baru dari Staff akan otomatis tampil di sini."
                className="border-0 bg-transparent py-8"
              />
            ) : (
              <div className="space-y-3">
                {upcomingSchedules.map((session) => (
                  <div
                    key={session.id}
                    className={cn(
                      "flex flex-col gap-3 rounded-lg border border-border border-l-4 bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between",
                      LEVEL_ACCENT_BORDER[session.gradeLevel.level]
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground">
                          {formatShortDate(session.sessionDate)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
                          <Clock className="size-3 text-primary" aria-hidden="true" />
                          {session.sessionTime.startTime} - {session.sessionTime.endTime}
                        </span>
                        <LevelBadge level={session.gradeLevel.level} />
                      </div>
                      <p className="truncate font-heading text-sm font-semibold text-foreground">
                        {session.subject.name} &mdash; {session.gradeLevel.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {session._count.students} Siswa dijadwalkan
                      </p>
                    </div>

                    <div className="shrink-0">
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

        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Akses Cepat</CardTitle>
            <CardDescription>
              Navigasi langsung ke fitur utama pengajar.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-2">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-lg border border-border p-3 transition-colors duration-150 hover:border-primary/40 hover:bg-primary-soft/40"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center justify-between text-sm font-semibold text-foreground group-hover:text-primary">
                      <span className="truncate">{item.label}</span>
                      <ArrowRight className="size-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
