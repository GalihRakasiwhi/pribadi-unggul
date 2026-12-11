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

export type NavGroupKey = "UTAMA" | "AKADEMIK" | "OPERASIONAL";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  description: string;
  enabled: boolean;
  group?: NavGroupKey;
}

export interface NavGroup {
  label: string | null;
  items: NavItem[];
}

const STAFF_NAV_ITEMS: NavItem[] = [
  {
    label: "Ringkasan",
    href: "/staff",
    icon: "layout-dashboard",
    description: "Ringkasan operasional dan status modul bimbel.",
    enabled: true,
    group: "UTAMA",
  },
  {
    label: "Jadwal Dinamis",
    href: "/staff/schedules",
    icon: "calendar",
    description: "Penjadwalan sesi privat per guru, mapel, dan siswa.",
    enabled: true,
    group: "UTAMA",
  },
  {
    label: "Siswa",
    href: "/staff/students",
    icon: "users",
    description: "Kelola data siswa, target sesi bulanan, dan akun.",
    enabled: true,
    group: "AKADEMIK",
  },
  {
    label: "Guru",
    href: "/staff/teachers",
    icon: "graduation-cap",
    description: "Kelola data pengajar, mapel, jenjang, dan tarif.",
    enabled: true,
    group: "AKADEMIK",
  },
  {
    label: "Mapel & Jenjang",
    href: "/staff/academics",
    icon: "book-open",
    description: "Master mata pelajaran dan tingkatan kelas.",
    enabled: true,
    group: "AKADEMIK",
  },
  {
    label: "Sekolah",
    href: "/staff/schools",
    icon: "school",
    description: "Master data sekolah asal untuk analisis potensi.",
    enabled: true,
    group: "AKADEMIK",
  },
  {
    label: "Slot Sesi",
    href: "/staff/session-times",
    icon: "clock",
    description: "Pengaturan jam dan slot waktu pertemuan.",
    enabled: true,
    group: "AKADEMIK",
  },
  {
    label: "Rekap Upah Guru",
    href: "/staff/payroll",
    icon: "wallet",
    description: "Rekapitulasi honor mengajar berdasarkan jenjang & tahun.",
    enabled: true,
    group: "OPERASIONAL",
  },
  {
    label: "Dokumentasi",
    href: "/staff/documentations",
    icon: "camera",
    description: "Unggah dan arsip dokumentasi kegiatan bimbel.",
    enabled: true,
    group: "OPERASIONAL",
  },
  {
    label: "Profil Saya",
    href: "/staff/profile",
    icon: "user",
    description: "Perbarui data pribadi, jabatan staff, dan foto profil.",
    enabled: true,
    group: "OPERASIONAL",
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
    label: "Rekap Upah",
    href: "/teacher/payroll",
    icon: "wallet",
    description: "Pantau estimasi dan riwayat upah sesi terlaksana.",
    enabled: true,
  },
  {
    label: "Profil Saya",
    href: "/teacher/profile",
    icon: "user",
    description: "Perbarui data pribadi, bio pengajar, dan foto profil.",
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
    label: "Jadwal, Kehadiran & Materi",
    href: "/student/schedules",
    icon: "calendar",
    description:
      "Lihat jadwal belajar, progres kuota bulanan, kehadiran, dan materi guru.",
    enabled: true,
  },
  {
    label: "Riwayat Akademik",
    href: "/student/academic-history",
    icon: "school",
    description: "Lihat riwayat sekolah dan kelas yang tercatat.",
    enabled: true,
  },
  {
    label: "Profil Saya",
    href: "/student/profile",
    icon: "user",
    description: "Perbarui data kontak, orang tua/wali, dan foto profil.",
    enabled: true,
  },
];

const ADMIN_ONLY_STAFF_NAV_ITEM: NavItem = {
  label: "Kelola Staff & Role",
  href: "/staff/users",
  icon: "users",
  description: "Tambah akun staff, ubah role, nonaktifkan, atau hapus akun.",
  enabled: true,
  group: "OPERASIONAL",
};

export function getNavItemsByRole(role: Role): NavItem[] {
  switch (role) {
    case "ADMIN":
      return [...STAFF_NAV_ITEMS, ADMIN_ONLY_STAFF_NAV_ITEM];
    case "STAFF":
      return STAFF_NAV_ITEMS;
    case "TEACHER":
      return TEACHER_NAV_ITEMS;
    case "STUDENT":
      return STUDENT_NAV_ITEMS;
  }
}

const STAFF_GROUP_ORDER: NavGroupKey[] = ["UTAMA", "AKADEMIK", "OPERASIONAL"];

export function getNavGroupsByRole(role: Role): NavGroup[] {
  const items = getNavItemsByRole(role);

  if (role !== "ADMIN" && role !== "STAFF") {
    return [{ label: null, items }];
  }

  return STAFF_GROUP_ORDER.map((groupKey) => ({
    label: groupKey,
    items: items.filter((item) => item.group === groupKey),
  })).filter((group) => group.items.length > 0);
}
