import type { EducationLevel } from "@/generated/prisma/enums";

export const EDUCATION_LEVELS: readonly EducationLevel[] = [
  "SD",
  "SMP",
  "SMA",
];

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export interface PayrollScheduleInput {
  id: string;
  sessionDate: Date;
  sessionTimeLabel: string;
  subjectName: string;
  gradeLevelName: string;
  educationLevel: EducationLevel;
}

export interface PayrollRateInput {
  educationLevel: EducationLevel;
  effectiveYear: number;
  ratePerSession: number;
}

export interface LevelPayrollSummary {
  level: EducationLevel;
  sessionCount: number;
  ratePerSession: number | null;
  subtotal: number;
  unratedCount: number;
}

export interface MonthlyPayrollSummary {
  month: number; // 1 - 12
  monthLabel: string;
  countsByLevel: Record<EducationLevel, number>;
  totalSessions: number;
  totalAmount: number;
  unratedCount: number;
}

export interface PayrollSessionDetail {
  id: string;
  sessionDate: string; // YYYY-MM-DD
  sessionTimeLabel: string;
  subjectName: string;
  gradeLevelName: string;
  educationLevel: EducationLevel;
  year: number;
  ratePerSession: number | null;
}

export interface TeacherPayrollSummary {
  year: number;
  month: number | null;
  availableYears: number[];
  totalSessions: number;
  totalAmount: number;
  unratedSessionsCount: number;
  levelSummaries: LevelPayrollSummary[];
  monthlySummaries: MonthlyPayrollSummary[];
  sessionDetails: PayrollSessionDetail[];
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Menghitung rekap upah guru berdasarkan pencocokan eksak jenjang (SD/SMP/SMA)
 * dan tahun pelaksanaan (effectiveYear) agar tarif tahun baru tidak mengubah
 * riwayat upah tahun sebelumnya.
 */
export function calculateTeacherPayroll(params: {
  schedules: PayrollScheduleInput[];
  rates: PayrollRateInput[];
  year: number;
  month?: number | null;
}): TeacherPayrollSummary {
  const { schedules, rates, year, month = null } = params;

  // Peta tarif: key = "${educationLevel}-${effectiveYear}"
  const rateMap = new Map<string, number>();
  for (const rate of rates) {
    rateMap.set(`${rate.educationLevel}-${rate.effectiveYear}`, rate.ratePerSession);
  }

  const yearSet = new Set<number>([new Date().getUTCFullYear(), year]);
  for (const s of schedules) {
    yearSet.add(s.sessionDate.getUTCFullYear());
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const schedulesInYear = schedules.filter(
    (s) => s.sessionDate.getUTCFullYear() === year
  );

  // Hitung rekap 12 bulan untuk tahun terpilih (sebelum filter bulan tunggal)
  const monthlyMap = new Map<number, MonthlyPayrollSummary>();
  for (let m = 1; m <= 12; m += 1) {
    monthlyMap.set(m, {
      month: m,
      monthLabel: MONTH_NAMES[m - 1],
      countsByLevel: { SD: 0, SMP: 0, SMA: 0 },
      totalSessions: 0,
      totalAmount: 0,
      unratedCount: 0,
    });
  }

  for (const s of schedulesInYear) {
    const m = s.sessionDate.getUTCMonth() + 1;
    const entry = monthlyMap.get(m);
    if (!entry) {
      continue;
    }

    const rate = rateMap.get(`${s.educationLevel}-${year}`) ?? null;
    entry.countsByLevel[s.educationLevel] += 1;
    entry.totalSessions += 1;
    if (rate !== null) {
      entry.totalAmount += rate;
    } else {
      entry.unratedCount += 1;
    }
  }

  const monthlySummaries = Array.from(monthlyMap.values()).filter(
    (m) => m.totalSessions > 0
  );

  // Terapkan filter bulan opsional untuk ringkasan kartu, rincian jenjang, dan daftar sesi
  const targetSchedules =
    month !== null
      ? schedulesInYear.filter((s) => s.sessionDate.getUTCMonth() + 1 === month)
      : schedulesInYear;

  const levelCounts: Record<EducationLevel, number> = { SD: 0, SMP: 0, SMA: 0 };
  for (const s of targetSchedules) {
    levelCounts[s.educationLevel] += 1;
  }

  const levelSummaries: LevelPayrollSummary[] = EDUCATION_LEVELS.map(
    (level) => {
      const sessionCount = levelCounts[level];
      const ratePerSession = rateMap.get(`${level}-${year}`) ?? null;
      const subtotal =
        ratePerSession !== null ? sessionCount * ratePerSession : 0;
      const unratedCount = ratePerSession === null ? sessionCount : 0;

      return {
        level,
        sessionCount,
        ratePerSession,
        subtotal,
        unratedCount,
      };
    }
  );

  const totalSessions = targetSchedules.length;
  const totalAmount = levelSummaries.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );
  const unratedSessionsCount = levelSummaries.reduce(
    (sum, item) => sum + item.unratedCount,
    0
  );

  const sessionDetails: PayrollSessionDetail[] = targetSchedules.map((s) => ({
    id: s.id,
    sessionDate: s.sessionDate.toISOString().slice(0, 10),
    sessionTimeLabel: s.sessionTimeLabel,
    subjectName: s.subjectName,
    gradeLevelName: s.gradeLevelName,
    educationLevel: s.educationLevel,
    year,
    ratePerSession: rateMap.get(`${s.educationLevel}-${year}`) ?? null,
  }));

  return {
    year,
    month,
    availableYears,
    totalSessions,
    totalAmount,
    unratedSessionsCount,
    levelSummaries,
    monthlySummaries,
    sessionDetails,
  };
}
