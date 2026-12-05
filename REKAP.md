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
- `src/lib/validations/master.ts` — Skema Zod untuk master akademik (`schoolSchema`, `subjectSchema`, `gradeLevelSchema`, `sessionTimeSchema`).
- `src/lib/validations/teacher.ts` — Skema Zod untuk akun/profil guru (`createTeacherSchema`, `updateTeacherSchema`) dan tarif (`teacherRateSchema`).
- `src/lib/validations/student.ts` — Skema Zod untuk akun/profil siswa (`createStudentSchema`, `updateStudentSchema`) dan riwayat sekolah (`academicHistorySchema`).
- `src/lib/role-routes.ts` — Mapping `Role` ke rute dashboard (`ADMIN`/`STAFF` → `/staff`, `TEACHER` → `/teacher`, `STUDENT` → `/student`) dan label tampilan role.
- `src/lib/route-guard.ts` — Helper server `requireRouteRole()` untuk memproteksi layout/halaman per role dan mencegah akses lintas role.
- `src/lib/navigation.ts` — Daftar menu navigasi adaptif per role (label, path, deskripsi, ikon, dan flag `enabled` untuk menandai modul aktif vs *Segera hadir*).

---

## 3. Server Actions (`src/actions/`)

- `src/actions/auth.actions.ts`:
  - `loginAction` — Validasi input via Zod → `authenticateUser` → `createSession` → redirect ke dashboard sesuai `activeRole`.
  - `logoutAction` — `clearSession` → redirect ke `/login`.
  - `switchRoleAction` — Validasi role via Zod → `switchActiveRole` → redirect ke dashboard sesuai role baru.
- `src/actions/master.actions.ts` — CRUD terproteksi `ADMIN`/`STAFF` untuk `School`, `Subject`, `GradeLevel`, dan `SessionTime`.
- `src/actions/teacher.actions.ts` — Tambah/edit/toggle status aktif akun Guru (termasuk multi-role `TEACHER` + `STAFF`), sinkronisasi mapel & jenjang, serta pengelolaan `TeacherRate`.
- `src/actions/student.actions.ts` — Tambah/edit/toggle status aktif akun Siswa (email opsional) serta pencatatan riwayat sekolah (`addAcademicHistoryAction`).

---

## 4. Halaman & Proteksi Rute (`src/app/`)

- `src/app/page.tsx` — Entry point `/`: jika belum login redirect ke `/login`, jika sudah login redirect ke dashboard sesuai `activeRole`.
- `src/app/(auth)/login/page.tsx` — Halaman publik `/login` (otomatis redirect ke dashboard jika user sudah login).
- `src/app/(dashboard)/layout.tsx` — Layout terproteksi untuk semua halaman dashboard; cek sesi via `getCurrentUser()` dan membungkus halaman dengan `DashboardShell`.
- `src/app/(dashboard)/staff/layout.tsx` & `page.tsx` — Area khusus `ADMIN` dan `STAFF`, menampilkan statistik ringkas (termasuk rincian Male/Female dan Negeri/Swasta dengan link detail) dan pintasan modul operasional.
  - `src/app/(dashboard)/staff/schools/page.tsx` — CRUD Master Sekolah.
  - `src/app/(dashboard)/staff/academics/page.tsx` — CRUD Mata Pelajaran & Tingkatan Kelas.
  - `src/app/(dashboard)/staff/session-times/page.tsx` — CRUD Slot Waktu Sesi.
  - `src/app/(dashboard)/staff/teachers/page.tsx` — Manajemen Akun/Profil Guru, Mapel/Jenjang, & Tarif per Tahun.
  - `src/app/(dashboard)/staff/students/page.tsx` — Manajemen Akun/Profil Siswa & Riwayat Sekolah.
- `src/app/(dashboard)/teacher/layout.tsx` & `page.tsx` — Area khusus `TEACHER`, menampilkan ringkasan dan pintasan modul guru.
- `src/app/(dashboard)/student/layout.tsx` & `page.tsx` — Area khusus `STUDENT`, menampilkan ringkasan (termasuk target 16 sesi/bulan) dan pintasan modul siswa.

