import { AlertTriangle, Calendar, CheckCircle2, Wallet } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  formatRupiah,
  type TeacherPayrollSummary,
} from "@/lib/payroll";

function formatDisplayDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

interface TeacherPayrollViewProps {
  teacherName: string;
  summary: TeacherPayrollSummary;
}

export function TeacherPayrollView({
  teacherName,
  summary,
}: TeacherPayrollViewProps) {
  return (
    <div className="space-y-6">
      {summary.unratedSessionsCount > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-brand-orange/25 bg-brand-orange-soft px-4 py-3 text-sm text-brand-orange-soft-foreground"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            Terdapat{" "}
            <span className="font-semibold">
              {summary.unratedSessionsCount} sesi terlaksana
            </span>{" "}
            pada tahun {summary.year} yang belum memiliki tarif (
            <code className="text-xs">TeacherRate</code>) untuk jenjang terkait.
            Nominal pada sesi tersebut dihitung Rp0 hingga tarif tahun{" "}
            {summary.year} diatur.
          </p>
        </div>
      )}

      {/* Kartu Ringkasan */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Sesi Terlaksana</CardDescription>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {summary.totalSessions} sesi
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Pengajar: {teacherName} &middot; Tahun {summary.year}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Rekap Upah</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold tabular-nums">
              <Wallet className="size-5 text-primary" />
              {formatRupiah(summary.totalAmount)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Dihitung dari tarif jenjang tahun {summary.year}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Kelengkapan Tarif ({summary.year})</CardDescription>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              {summary.unratedSessionsCount === 0 ? (
                <>
                  <CheckCircle2 className="size-5 text-brand-teal" />
                  Lengkap
                </>
              ) : (
                <>
                  <AlertTriangle className="size-5 text-brand-orange" />
                  {summary.unratedSessionsCount} sesi belum bertarif
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Perubahan tarif tahun baru tidak mengubah riwayat tahun lalu
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Rincian per Jenjang (SD / SMP / SMA) */}
      <Card>
        <CardHeader>
          <CardTitle>Rincian per Jenjang (Tahun {summary.year})</CardTitle>
          <CardDescription>
            Tarif per sesi dicocokkan dengan jenjang dan tahun pelaksanaan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {summary.levelSummaries.map((item) => (
              <div
                key={item.level}
                className="space-y-1.5 rounded-lg border p-3.5"
              >
                <div className="flex items-center justify-between">
                  <LevelBadge level={item.level} />
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {item.sessionCount} sesi
                  </span>
                </div>
                <p className="text-lg font-bold tabular-nums">
                  {formatRupiah(item.subtotal)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Tarif aktif {summary.year}:{" "}
                  <span className="font-medium text-foreground">
                    {item.ratePerSession !== null
                      ? `${formatRupiah(item.ratePerSession)} / sesi`
                      : "Belum diatur"}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Rekap per Bulan */}
      <Card>
        <CardHeader>
          <CardTitle>Rekap Bulanan Tahun {summary.year}</CardTitle>
          <CardDescription>
            Ringkasan jumlah sesi per jenjang dan subtotal upah tiap bulan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary.monthlySummaries.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title={`Belum ada sesi terlaksana pada tahun ${summary.year}`}
              description="Sesi yang ditandai selesai oleh guru akan otomatis terhitung di sini."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/60 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <th className="px-4 py-2.5">Bulan</th>
                    <th className="px-3 py-2.5">SD</th>
                    <th className="px-3 py-2.5">SMP</th>
                    <th className="px-3 py-2.5">SMA</th>
                    <th className="px-3 py-2.5">Total Sesi</th>
                    <th className="px-4 py-2.5 text-right">
                      Subtotal Upah
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {summary.monthlySummaries.map((m) => (
                    <tr key={m.month} className="hover:bg-muted/40">
                      <td className="px-4 py-2.5 font-medium">
                        {m.monthLabel}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{m.countsByLevel.SD}</td>
                      <td className="px-3 py-2.5 tabular-nums">{m.countsByLevel.SMP}</td>
                      <td className="px-3 py-2.5 tabular-nums">{m.countsByLevel.SMA}</td>
                      <td className="px-3 py-2.5 font-medium tabular-nums">
                        {m.totalSessions} sesi
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        {formatRupiah(m.totalAmount)}
                        {m.unratedCount > 0 && (
                          <span className="ml-1.5 text-xs font-normal text-brand-orange-soft-foreground">
                            ({m.unratedCount} belum bertarif)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daftar Sesi Terlaksana */}
      <Card>
        <CardHeader>
          <CardTitle>
            Daftar Sesi Terlaksana ({summary.sessionDetails.length})
          </CardTitle>
          <CardDescription>
            Detail pertemuan yang sudah ditandai selesai (isCompleted = true).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {summary.sessionDetails.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Tidak ada sesi terlaksana pada periode yang dipilih.
            </p>
          ) : (
            <div className="divide-y">
              {summary.sessionDetails.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Calendar className="size-3.5 text-primary" />
                        {formatDisplayDate(session.sessionDate)}
                      </span>
                      <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs tabular-nums">
                        {session.sessionTimeLabel}
                      </span>
                      <LevelBadge level={session.educationLevel} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {session.subjectName} &middot; {session.gradeLevelName}
                    </p>
                  </div>

                  <div className="text-sm font-semibold tabular-nums sm:text-right">
                    {session.ratePerSession !== null ? (
                      formatRupiah(session.ratePerSession)
                    ) : (
                      <span className="text-xs font-medium text-brand-orange-soft-foreground">
                        Tarif {session.year} belum diatur
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
