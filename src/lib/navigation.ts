import type { Role } from "@/generated/prisma/enums";

export type NavIconKey =
  | "layout-dashboard"
  | "users"
  | "graduation-cap"
  | "school"
  | "book-open"
  | "clock"
  | "calendar"
  | "wallet"
  | "camera"
  | "clipboard-check"
  | "bar-chart"
  | "user";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  description: string;
  enabled: boolean;
}

const STAFF_NAV_ITEMS: NavItem[] = [
  {
    label: "Ringkasan",
    href: "/staff",
    icon: "layout-dashboard",
    description: "Ringkasan operasional dan status modul bimbel.",
    enabled: true,
  },
  {
    label: "Siswa",
    href: "/staff/students",
    icon: "users",
    description: "Kelola data siswa, target sesi bulanan, dan akun.",
    enabled: true,
  },
  {
    label: "Guru",
    href: "/staff/teachers",
    icon: "graduation-cap",
    description: "Kelola data pengajar, mapel, jenjang, dan tarif.",
    enabled: true,
  },
  {
    label: "Sekolah",
    href: "/staff/schools",
    icon: "school",
    description: "Master data sekolah asal untuk analisis potensi.",
    enabled: true,
  },
  {
    label: "Mapel & Jenjang",
    href: "/staff/academics",
    icon: "book-open",
    description: "Master mata pelajaran dan tingkatan kelas.",
    enabled: true,
  },
  {
    label: "Slot Sesi",
    href: "/staff/session-times",
    icon: "clock",
    description: "Pengaturan jam dan slot waktu pertemuan.",
    enabled: true,
  },
  {
    label: "Jadwal Dinamis",
    href: "/staff/schedules",
    icon: "calendar",
    description: "Penjadwalan sesi privat per guru, mapel, dan siswa.",
    enabled: true,
  },
  {
    label: "Rekap Upah Guru",
    href: "/staff/payroll",
    icon: "wallet",
    description: "Rekapitulasi honor mengajar berdasarkan jenjang & tahun.",
    enabled: true,
  },
  {
    label: "Dokumentasi",
    href: "/staff/documentations",
    icon: "camera",
    description: "Unggah dan arsip dokumentasi kegiatan bimbel.",
    enabled: true,
  },
];

const TEACHER_NAV_ITEMS: NavItem[] = [
  {
    label: "Ringkasan",
    href: "/teacher",
    icon: "layout-dashboard",
    description: "Ringkasan aktivitas mengajar Anda.",
    enabled: true,
  },
  {
    label: "Jadwal Mengajar",
    href: "/teacher/schedules",
    icon: "calendar",
    description: "Lihat jadwal pertemuan dan daftar siswa.",
    enabled: true,
  },
  {
    label: "Absensi & Materi",
    href: "/teacher/sessions",
    icon: "clipboard-check",
    description: "Catat kehadiran siswa, materi, dan status sesi.",
    enabled: false,
  },
  {
    label: "Rekap Upah",
    href: "/teacher/payroll",
    icon: "wallet",
    description: "Pantau estimasi dan riwayat upah sesi terlaksana.",
    enabled: true,
  },
];

const STUDENT_NAV_ITEMS: NavItem[] = [
  {
    label: "Ringkasan",
    href: "/student",
    icon: "layout-dashboard",
    description: "Ringkasan progres belajar Anda.",
    enabled: true,
  },
  {
    label: "Jadwal Belajar",
    href: "/student/schedules",
    icon: "calendar",
    description: "Lihat jadwal sesi belajar dan materi guru.",
    enabled: false,
  },
  {
    label: "Kuota Bulanan",
    href: "/student/quota",
    icon: "bar-chart",
    description: "Pantau progres target 16 sesi per bulan.",
    enabled: false,
  },
  {
    label: "Riwayat Akademik",
    href: "/student/academic-history",
    icon: "school",
    description: "Lihat riwayat sekolah dan kelas yang tercatat.",
    enabled: false,
  },
  {
    label: "Profil Saya",
    href: "/student/profile",
    icon: "user",
    description: "Perbarui data kontak, orang tua/wali, dan foto profil.",
    enabled: true,
  },
];

export function getNavItemsByRole(role: Role): NavItem[] {
  switch (role) {
    case "ADMIN":
    case "STAFF":
      return STAFF_NAV_ITEMS;
    case "TEACHER":
      return TEACHER_NAV_ITEMS;
    case "STUDENT":
      return STUDENT_NAV_ITEMS;
  }
}