*(Catatan: layout dan halaman yang memeriksa sesi memakai `export const instant = false` agar kompatibel dengan `cacheComponents: true` di Next.js 16.)*

---

## 5. Komponen UI (`src/components/`)

- `src/components/ui/` — Komponen dasar `shadcn/ui` (Base UI): `button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`.
- `src/components/auth/login-form.tsx` — Form login interaktif (`useState` + `loginSchema.safeParse` + `loginAction`).
- `src/components/shared/nav-icons.ts` — Mapping key ikon navigasi ke komponen `lucide-react` (aman dipakai di Server maupun Client Component).
- `src/components/shared/dashboard-shell.tsx` — Shell layout mobile-first (topbar + drawer di mobile, sidebar permanen di desktop), highlight menu aktif, role switcher untuk akun multi-role, dan tombol keluar.
- `src/components/shared/role-overview.tsx` — Komponen tampilan ringkasan awal (statistik dengan rincian & link + grid kartu modul) yang dipakai bersama oleh `/staff`, `/teacher`, dan `/student`.
- `src/components/staff/` — Komponen interaktif (`"use client"`, `useState` + Zod) untuk modul master data: `schools-manager.tsx`, `academics-manager.tsx`, `session-times-manager.tsx`, `teachers-manager.tsx`, dan `students-manager.tsx`.

---

## 6. Ringkasan Alur Kerja Utama

1. **Alur Login:**
   User mengisi `LoginForm` (`/login`) → validasi client (`loginSchema`) → memanggil `loginAction` → validasi server (`loginSchema`) → `authenticateUser()` cek `email`/`username`/`identifier` & `bcryptjs` → `createSession()` menyimpan JWT di HTTP-only cookie → redirect otomatis ke `/staff`, `/teacher`, atau `/student` sesuai role pertama.
2. **Alur Proteksi Rute & Lintas Role:**
   Setiap akses ke `/staff`, `/teacher`, atau `/student` melewati `(dashboard)/layout.tsx` (cek sesi) dan `[role]/layout.tsx` + `page.tsx` (`requireRouteRole`). Jika belum login → redirect ke `/login`. Jika sudah login tetapi mencoba mengakses rute di luar `activeRole`/hak aksesnya → redirect kembali ke dashboard sesuai `activeRole`.
3. **Alur Ganti Role & Logout:**
   User multi-role menekan tombol role di `DashboardShell` → memanggil `switchRoleAction` → `switchActiveRole()` memvalidasi kepemilikan role & memperbarui cookie sesi → redirect ke dashboard role tujuan tanpa logout. Tombol **Keluar** memanggil `logoutAction` → menghapus cookie sesi → redirect ke `/login`.

---

## 7. Alur Validasi Zod, Transaksi Prisma, & RBAC pada Modul Master Data

Seluruh modul master data (`/staff/schools`, `/staff/academics`, `/staff/session-times`, `/staff/teachers`, `/staff/students`) mengikuti pola konsisten berikut:

### A. Alur Validasi Zod (Client + Server)
1. **Satu skema untuk dua lapis:** Skema didefinisikan di `src/lib/validations/` (`master.ts`, `teacher.ts`, `student.ts`) lalu dipakai di komponen form client (`*.safeParse()`) untuk umpan balik cepat **dan** dipakai ulang di Server Action (`*.safeParse()`) agar input dari luar UI tidak pernah langsung masuk ke database.
2. **Normalisasi nilai opsional:** Field opsional (seperti `email`, `username`, `website`, `linkRef`, `phone`, `parentName`) dinormalisasi dari string kosong `""` menjadi `null` melalui `z.preprocess(emptyToNull, ...)` sehingga tidak memicu konflik unique constraint atau gagal validasi format saat dikosongkan.
3. **Validasi aturan bisnis lintas field:**
   - `sessionTimeSchema` memastikan `endTime > startTime` dengan `.refine()`.
   - `createStudentSchema` menggunakan `.superRefine()` untuk mewajibkan `initialClassName` dan `initialAcademicYear` hanya jika `initialSchoolId` dipilih.
   - `updateTeacherSchema` & `updateStudentSchema` menjadikan `password` opsional (hanya di-hash ulang jika diisi).

