import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import Image from "next/image";
import { redirect } from "next/navigation";
import { CalendarDays, Target, Wallet } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardPathByRole } from "@/lib/role-routes";

export const instant = false;

export const metadata: Metadata = {
  title: "Masuk",
};

const FEATURE_HIGHLIGHTS = [
  {
    icon: CalendarDays,
    title: "Jadwal Dinamis",
    description: "Penjadwalan privat & kelompok tanpa bentrok",
  },
  {
    icon: Target,
    title: "Pantau Kuota 16 Sesi",
    description: "Progres kehadiran siswa terukur setiap bulan",
  },
  {
    icon: Wallet,
    title: "Rekap Upah Otomatis",
    description: "Kalkulasi honor pengajar akurat per sesi",
  },
] as const;

async function getCurrentYear(): Promise<number> {
  "use cache";
  cacheLife("max");
  return new Date().getFullYear();
}

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(getDashboardPathByRole(user.activeRole));
  }

  const currentYear = await getCurrentYear();

  return (
    <main className="grid min-h-screen w-full grid-cols-1 bg-card lg:grid-cols-[45fr_55fr]">
      {/* Panel Kiri (Desktop): Branding & Highlight Fitur */}
      <section
        aria-label="Informasi Platform Bimbel Pribadi Unggul"
        className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary to-brand-teal p-10 text-primary-foreground lg:flex xl:p-12"
      >
        {/* Pola titik halus & scrim untuk kontras teks */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] bg-[length:24px_24px]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-slate-950/15"
          aria-hidden="true"
        />

        {/* Tag atas */}
        <div className="relative z-10 flex items-center gap-2.5">
          <span
            className="size-2.5 shrink-0 rounded-full bg-brand-orange"
            aria-hidden="true"
          />
          <span className="text-xs font-medium tracking-wide text-white/95">
            Sistem Manajemen Bimbingan Belajar Privat
          </span>
        </div>

        {/* Headline & 3 Highlight Fitur */}
        <div className="relative z-10 my-auto flex max-w-md flex-col gap-5 py-8">
          <h1 className="font-heading text-3xl leading-tight font-bold tracking-tight text-balance text-white">
            Kelola Pembelajaran Privat Lebih Terstruktur
          </h1>
          <p className="text-sm leading-relaxed text-pretty text-white/90">
            Satu portal terpadu bagi Staff operasional, Guru pengajar, dan Siswa
            untuk mengatur jadwal sesi, memantau kuota belajar, dan merekap upah
            secara transparan.
          </p>

          <div className="flex flex-col gap-3 pt-2">
            {FEATURE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-3.5 rounded-xl border border-white/20 bg-slate-950/20 px-4 py-3 backdrop-blur-xs"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-white">
                      {item.title}
                    </span>
                    <span className="text-xs text-white/85">
                      {item.description}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer kiri */}
        <div className="relative z-10 text-xs text-white/90">
          Terpercaya untuk Staff &middot; Guru &middot; Siswa
        </div>
      </section>

      {/* Panel Kanan: Logo & Formulir Masuk */}
      <section
        aria-label="Formulir Masuk"
        className="flex min-h-screen flex-col items-center justify-between bg-card px-6 py-8 sm:px-10"
      >
        <div className="my-auto flex w-full max-w-[400px] flex-col gap-7">
          {/* Logo Penuh */}
          <div className="flex items-center">
            <Image
              src="/logo_pu.svg"
              alt="Logo Bimbel Pribadi Unggul"
              width={140}
              height={120}
              priority
              className="h-14 w-auto object-contain"
            />
          </div>

          {/* Heading & Subjudul */}
          <div className="space-y-1.5">
            <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              Selamat Datang Kembali
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Masuk menggunakan Email atau ID Pengguna (Username / Kode Guru /
              NIS).
            </p>
          </div>

          {/* Form Login */}
          <LoginForm />
        </div>

        {/* Footer */}
        <footer className="w-full max-w-[400px] pt-8 text-center">
          <p className="text-xs text-muted-foreground">
            &copy; {currentYear} Bimbel Pribadi Unggul
          </p>
        </footer>
      </section>
    </main>
  );
}
