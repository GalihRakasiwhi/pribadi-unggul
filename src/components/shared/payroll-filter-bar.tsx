"use client";

import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";

const MONTH_OPTIONS = [
  { value: "", label: "Semua Bulan" },
  { value: "1", label: "Januari" },
  { value: "2", label: "Februari" },
  { value: "3", label: "Maret" },
  { value: "4", label: "April" },
  { value: "5", label: "Mei" },
  { value: "6", label: "Juni" },
  { value: "7", label: "Juli" },
  { value: "8", label: "Agustus" },
  { value: "9", label: "September" },
  { value: "10", label: "Oktober" },
  { value: "11", label: "November" },
  { value: "12", label: "Desember" },
];

export interface PayrollTeacherFilterOption {
  id: string;
  fullName: string;
  identifier: string;
}

interface PayrollFilterBarProps {
  basePath: string;
  year: number;
  availableYears: number[];
  month: number | null;
  teachers?: PayrollTeacherFilterOption[];
  selectedTeacherId?: string | null;
}

export function PayrollFilterBar({
  basePath,
  year,
  availableYears,
  month,
  teachers,
  selectedTeacherId,
}: PayrollFilterBarProps) {
  const router = useRouter();

  function navigateWithParams(next: {
    year?: number;
    month?: string;
    teacherId?: string;
  }) {
    const params = new URLSearchParams();
    const nextYear = next.year ?? year;
    const nextMonth =
      next.month !== undefined ? next.month : month !== null ? String(month) : "";
    const nextTeacherId =
      next.teacherId !== undefined
        ? next.teacherId
        : (selectedTeacherId ?? "");

    params.set("year", String(nextYear));
    if (nextMonth) {
      params.set("month", nextMonth);
    }
    if (nextTeacherId) {
      params.set("teacherId", nextTeacherId);
    }

    router.push(`${basePath}?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label htmlFor="payroll-year" className="text-xs text-muted-foreground">
          Tahun
        </Label>
        <select
          id="payroll-year"
          value={year}
          onChange={(e) =>
            navigateWithParams({ year: Number(e.target.value) })
          }
          className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <Label
          htmlFor="payroll-month"
          className="text-xs text-muted-foreground"
        >
          Bulan
        </Label>
        <select
          id="payroll-month"
          value={month !== null ? String(month) : ""}
          onChange={(e) => navigateWithParams({ month: e.target.value })}
          className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {MONTH_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {teachers && (
        <div className="space-y-1">
          <Label
            htmlFor="payroll-teacher"
            className="text-xs text-muted-foreground"
          >
            Guru
          </Label>
          <select
            id="payroll-teacher"
            value={selectedTeacherId ?? ""}
            onChange={(e) =>
              navigateWithParams({ teacherId: e.target.value })
            }
            className="flex h-9 max-w-64 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Semua Guru (Ringkasan)</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName} ({t.identifier})
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