### B. Alur Transaksi Prisma (`prisma.$transaction`)
Operasi yang menyentuh lebih dari satu tabel dijalankan dalam `prisma.$transaction(async (tx) => { ... })` agar bersifat **atomik** (berhasil semua atau batal semua / rollback):
1. **Pembuatan & Pembaruan Guru (`teacher.actions.ts`):**
   - *Create:* Membuat `User` (dengan `passwordHash` bcrypt) → `TeacherProfile` → `StaffProfile` (bila merangkap `STAFF`) → `TeacherSubject` → `TeacherGradeLevel` dalam satu transaksi.
   - *Update:* Memperbarui `User` & `TeacherProfile`, memastikan `StaffProfile` ada bila `isAlsoStaff`, lalu menyinkronkan relasi `TeacherSubject` dan `TeacherGradeLevel` (`deleteMany` + `createMany`).
   - *Tarif (`upsertTeacherRateAction`):* Menggunakan `upsert` berdasarkan kunci unik gabungan `(teacherId, educationLevel, effectiveYear)` agar tarif tahun baru tidak menimpa riwayat tarif tahun sebelumnya.
2. **Pembuatan Siswa & Riwayat Sekolah (`student.actions.ts`):**
   - *Create:* Membuat `User` (`roles: [STUDENT]`, email boleh `null`) → `StudentProfile` (`monthlyTarget` default `16`) → catatan awal `StudentAcademicHistory` (`isCurrent: true`) bila sekolah awal diisi.
   - *Pembaruan Sekolah/Kelas (`addAcademicHistoryAction`):* Dalam satu transaksi, menjalankan `updateMany` untuk mengubah `isCurrent = false` pada riwayat aktif lama milik siswa tersebut, lalu `create` baris `StudentAcademicHistory` baru dengan `isCurrent = true` sehingga histori asal sekolah tetap utuh.
3. **Penanganan Error & Refresh Cache:**
   - Error Prisma ditangani secara terpusat: `P2002` (duplikasi data unik), `P2003` (gagal hapus karena masih direferensikan tabel lain), dan `P2025` (data tidak ditemukan), lalu dikembalikan sebagai `{ success: false, error: "..." }`.
   - Setelah mutasi berhasil, Server Action memanggil `revalidatePath()` pada rute terkait (dan `/staff` untuk memperbarui angka ringkasan) serta client memanggil `router.refresh()`.

### C. Alur Pengecekan RBAC (Defense-in-Depth)
Otorisasi ditegakkan pada **dua lapis terpisah**:
1. **Lapis Rute / Halaman (Server Components):**
   - `src/app/(dashboard)/layout.tsx` memverifikasi sesi via `getCurrentUser()`.
   - `src/app/(dashboard)/staff/layout.tsx` dan setiap `page.tsx` memanggil `requireRouteRole(["ADMIN", "STAFF"])`. Jika belum login → redirect ke `/login`; jika role aktif bukan `ADMIN`/`STAFF` → redirect kembali ke dashboard sesuai `activeRole`.
2. **Lapis Mutasi Data (Server Actions):**
   - Setiap fungsi di `master.actions.ts`, `teacher.actions.ts`, dan `student.actions.ts` wajib memanggil `await requireRole(["ADMIN", "STAFF"])` di baris paling awal sebelum parsing/query Prisma.
   - Jika sesi tidak valid (`UnauthorizedError`) atau role tidak diizinkan (`ForbiddenError`), aksi langsung dihentikan dan mengembalikan pesan error aman tanpa menyentuh database.
