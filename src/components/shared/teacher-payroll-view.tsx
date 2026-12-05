import { AlertTriangle, Calendar, CheckCircle2, Wallet } from "lucide-react";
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
          className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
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
            <CardTitle className="text-2xl font-bold">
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
            <CardTitle className="flex items-center gap-2 text-2xl font-bold">
              <Wallet className="size-5 text-muted-foreground" />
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
                  <CheckCircle2 className="size-5 text-emerald-600" />
                  Lengkap
                </>
              ) : (
                <>
                  <AlertTriangle className="size-5 text-amber-600" />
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
                  <span className="rounded bg-muted px-2 py-0.5 text-xs font-semibold">
                    {item.level}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.sessionCount} sesi
                  </span>
                </div>
                <p className="text-lg font-bold">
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
            <p className="py-6 text-center text-sm text-muted-foreground">
              Belum ada sesi terlaksana pada tahun {summary.year}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Bulan</th>
                    <th className="px-3 py-2 font-medium">SD</th>
                    <th className="px-3 py-2 font-medium">SMP</th>
                    <th className="px-3 py-2 font-medium">SMA</th>
                    <th className="px-3 py-2 font-medium">Total Sesi</th>
                    <th className="py-2 pl-4 text-right font-medium">
                      Subtotal Upah
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {summary.monthlySummaries.map((m) => (
                    <tr key={m.month}>
                      <td className="py-2.5 pr-4 font-medium">
                        {m.monthLabel}
                      </td>
                      <td className="px-3 py-2.5">{m.countsByLevel.SD}</td>
                      <td className="px-3 py-2.5">{m.countsByLevel.SMP}</td>
                      <td className="px-3 py-2.5">{m.countsByLevel.SMA}</td>
                      <td className="px-3 py-2.5 font-medium">
                        {m.totalSessions} sesi
                      </td>
                      <td className="py-2.5 pl-4 text-right font-semibold">
                        {formatRupiah(m.totalAmount)}
                        {m.unratedCount > 0 && (
                          <span className="ml-1.5 text-xs font-normal text-amber-600">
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
                        <Calendar className="size-3.5 text-muted-foreground" />
                        {formatDisplayDate(session.sessionDate)}
                      </span>
                      <span className="rounded bg-muted px-2 py-0.5 text-xs">
                        {session.sessionTimeLabel}
                      </span>
                      <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                        {session.educationLevel}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {session.subjectName} &middot; {session.gradeLevelName}
                    </p>
                  </div>

                  <div className="text-sm font-semibold sm:text-right">
                    {session.ratePerSession !== null ? (
                      formatRupiah(session.ratePerSession)
                    ) : (
                      <span className="text-xs font-medium text-amber-600">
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
