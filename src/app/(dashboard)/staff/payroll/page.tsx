import Link from "next/link";
import { ArrowLeft, ArrowRight, Wallet } from "lucide-react";
import { PayrollFilterBar } from "@/components/shared/payroll-filter-bar";
import { TeacherPayrollView } from "@/components/shared/teacher-payroll-view";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { calculateTeacherPayroll, formatRupiah } from "@/lib/payroll";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

interface StaffPayrollPageProps {
  searchParams: Promise<{
    year?: string;
    month?: string;
    teacherId?: string;
  }>;
}

function parseYearParam(rawYear: string | undefined): number {
  const parsed = Number(rawYear);
  if (Number.isInteger(parsed) && parsed >= 2020 && parsed <= 2100) {
    return parsed;
  }
  return new Date().getUTCFullYear();
}

function parseMonthParam(rawMonth: string | undefined): number | null {
  const parsed = Number(rawMonth);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 12) {
    return parsed;
  }
  return null;
}

export default async function StaffPayrollPage({
  searchParams,
}: StaffPayrollPageProps) {
  await requireRouteRole(["ADMIN", "STAFF"]);

  const resolvedParams = await searchParams;
  const year = parseYearParam(resolvedParams.year);
  const month = parseMonthParam(resolvedParams.month);
  const selectedTeacherId = resolvedParams.teacherId?.trim() || null;

  const teacherRows = await prisma.teacherProfile.findMany({
    orderBy: { user: { fullName: "asc" } },
    select: {
      id: true,
      user: {
        select: {
          fullName: true,
          identifier: true,
        },
      },
      rates: {
        select: {
          educationLevel: true,
          effectiveYear: true,
          ratePerSession: true,
        },
      },
      schedules: {
        where: { isCompleted: true },
        orderBy: [{ sessionDate: "desc" }, { sessionTime: { startTime: "asc" } }],
        select: {
          id: true,
          sessionDate: true,
          sessionTime: { select: { label: true } },
          subject: { select: { name: true } },
          gradeLevel: { select: { name: true, level: true } },
        },
      },
    },
  });

  const teacherPayrolls = teacherRows.map((teacher) => {
    const summary = calculateTeacherPayroll({
      schedules: teacher.schedules.map((s) => ({
        id: s.id,
        sessionDate: s.sessionDate,
        sessionTimeLabel: s.sessionTime.label,
        subjectName: s.subject.name,
        gradeLevelName: s.gradeLevel.name,
        educationLevel: s.gradeLevel.level,
      })),
      rates: teacher.rates,
      year,
      month,
    });

    return {
      id: teacher.id,
      fullName: teacher.user.fullName,
      identifier: teacher.user.identifier,
      summary,
    };
  });

  const yearSet = new Set<number>([new Date().getUTCFullYear(), year]);
  for (const item of teacherPayrolls) {
    for (const y of item.summary.availableYears) {
      yearSet.add(y);
    }
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const selectedTeacher = selectedTeacherId
    ? teacherPayrolls.find((t) => t.id === selectedTeacherId) ?? null
    : null;

  const totalSessionsAll = teacherPayrolls.reduce(
    (sum, t) => sum + t.summary.totalSessions,
    0
  );
  const totalAmountAll = teacherPayrolls.reduce(
    (sum, t) => sum + t.summary.totalAmount,
    0
  );
  const totalUnratedAll = teacherPayrolls.reduce(
    (sum, t) => sum + t.summary.unratedSessionsCount,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Rekap Upah Guru
          </h1>
          <p className="text-sm text-muted-foreground">
            Rekapitulasi honor mengajar berdasarkan sesi terlaksana, jenjang,
            dan tahun berlaku.
          </p>
        </div>

        <PayrollFilterBar
          basePath="/staff/payroll"
          year={year}
          availableYears={availableYears}
          month={month}
          teachers={teacherPayrolls.map((t) => ({
            id: t.id,
            fullName: t.fullName,
            identifier: t.identifier,
          }))}
          selectedTeacherId={selectedTeacher?.id ?? null}
        />
      </div>

      {selectedTeacher ? (
        <div className="space-y-4">
          <Link
            href={`/staff/payroll?year=${year}${month !== null ? `&month=${month}` : ""}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Kembali ke ringkasan semua guru
          </Link>

          <TeacherPayrollView
            teacherName={`${selectedTeacher.fullName} (${selectedTeacher.identifier})`}
            summary={selectedTeacher.summary}
          />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Sesi Terlaksana</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {totalSessionsAll} sesi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Seluruh guru &middot; Tahun {year}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Rekap Upah</CardDescription>
                <CardTitle className="flex items-center gap-2 text-2xl font-bold">
                  <Wallet className="size-5 text-muted-foreground" />
                  {formatRupiah(totalAmountAll)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Sesuai tarif aktif masing-masing guru di tahun {year}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Sesi Belum Bertarif</CardDescription>
                <CardTitle className="text-2xl font-bold">
                  {totalUnratedAll} sesi
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Atur tarif pada menu Guru bila masih ada sesi tanpa tarif
                </p>
              </CardContent>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>
                Ringkasan per Guru ({teacherPayrolls.length})
              </CardTitle>
              <CardDescription>
                Klik &ldquo;Lihat Detail&rdquo; untuk memeriksa rincian bulanan
                dan daftar sesi tiap guru.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {teacherPayrolls.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Belum ada data guru terdaftar.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b text-xs text-muted-foreground">
                        <th className="py-2 pr-4 font-medium">Guru</th>
                        <th className="px-3 py-2 font-medium">SD</th>
                        <th className="px-3 py-2 font-medium">SMP</th>
                        <th className="px-3 py-2 font-medium">SMA</th>
                        <th className="px-3 py-2 font-medium">Total Sesi</th>
                        <th className="px-3 py-2 text-right font-medium">
                          Total Upah
                        </th>
                        <th className="py-2 pl-4 text-right font-medium">
                          Detail
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {teacherPayrolls.map((item) => {
                        const sdCount =
                          item.summary.levelSummaries.find(
                            (l) => l.level === "SD"
                          )?.sessionCount ?? 0;
                        const smpCount =
                          item.summary.levelSummaries.find(
                            (l) => l.level === "SMP"
                          )?.sessionCount ?? 0;
                        const smaCount =
                          item.summary.levelSummaries.find(
                            (l) => l.level === "SMA"
                          )?.sessionCount ?? 0;

                        const detailHref = `/staff/payroll?year=${year}${
                          month !== null ? `&month=${month}` : ""
                        }&teacherId=${item.id}`;

                        return (
                          <tr key={item.id}>
                            <td className="py-2.5 pr-4">
                              <p className="font-medium">{item.fullName}</p>
                              <p className="text-xs text-muted-foreground">
                                {item.identifier}
                              </p>
                            </td>
                            <td className="px-3 py-2.5">{sdCount}</td>
                            <td className="px-3 py-2.5">{smpCount}</td>
                            <td className="px-3 py-2.5">{smaCount}</td>
                            <td className="px-3 py-2.5 font-medium">
                              {item.summary.totalSessions} sesi
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold">
                              {formatRupiah(item.summary.totalAmount)}
                              {item.summary.unratedSessionsCount > 0 && (
                                <p className="text-[11px] font-normal text-amber-600">
                                  {item.summary.unratedSessionsCount} belum
                                  bertarif
                                </p>
                              )}
                            </td>
                            <td className="py-2.5 pl-4 text-right">
                              <Link
                                href={detailHref}
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                              >
                                Lihat Detail
                                <ArrowRight className="size-3" />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
