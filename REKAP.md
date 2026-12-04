# Rekap Struktur & Alur Project — Bimbel Pribadi Unggul

Dokumen ini merangkum daftar file utama yang telah dibuat beserta alur kerjanya agar mudah dipahami dan dilanjutkan ke fitur berikutnya.

---

## 1. Konfigurasi & Database (Prisma + PostgreSQL)

- `next.config.ts` — Konfigurasi Next.js 16 (Turbopack, `cacheComponents`, `partialPrefetching`, dan `workerThreads` untuk kompatibilitas Windows).
- `.env` / `.env.example` — Konfigurasi `DATABASE_URL` (PostgreSQL) dan `AUTH_SECRET` (secret untuk signing JWT sesi).
- `prisma7.config.ts` — Konfigurasi Prisma 7 (lokasi schema, migrations, dan command seed `npx tsx prisma/seed.ts`).
- `prisma/schema.prisma` — Skema database lengkap (User multi-role, Staff/Teacher/Student profile, School, StudentAcademicHistory, Subject, GradeLevel, TeacherRate, SessionTime, Schedule, ScheduleStudent, ActivityDocumentation).
- `prisma/seed.ts` — Script seed idempotent (`upsert`) untuk membuat akun `ADMIN` pertama dengan password yang di-hash menggunakan `bcryptjs`.
- `src/lib/prisma.ts` — Singleton `PrismaClient` (dari `@/generated/prisma/client` dengan `@prisma/adapter-pg`) agar aman terhadap hot-reload saat development.

---

## 2. Utilitas Inti Auth, RBAC, & Navigasi (`src/lib/`)

- `src/lib/auth.ts` — Inti autentikasi dan otorisasi di server:
  - Hashing & verifikasi password (`bcryptjs`).
  - Pembuatan & verifikasi JWT sesi (`jose` HS256) yang disimpan di HTTP-only cookie (`pu_session`).
  - `authenticateUser()` untuk login via `email`, `username`, atau `identifier` (mendukung siswa tanpa email).
  - `getCurrentUser()` untuk membaca sesi, mengambil user aktif terbaru dari database (tanpa `passwordHash`), dan menentukan `activeRole`.
  - `requireRole()` untuk verifikasi hak akses di Server Actions / Route Handlers.
  - `switchActiveRole()` untuk mengganti `activeRole` di cookie sesi bagi akun multi-role tanpa logout.
- `src/lib/validations/auth.ts` — Skema Zod (`loginSchema`, `switchRoleSchema`) yang dipakai bersama di client dan server.
- `src/lib/role-routes.ts` — Mapping `Role` ke rute dashboard (`ADMIN`/`STAFF` → `/staff`, `TEACHER` → `/teacher`, `STUDENT` → `/student`) dan label tampilan role.
- `src/lib/route-guard.ts` — Helper server `requireRouteRole()` untuk memproteksi layout/halaman per role dan mencegah akses lintas role.
- `src/lib/navigation.ts` — Daftar menu navigasi adaptif per role (label, path, deskripsi, ikon, dan flag `enabled` untuk menandai modul aktif vs *Segera hadir*).

---

## 3. Server Actions (`src/actions/`)

- `src/actions/auth.actions.ts`:
  - `loginAction` — Validasi input via Zod → `authenticateUser` → `createSession` → redirect ke dashboard sesuai `activeRole`.
  - `logoutAction` — `clearSession` → redirect ke `/login`.
  - `switchRoleAction` — Validasi role via Zod → `switchActiveRole` → redirect ke dashboard sesuai role baru.

---

## 4. Halaman & Proteksi Rute (`src/app/`)

- `src/app/page.tsx` — Entry point `/`: jika belum login redirect ke `/login`, jika sudah login redirect ke dashboard sesuai `activeRole`.
- `src/app/(auth)/login/page.tsx` — Halaman publik `/login` (otomatis redirect ke dashboard jika user sudah login).
- `src/app/(dashboard)/layout.tsx` — Layout terproteksi untuk semua halaman dashboard; cek sesi via `getCurrentUser()` dan membungkus halaman dengan `DashboardShell`.
- `src/app/(dashboard)/staff/layout.tsx` & `page.tsx` — Area khusus `ADMIN` dan `STAFF`, menampilkan statistik ringkas dari database (Siswa, Guru, Sekolah, Jadwal) dan pintasan modul operasional.
- `src/app/(dashboard)/teacher/layout.tsx` & `page.tsx` — Area khusus `TEACHER`, menampilkan ringkasan dan pintasan modul guru.
- `src/app/(dashboard)/student/layout.tsx` & `page.tsx` — Area khusus `STUDENT`, menampilkan ringkasan (termasuk target 16 sesi/bulan) dan pintasan modul siswa.

*(Catatan: layout dan halaman yang memeriksa sesi memakai `export const instant = false` agar kompatibel dengan `cacheComponents: true` di Next.js 16.)*

---

## 5. Komponen UI (`src/components/`)

- `src/components/ui/` — Komponen dasar `shadcn/ui` (Base UI): `button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`.
- `src/components/auth/login-form.tsx` — Form login interaktif (`useState` + `loginSchema.safeParse` + `loginAction`).
- `src/components/shared/nav-icons.ts` — Mapping key ikon navigasi ke komponen `lucide-react` (aman dipakai di Server maupun Client Component).
- `src/components/shared/dashboard-shell.tsx` — Shell layout mobile-first (topbar + drawer di mobile, sidebar permanen di desktop), highlight menu aktif, role switcher untuk akun multi-role, dan tombol keluar.
- `src/components/shared/role-overview.tsx` — Komponen tampilan ringkasan awal (statistik + grid kartu modul) yang dipakai bersama oleh `/staff`, `/teacher`, dan `/student`.

---

## 6. Ringkasan Alur Kerja Utama

1. **Alur Login:**
   User mengisi `LoginForm` (`/login`) → validasi client (`loginSchema`) → memanggil `loginAction` → validasi server (`loginSchema`) → `authenticateUser()` cek `email`/`username`/`identifier` & `bcryptjs` → `createSession()` menyimpan JWT di HTTP-only cookie → redirect otomatis ke `/staff`, `/teacher`, atau `/student` sesuai role pertama.
2. **Alur Proteksi Rute & Lintas Role:**
   Setiap akses ke `/staff`, `/teacher`, atau `/student` melewati `(dashboard)/layout.tsx` (cek sesi) dan `[role]/layout.tsx` + `page.tsx` (`requireRouteRole`). Jika belum login → redirect ke `/login`. Jika sudah login tetapi mencoba mengakses rute di luar `activeRole`/hak aksesnya → redirect kembali ke dashboard sesuai `activeRole`.
3. **Alur Ganti Role & Logout:**
   User multi-role menekan tombol role di `DashboardShell` → memanggil `switchRoleAction` → `switchActiveRole()` memvalidasi kepemilikan role & memperbarui cookie sesi → redirect ke dashboard role tujuan tanpa logout. Tombol **Keluar** memanggil `logoutAction` → menghapus cookie sesi → redirect ke `/login`.
