import { PayrollFilterBar } from "@/components/shared/payroll-filter-bar";
import { TeacherPayrollView } from "@/components/shared/teacher-payroll-view";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateTeacherPayroll } from "@/lib/payroll";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

interface TeacherPayrollPageProps {
  searchParams: Promise<{ year?: string; month?: string }>;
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

export default async function TeacherPayrollPage({
  searchParams,
}: TeacherPayrollPageProps) {
  const user = await requireRouteRole(["TEACHER"]);

  const teacherProfile = await prisma.teacherProfile.findUnique({
    where: { userId: user.id },
    select: {
      id: true,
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

  if (!teacherProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profil Guru Belum Tersedia</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Akun Anda belum terhubung dengan profil guru. Hubungi Admin atau
            Staff untuk melengkapi data guru Anda.
          </p>
        </CardContent>
      </Card>
    );
  }

  const resolvedParams = await searchParams;
  const year = parseYearParam(resolvedParams.year);
  const month = parseMonthParam(resolvedParams.month);

  const summary = calculateTeacherPayroll({
    schedules: teacherProfile.schedules.map((s) => ({
      id: s.id,
      sessionDate: s.sessionDate,
      sessionTimeLabel: s.sessionTime.label,
      subjectName: s.subject.name,
      gradeLevelName: s.gradeLevel.name,
      educationLevel: s.gradeLevel.level,
    })),
    rates: teacherProfile.rates,
    year,
    month,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Rekap &amp; Riwayat Upah
          </h1>
          <p className="text-sm text-muted-foreground">
            Rincian sesi mengajar terlaksana berdasarkan jenjang dan tahun
            pelaksanaan.
          </p>
        </div>

        <PayrollFilterBar
          basePath="/teacher/payroll"
          year={year}
          availableYears={summary.availableYears}
          month={month}
        />
      </div>

      <TeacherPayrollView teacherName={user.fullName} summary={summary} />
    </div>
  );
}
