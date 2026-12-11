# Rekap Struktur & Alur Project — Bimbel Pribadi Unggul

Dokumen ini merangkum daftar file utama yang telah dibuat beserta alur kerjanya agar mudah dipahami dan dilanjutkan ke fitur berikutnya.

---

## 1. Konfigurasi & Database (Prisma + PostgreSQL)

- `next.config.ts` — Konfigurasi Next.js 16 (Turbopack, `cacheComponents`, `partialPrefetching`, `workerThreads` untuk kompatibilitas Windows, dan `serverActions.bodySizeLimit: "25mb"` untuk multi-upload foto).
- `.env` / `.env.example` — Konfigurasi `DATABASE_URL` (PostgreSQL), `AUTH_SECRET` (JWT), serta kredensial Cloudinary (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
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
- `src/lib/validations/storage.ts` — Skema Zod & aturan ukuran/MIME type per folder (`materials`, `documentations`, `activities`, `avatars`).
- `src/lib/validations/student-profile.ts` — Skema Zod mandiri siswa untuk pembaruan profil (`studentSelfProfileSchema`) dan riwayat sekolah (`studentAcademicHistorySchema`).
- `src/lib/validations/schedule.ts` — Skema Zod untuk penyusunan jadwal dinamis (`scheduleSchema`).
- `src/lib/validations/documentation.ts` — Skema Zod metadata kegiatan (`documentationSchema`) dan validasi multi-file (`validateDocumentationFiles`).
- `src/lib/validations/attendance.ts` — Skema Zod untuk absensi siswa (`saveAttendanceSchema`) dan laporan materi/status sesi (`updateSessionReportSchema`).
- `src/lib/validations/profile.ts` — Skema Zod pembaruan profil mandiri `ADMIN`, `STAFF`, dan `TEACHER` (`staffTeacherSelfProfileSchema`).
- `src/lib/validations/admin-user.ts` — Skema Zod manajemen akun staff/user oleh `ADMIN` (`createStaffUserSchema`, `updateUserRolesSchema`, `toggleStaffAssistPermissionSchema`).
- `src/lib/self-profile.ts` — Helper server (`getSelfProfileData`) untuk memuat data profil mandiri `ADMIN`/`STAFF`/`TEACHER`.
- `src/lib/user-lifecycle.ts` — Helper terpusat siklus hidup akun (`countOtherActiveAdmins`, `safeToggleUserActiveStatus`, `safeDeleteUserAccount`) untuk proteksi relasi historis, blokir penonaktifan guru dengan jadwal `isCompleted = false`, dan proteksi akun `ADMIN` aktif terakhir.
- `src/lib/identifier.ts` — Generator `User.identifier` otomatis (`generateNextIdentifier`, `resolveIdentifierRule`, `extractMaxSequence`, `formatIdentifier`) serta wrapper transaksi tahan race condition (`createWithGeneratedIdentifier`, `isIdentifierUniqueConstraintError`).
- `src/lib/payroll.ts` — Utilitas perhitungan upah guru murni (`calculateTeacherPayroll`, `formatRupiah`) berdasarkan pencocokan eksak jenjang (`SD`/`SMP`/`SMA`) dan tahun pelaksanaan (`effectiveYear`).
- `src/lib/storage.ts` — Abstraksi upload & hapus file (`uploadFile`, `deleteFile`) terhubung ke Cloudinary di bawah root folder `STORAGE_ROOT_FOLDER = "pribadi-unggul"`.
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
- `src/actions/schedule.actions.ts` — CRUD jadwal dinamis (`createScheduleAction`, `updateScheduleAction`, `deleteScheduleAction`) dengan cek bentrok guru dan sinkronisasi selektif `ScheduleStudent`.
- `src/actions/documentation.actions.ts` — Upload multi-foto kegiatan (`createDocumentationAction`, `addDocumentationImagesAction`) serta hapus per foto / per kegiatan (`deleteDocumentationImageAction`, `deleteDocumentationAction`) via `src/lib/storage.ts`.
- `src/actions/attendance.actions.ts` — Pencatatan absensi per siswa (`saveAttendanceAction`) dan pembaruan ringkasan materi, upload/hapus file materi, serta status sesi terlaksana (`updateSessionReportAction`) untuk `TEACHER` pemilik jadwal, `ADMIN`, serta `STAFF` yang memiliki izin `canAssistSessionInput`.
- `src/actions/student-profile.actions.ts` — Pembaruan profil mandiri siswa (`updateStudentSelfProfileAction`, mengunci `identifier` & `monthlyTarget`) serta pengelolaan riwayat sekolah (`createStudentSelfAcademicHistoryAction`, `updateStudentSelfAcademicHistoryAction`, `setCurrentAcademicHistoryAction`).
- `src/actions/profile.actions.ts` — Pembaruan profil mandiri & foto profil untuk `ADMIN`, `STAFF`, dan `TEACHER` (`updateStaffTeacherProfileAction`).
- `src/actions/admin-user.actions.ts` — Manajemen akun khusus `ADMIN` (`createStaffUserAction`, `updateUserRolesAction`, `toggleStaffUserStatusAction`, `deleteStaffUserAction`, dan `toggleStaffAssistPermissionAction`).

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
  - `src/app/(dashboard)/staff/schedules/page.tsx` — Penyusunan Jadwal Dinamis / Privat, Pantauan Kuota Bulanan Siswa, serta panel bantuan **Absensi & Materi** (khusus `ADMIN` dan `STAFF` dengan `canAssistSessionInput = true`).
  - `src/app/(dashboard)/staff/documentations/page.tsx` — Galeri & Upload Multi-Foto Dokumentasi Kegiatan.
  - `src/app/(dashboard)/staff/payroll/page.tsx` — Rekap Upah Seluruh Guru & Detail per Guru untuk Admin/Staff.
  - `src/app/(dashboard)/staff/users/page.tsx` — Manajemen Akun Staff/User khusus `ADMIN` (tambah akun multi-role, ubah roles, izin bantu input jadwal, nonaktifkan, atau hapus bersih).
  - `src/app/(dashboard)/staff/profile/page.tsx` — Pembaruan Profil Mandiri `ADMIN`/`STAFF` & Foto Profil.
- `src/app/(dashboard)/teacher/layout.tsx` & `page.tsx` — Area khusus `TEACHER`, menampilkan ringkasan dan pintasan modul guru.
  - `src/app/(dashboard)/teacher/schedules/page.tsx` — Daftar Jadwal Mengajar Guru, Pencatatan Absensi, Ringkasan/Upload Materi, & Status Sesi.
  - `src/app/(dashboard)/teacher/payroll/page.tsx` — Rekap & Riwayat Upah Guru yang Sedang Login.
  - `src/app/(dashboard)/teacher/profile/page.tsx` — Pembaruan Profil Mandiri `TEACHER` & Foto Profil.
- `src/app/(dashboard)/student/layout.tsx` & `page.tsx` — Area khusus `STUDENT`, menampilkan ringkasan progres sesi bulanan, kehadiran, dan materi tersedia.
  - `src/app/(dashboard)/student/schedules/page.tsx` — Jadwal Belajar, Progres Kuota Bulanan, Riwayat Kehadiran, & Akses Materi.
  - `src/app/(dashboard)/student/academic-history/page.tsx` — Riwayat Sekolah & Kelas Siswa (`StudentAcademicHistory`).
  - `src/app/(dashboard)/student/profile/page.tsx` — Pembaruan Profil Mandiri Siswa & Foto Profil.

*(Catatan: layout dan halaman yang memeriksa sesi memakai `export const instant = false` agar kompatibel dengan `cacheComponents: true` di Next.js 16.)*

---

## 5. Komponen UI (`src/components/`)

- `src/components/ui/` — Komponen dasar `shadcn/ui` (Base UI): `button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`.
- `src/components/auth/login-form.tsx` — Form login interaktif (`useState` + `loginSchema.safeParse` + `loginAction`).
- `src/components/shared/nav-icons.ts` — Mapping key ikon navigasi ke komponen `lucide-react` (aman dipakai di Server maupun Client Component).
- `src/components/shared/dashboard-shell.tsx` — Shell layout mobile-first (topbar + drawer di mobile, sidebar permanen di desktop), highlight menu aktif, role switcher untuk akun multi-role, dan tombol keluar.
- `src/components/shared/role-overview.tsx` — Komponen tampilan ringkasan awal (statistik dengan rincian & link + grid kartu modul) yang dipakai bersama oleh `/staff`, `/teacher`, dan `/student`.
- `src/components/shared/payroll-filter-bar.tsx` & `teacher-payroll-view.tsx` — Komponen filter (tahun/bulan/guru) dan tampilan rincian rekap upah yang dipakai bersama oleh `/teacher/payroll` dan `/staff/payroll`.
- `src/components/shared/staff-teacher-profile-form.tsx` — Form profil mandiri & unggah avatar yang dipakai bersama oleh `/staff/profile` dan `/teacher/profile`.
- `src/components/shared/schedule-session-editor.tsx` — Editor reusable absensi siswa, ringkasan materi, lampiran materi, dan status `isCompleted` yang dipakai bersama oleh guru (`/teacher/schedules`) dan `ADMIN`/`STAFF` berizin (`/staff/schedules`).
- `src/components/staff/` — Komponen interaktif (`"use client"`, `useState` + Zod) untuk modul staff: `schools-manager.tsx`, `academics-manager.tsx`, `session-times-manager.tsx`, `teachers-manager.tsx`, `students-manager.tsx`, `schedules-manager.tsx`, `documentations-manager.tsx`, dan `admin-users-manager.tsx`.
- `src/components/teacher/teacher-schedules-manager.tsx` — Komponen interaktif jadwal guru untuk mencatat absensi per siswa, ringkasan materi, lampiran materi, dan status `isCompleted`.
- `src/components/student/` — Komponen interaktif (`"use client"`, `useState` + Zod) untuk modul siswa: `student-profile-form.tsx`, `student-academic-history-manager.tsx`, dan `student-schedules-view.tsx`.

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

---

## 8. Cara Kerja `src/lib/storage.ts` & Query Relasi `Schedule` + `ScheduleStudent`

### A. Cara Kerja Abstraksi Storage (`src/lib/storage.ts`)
1. **Enkapsulasi SDK Cloudinary:** Seluruh komponen dan Server Action dilarang memanggil SDK `cloudinary` secara langsung; semuanya wajib melalui `uploadFile(file, folder)` dan `deleteFile(fileKey, resourceType?)` agar mudah dipindahkan ke penyimpanan disk lokal di masa depan.
2. **Root Folder Berbasis Variabel:** Konstanta `STORAGE_ROOT_FOLDER = "pribadi-unggul"` menentukan root folder semua unggahan. Setiap file otomatis ditempatkan di `${STORAGE_ROOT_FOLDER}/${folder}` (misal `pribadi-unggul/activities`, `pribadi-unggul/materials`, atau `pribadi-unggul/documentations`).
3. **Validasi Sebelum Upload:** `uploadFile` selalu memanggil `validateStorageFile(file, folder)` dari `src/lib/validations/storage.ts` (Zod) untuk memeriksa MIME type dan batas ukuran (`10 MB` untuk `materials`, `5 MB` per foto untuk `activities`/`documentations`) sebelum membaca `Buffer` dan mengirim base64 data URI ke Cloudinary (`resource_type: "auto"`).
4. **Hasil Upload & Pembersihan Aman:**
   - `uploadFile` mengembalikan `{ url, fileKey, fileName, mimeType, size, resourceType }`. `fileKey` (`public_id`) disimpan di database (seperti `ActivityDocumentationImage.publicId`) agar penghapusan file tidak bergantung pada parsing URL.
   - `deleteFile(fileKey, resourceType?)` menghapus file di Cloudinary; jika `resourceType` tidak diberikan, otomatis mencoba `"image"` lalu fallback ke `"raw"` (agar penghapusan PDF/dokumen tetap berhasil).
   - Pada aksi multi-upload (`documentation.actions.ts`), seluruh file diunggah paralel via `Promise.all`, lalu disimpan dalam `prisma.$transaction`. Jika simpan DB gagal, file yang terlanjur terunggah dibersihkan via `Promise.allSettled` + `deleteFile`.

### B. Cara Kerja Query Relasi `Schedule` + `ScheduleStudent`
1. **Model Relasi Many-to-Many Eksplisit:**
   - `Schedule` merepresentasikan 1 pertemuan dinamis (1 `sessionDate`, 1 `SessionTime`, 1 `GradeLevel`, 1 `Subject`, 1 `TeacherProfile`).
   - `ScheduleStudent` adalah tabel penghubung antara `Schedule` dan `StudentProfile` dengan kunci unik `@@unique([scheduleId, studentId])` sekaligus menyimpan `status` absensi (`HADIR`/`IZIN`/`SAKIT`/`ALPA`) dan `notes` per siswa.
2. **Query Baca Bulanan & Indikator Kuota (`src/app/(dashboard)/staff/schedules/page.tsx`):**
   - Berdasarkan parameter `?month=YYYY-MM` (default bulan berjalan), halaman menghitung rentang UTC `[monthStart, monthEnd)`.
   - Daftar jadwal diambil via `prisma.schedule.findMany` dengan filter `sessionDate: { gte: monthStart, lt: monthEnd }`, mengikutsertakan relasi `sessionTime`, `gradeLevel`, `subject`, `teacher.user`, serta `students.student.user`.
   - Progres sesi bulanan setiap siswa dihitung efisien dengan satu query agregasi `prisma.scheduleStudent.groupBy({ by: ["studentId"], where: { schedule: { sessionDate: { gte: monthStart, lt: monthEnd } } }, _count: { _all: true } })`, lalu dipetakan (`Map<studentId, count>`) ke daftar siswa aktif untuk menampilkan indikator seperti `12 / 16 sesi`.
3. **Query Tulis, Cek Bentrok, & Sinkronisasi Selektif (`src/actions/schedule.actions.ts`):**
   - **Cek Bentrok Guru:** Sebelum membuat/memperbarui jadwal, `hasTeacherConflict()` memeriksa apakah sudah ada `Schedule` dengan `teacherId` dan `sessionTimeId` yang sama pada hari tersebut (mengecualikan `scheduleId` sendiri saat edit).
   - **Create:** Membuat `Schedule` beserta nested `students: { create: studentIds.map(...) }` secara atomik dalam `prisma.$transaction`.
   - **Update (Sinkronisasi Selektif):** Membaca `studentId` lama pada `ScheduleStudent`, lalu hanya menghapus siswa yang dilepas (`toRemove`) dan hanya menambahkan siswa baru (`toAdd`) dalam satu transaksi—sehingga data absensi (`status` & `notes`) siswa yang tetap ikut di jadwal tersebut tidak hilang.
   - **Delete:** Menghapus `Schedule` secara langsung; baris `ScheduleStudent` terkait ikut terhapus otomatis melalui `onDelete: Cascade`.

---

## 9. Alur Query Relasi `Schedule` + `TeacherRate` & Validasi Zod/RBAC pada Modul Guru

### A. Alur Query Relasi `Schedule` + `TeacherRate` (Rekap Upah)
1. **Pengambilan Data di Server Component:**
   - Pada `/teacher/payroll/page.tsx`, query mengambil satu `TeacherProfile` berdasarkan `userId: user.id` beserta seluruh `rates` (`educationLevel`, `effectiveYear`, `ratePerSession`) dan seluruh `schedules` dengan filter **`where: { isCompleted: true }`** (hanya sesi yang sudah terlaksana) serta relasi `gradeLevel.level` (`SD`/`SMP`/`SMA`), `subject.name`, dan `sessionTime.label`.
   - Pada `/staff/payroll/page.tsx`, query yang sama dijalankan untuk seluruh `TeacherProfile` (`findMany`) agar Staff/Admin dapat melihat ringkasan agregat semua guru maupun membuka detail satu guru tertentu (`?teacherId=...`).
2. **Pencocokan Tarif Eksak di `src/lib/payroll.ts` (`calculateTeacherPayroll`):**
   - Seluruh `TeacherRate` dipetakan ke `Map<string, number>` dengan kunci gabungan **`"${educationLevel}-${effectiveYear}"`**.
   - Untuk setiap jadwal terlaksana pada tahun terpilih (`year = sessionDate.getUTCFullYear()`), nominal dicari secara eksak pada `rateMap.get("${gradeLevel.level}-${year}")`.
   - **Isolasi Histori Tarif:** Karena pencocokan dikunci pada `effectiveYear === year`, penambahan atau perubahan tarif pada tahun berjalan (misalnya `2026`) tidak pernah mengubah hasil perhitungan riwayat tahun sebelumnya (misalnya `2025`).
   - **Penanganan Tarif Kosong:** Jika pada tahun & jenjang tertentu belum ada entri `TeacherRate`, fungsi tidak mengambil tarif tahun lain—melainkan menandai sesi tersebut ke `unratedSessionsCount` (nominal Rp0) dan menampilkan peringatan jelas di UI agar Staff melengkapi tarifnya.
   - Hasil perhitungan dikelompokkan sekaligus menjadi **ringkasan per jenjang (`SD`/`SMP`/`SMA`)**, **rekap bulanan (Januari–Desember)**, dan **daftar detail sesi terlaksana**.

### B. Alur Validasi Zod & RBAC pada Modul Guru
1. **Proteksi Rute & Multi-Role:**
   - `src/app/(dashboard)/teacher/layout.tsx` dan seluruh `page.tsx` di bawah `/teacher/` memanggil `requireRouteRole(["TEACHER"])`, sehingga hanya user ber-role `TEACHER` (termasuk akun multi-role `["TEACHER", "STAFF"]` saat berpindah ke role aktif `TEACHER`) yang dapat mengaksesnya.
   - Data yang ditampilkan di `/teacher/schedules` dan `/teacher/payroll` selalu disaring berdasarkan `TeacherProfile` milik `user.id` yang sedang login.
2. **Validasi Zod (Client + Server):**
   - `saveAttendanceSchema` (`src/lib/validations/attendance.ts`) memvalidasi `scheduleId`, daftar `items` minimal 1 siswa, enum `AttendanceStatus` (`HADIR`/`IZIN`/`SAKIT`/`ALPA`), dan menormalisasi `notes` kosong menjadi `null`.
   - `updateSessionReportSchema` memvalidasi `scheduleId`, `topicSummary` (opsional), `isCompleted` (boolean), dan `removeMaterial` (boolean), sementara file lampiran divalidasi dengan `validateStorageFile(file, "materials")` (maks. 10 MB; PDF, dokumen Office, atau gambar).
3. **Proteksi Anti-IDOR & Pembersihan Storage (`src/actions/attendance.actions.ts`):**
   - Baik `saveAttendanceAction` maupun `updateSessionReportAction` wajib memanggil `await requireRole(["TEACHER"])`, mencari `TeacherProfile` milik `user.id`, lalu memverifikasi **`schedule.teacherId === teacherProfile.id`** sebelum menulis ke database—sehingga guru A tidak mungkin memodifikasi absensi, materi, atau status sesi milik guru B.
   - Pada `saveAttendanceAction`, pembaruan `ScheduleStudent` dijalankan dalam `prisma.$transaction` dengan filter ganda `where: { id: item.scheduleStudentId, scheduleId }` agar ID kehadiran dari jadwal lain tidak bisa disisipkan.
   - Pada `updateSessionReportAction`, file materi baru diunggah via `uploadFile(file, "materials")`; jika mengganti/menghapus lampiran, file lama (`materialPublicId`) dibersihkan lewat `deleteFile()`, dan jika simpan DB gagal setelah upload, file baru otomatis dibersihkan agar tidak menumpuk di Cloudinary.

---

## 10. Alur Transaksi `isCurrent` pada `StudentAcademicHistory` & Filter Relasi `ScheduleStudent` → `Schedule`

### A. Alur Transaksi `isCurrent` pada `StudentAcademicHistory`
Untuk menjaga agar histori asal sekolah siswa tidak pernah tertimpa (berguna bagi analisis sekolah potensial) sekaligus memastikan hanya ada **satu** sekolah/kelas aktif per siswa, seluruh mutasi di `src/actions/student-profile.actions.ts` (maupun `addAcademicHistoryAction` di `src/actions/student.actions.ts`) dijalankan secara atomik dalam `prisma.$transaction`:
1. **Verifikasi RBAC & Anti-IDOR:**
   - Setiap action siswa memanggil `const user = await requireRole(["STUDENT"])` dan mengambil `StudentProfile` berdasarkan `userId: user.id`.
   - Pada operasi update (`updateStudentSelfAcademicHistoryAction` & `setCurrentAcademicHistoryAction`), sistem terlebih dahulu memverifikasi `existing.studentId === studentProfile.id` agar siswa tidak dapat mengubah riwayat milik siswa lain.
2. **Penonaktifan Riwayat Lama + Penetapan Riwayat Aktif (Atomik):**
   - **Saat menambah riwayat baru (`createStudentSelfAcademicHistoryAction`):** Jika `data.isCurrent === true`, transaksi terlebih dahulu menjalankan `tx.studentAcademicHistory.updateMany({ where: { studentId, isCurrent: true }, data: { isCurrent: false } })`, lalu `tx.studentAcademicHistory.create(...)` dengan `isCurrent: true`.
   - **Saat mengedit atau menandai aktif (`updateStudentSelfAcademicHistoryAction` / `setCurrentAcademicHistoryAction`):** Jika target ditetapkan `isCurrent = true`, transaksi menonaktifkan riwayat aktif lain milik siswa yang sama (`where: { studentId, isCurrent: true, id: { not: historyId } }`), lalu memperbarui entri target menjadi `isCurrent: true`.
   - Karena dibungkus `prisma.$transaction`, jika langkah kedua gagal maka perubahan `isCurrent = false` pada riwayat lama otomatis di-rollback sehingga tidak pernah terjadi kondisi data inkonsisten atau 2 entri aktif bersamaan.

### B. Alur Filter Relasi `ScheduleStudent` → `Schedule` (Dashboard & Jadwal Siswa)
1. **Query Rentang Bulan pada Relasi Bersarang (`src/app/(dashboard)/student/schedules/page.tsx`):**
   - Parameter `?month=YYYY-MM` (default bulan berjalan) dikonversi menjadi rentang UTC `[monthStart, monthEnd)`.
   - Query `prisma.scheduleStudent.findMany` menyaring langsung pada **dua kondisi sekaligus**:
     - `studentId: studentProfile.id` (memastikan siswa hanya melihat jadwal miliknya sendiri).
     - `schedule: { sessionDate: { gte: monthStart, lt: monthEnd } }` (filter relasi ke tabel induk `Schedule` untuk bulan terpilih).
   - Data diurutkan lintas relasi dengan `orderBy: [{ schedule: { sessionDate: "desc" } }, { schedule: { sessionTime: { startTime: "asc" } } }]` dan menarik `sessionTime`, `subject`, `gradeLevel`, `teacher.user.fullName`, `topicSummary`, `materialUrl`, `materialName`, serta `isCompleted` dalam satu query efisien.
2. **Perhitungan Progres Kuota & Statistik Overview (`src/app/(dashboard)/student/page.tsx` & `student-schedules-view.tsx`):**
   - Total pertemuan pada bulan terpilih (`entries.length`) dibandingkan dengan `studentProfile.monthlyTarget` (bawaan `16` sesi/bulan, bersifat fleksibel kurang atau lebih) untuk menampilkan progress bar dan status kuota.
   - Di overview `/student`, tiga query `prisma.scheduleStudent.count` dijalankan paralel (`Promise.all`) menggunakan filter relasi `schedule.sessionDate` bulan berjalan—masing-masing untuk total sesi bulan ini, jumlah berstatus `HADIR`, dan jumlah sesi yang sudah memiliki `schedule.materialUrl: { not: null }`.
   - Di client (`student-schedules-view.tsx`), siswa dapat menyaring lebih lanjut daftar pertemuan secara lokal (`useState`) berdasarkan kata kunci mapel/guru/materi, status `HADIR`/`IZIN`/`SAKIT`/`ALPA`, serta opsi hanya sesi yang memiliki file materi.

---

## 11. Pengecekan Izin di Server (`requireRole` / Izin Bantuan Jadwal) & Penanganan Relasi Saat Menghapus STAFF

### A. Pengecekan Izin di Server (`requireRole` & Izin Bantuan Jadwal)
1. **Lapis Dasar RBAC (`requireRole` & `requireRouteRole`):**
   - `requireRouteRole(allowedRoles)` di `src/lib/route-guard.ts` dipakai pada Server Component (`layout.tsx` / `page.tsx`) untuk memastikan sesi valid dan role user termasuk dalam daftar yang diizinkan (misalnya `/staff/users/page.tsx` khusus `["ADMIN"]`, sedangkan `/staff/schedules/page.tsx` untuk `["ADMIN", "STAFF"]`).
   - `requireRole(allowedRoles)` di `src/lib/auth.ts` wajib dipanggil di baris paling awal setiap Server Action. Fungsi ini membaca sesi terbaru langsung dari database (`getCurrentUser()`), memastikan akun masih `isActive: true`, lalu melempar `UnauthorizedError` (belum login) atau `ForbiddenError` (role tidak sesuai) sebelum menyentuh query mutasi.
2. **Izin Khusus Bantuan Input Jadwal (`StaffProfile.canAssistSessionInput`):**
   - Tidak semua `STAFF` otomatis boleh mengubah absensi/materi jadwal guru. Izin ini dikendalikan secara eksplisit melalui kolom boolean `canAssistSessionInput` (default `false`) pada tabel `StaffProfile`.
   - Hanya `ADMIN` yang dapat mengaktifkan atau mencabut izin tersebut melalui `toggleStaffAssistPermissionAction` di `src/actions/admin-user.actions.ts` (terproteksi `requireRole(["ADMIN"])` + `prisma.staffProfile.upsert`).
3. **Verifikasi Eksplisit di Server (`canManageScheduleSession`):**
   - Di `src/actions/attendance.actions.ts`, baik `saveAttendanceAction` maupun `updateSessionReportAction` memanggil `await requireRole(["ADMIN", "STAFF", "TEACHER"])`, lalu mengecek izin granular via `canManageScheduleSession(user, schedule.teacherId)`:
     - **`ADMIN`:** langsung diizinkan mengelola seluruh jadwal.
     - **`STAFF`:** diperiksa ke database (`prisma.staffProfile.findUnique`) — hanya diizinkan jika `staffProfile.canAssistSessionInput === true`; jika `false`, server menolak permintaan meskipun request dikirim langsung ke endpoint action.
     - **`TEACHER`:** hanya diizinkan jika `teacherProfile.id === schedule.teacherId` (anti-IDOR antar guru).
   - Di halaman `/staff/schedules/page.tsx`, status `canAssistSessionInput` juga dihitung di server dan dikirim sebagai prop ke `SchedulesManager` untuk menampilkan/menyembunyikan tombol **Absensi & Materi** (`ScheduleSessionEditor`) secara sinkron dengan aturan server.

### B. Penanganan Relasi & Proteksi Saat Menghapus / Mengubah Akun STAFF (`src/actions/admin-user.actions.ts`)
Seluruh operasi manajemen akun staff (`createStaffUserAction`, `updateUserRolesAction`, `toggleStaffUserStatusAction`, `deleteStaffUserAction`) dikunci dengan `requireRole(["ADMIN"])` dan dilengkapi beberapa lapis pengaman:
1. **Proteksi Aksi ke Diri Sendiri & Admin Aktif Terakhir:**
   - `ADMIN` dilarang menonaktifkan (`toggleStaffUserStatusAction`) atau menghapus (`deleteStaffUserAction`) akunnya sendiri (`userId === admin.id`).
   - Sebelum mencabut role `ADMIN` (`updateUserRolesAction`), menonaktifkan akun `ADMIN`, atau menghapus akun `ADMIN`, server selalu menjalankan `countOtherActiveAdmins(excludeUserId)` (`roles: { has: "ADMIN" }`, `isActive: true`, `id: { not: excludeUserId }`). Jika hasilnya `0`, aksi ditolak agar sistem tidak pernah kehilangan akses admin terakhir.
2. **Pemeriksaan Keterkaitan Relasi Sebelum Hapus Permanen (`deleteStaffUserAction`):**
   - Beberapa relasi historis di `prisma/schema.prisma` menggunakan `onDelete: Restrict` (seperti `ActivityDocumentation.uploadedById` dan `Schedule.teacherId`) agar jejak operasional tidak rusak atau terhapus berantai.
   - Sebelum memanggil `prisma.user.delete`, server menghitung seluruh referensi historis target dalam satu query `_count`:
     - `uploadedDocumentations` (`ActivityDocumentation` yang pernah diunggah user),
     - `teacherProfile.schedules` (jadwal mengajar jika user pernah merangkap `TEACHER`),
     - `studentProfile.scheduleItems` & `studentProfile.academicHistories` (jika user pernah terikat data siswa).
3. **Dua Jalur Penanganan (Aman vs Hapus Bersih):**
   - **Sudah punya riwayat data (`totalHistoricalRefs > 0`):** Hapus permanen **ditolak** dengan pesan informatif yang mengarahkan `ADMIN` memakai opsi aman **Nonaktifkan Akun** (`toggleStaffUserStatusAction` → `isActive = false`). Akun tidak bisa login lagi, namun seluruh arsip dokumentasi, jadwal, dan histori tetap utuh.
   - **Belum terikat data historis (`totalHistoricalRefs === 0`):** Akun dihapus bersih via `prisma.user.delete({ where: { id: userId } })` (profil relasi seperti `StaffProfile`/`TeacherProfile` ikut terhapus melalui `onDelete: Cascade`), dilanjutkan pembersihan foto profil di Cloudinary lewat `deleteFile(target.imagePublicId, "image")` bila ada.

---

## 12. Titik Pengecekan Role `ADMIN` & Validasi Zod pada Server Actions

Berikut ringkasan titik pengecekan hak akses `ADMIN` (termasuk izin granular `StaffProfile`) dan skema validasi Zod pada setiap Server Action yang diperbarui untuk penguncian `User.identifier`, pembaruan profil `ADMIN`, serta kontrol peran guru merangkap `STAFF`:

| File Server Action | Fungsi Action | Skema Validasi Zod | Titik Pengecekan Role `ADMIN` / Izin Khusus |
| --- | --- | --- | --- |
| `src/actions/profile.actions.ts` | `updateSelfProfileAction` | `selfProfileSchema` (`src/lib/validations/profile.ts`) + `validateStorageFile(file, "avatars")` | `requireRole(["ADMIN", "STAFF", "TEACHER"])` mengizinkan `ADMIN` saat berada di alur `ADMIN` maupun `STAFF` (dengan `staffProfile.upsert` agar aman walau belum punya `StaffProfile`). Perubahan `identifier` diperiksa lewat `existingUser.roles.includes("ADMIN")` — ditolak jika non-`ADMIN` mengirim `identifier` berbeda, dan `ADMIN` dilarang mengosongkannya. |
| `src/actions/student-profile.actions.ts` | `updateStudentSelfProfileAction` | `studentSelfProfileSchema` (`src/lib/validations/student-profile.ts`) + `validateStorageFile(file, "avatars")` | `requireRole(["STUDENT"])` + guard eksplisit: jika `formData.get("identifier")` dikirim berbeda dari `existing.user.identifier` dan `!user.roles.includes("ADMIN")`, permintaan langsung ditolak dan kolom `identifier` tidak pernah disertakan pada `tx.user.update`. |
| `src/actions/teacher.actions.ts` | `createTeacherAction` | `createTeacherSchema` (`src/lib/validations/teacher.ts`) | `const actor = await requireRole(["ADMIN", "STAFF"])`. Jika `data.isAlsoStaff === true`, server memanggil `canActorManageTeacherStaffRole(actor)` yang hanya mengizinkan `actor.roles.includes("ADMIN")` atau `STAFF` dengan `staffProfile.canManageTeacherStaffRole === true`; jika tidak berizin, ditolak. |
| `src/actions/teacher.actions.ts` | `updateTeacherAction` | `updateTeacherSchema` (`src/lib/validations/teacher.ts`) | Dua titik pengecekan setelah `requireRole(["ADMIN", "STAFF"])`: (1) **Penguncian `identifier`:** `data.identifier !== existing.user.identifier && !actor.roles.includes("ADMIN")` ditolak, dan `identifier` hanya ditulis saat `isAdmin === true`; (2) **Peran rangkap `STAFF`:** jika `data.isAlsoStaff !== wasStaff`, dicek lewat `canActorManageTeacherStaffRole(actor)` dan ditolak jika tidak berizin. |
| `src/actions/student.actions.ts` | `updateStudentAction` | `updateStudentSchema` (`src/lib/validations/student.ts`) | Setelah `const actor = await requireRole(["ADMIN", "STAFF"])`, server membandingkan `data.identifier` dengan `existing.user.identifier`. Jika berbeda dan `!actor.roles.includes("ADMIN")`, permintaan ditolak; kolom `identifier` hanya disertakan pada `tx.user.update` saat `isAdmin === true`. |
| `src/actions/admin-user.actions.ts` | `createStaffUserAction`, `updateUserIdentifierAction`, `toggleStaffTeacherRolePermissionAction` | `createStaffUserSchema` (termasuk `canManageTeacherStaffRole`) & `updateUserIdentifierSchema` (`src/lib/validations/admin-user.ts`) | Ketiga action dikunci penuh dengan `await requireRole(["ADMIN"])` di baris awal. `updateUserIdentifierAction` memvalidasi `userId` & `identifier` via Zod dan menangani konflik unik (`P2002`), sedangkan `toggleStaffTeacherRolePermissionAction` memverifikasi target ber-role `STAFF`/`ADMIN` lalu melakukan `staffProfile.upsert`. |

*(Catatan sinkronisasi UI: halaman server `/staff/profile`, `/teacher/profile`, `/staff/teachers`, dan `/staff/students` menghitung `canEditIdentifier={user.roles.includes("ADMIN")}` dan `/staff/teachers` menghitung `canManageTeacherStaffRole` dari database untuk mengunci/menyembunyikan kontrol di client agar selaras dengan proteksi server di atas.)*

---

## 13. Generator Identifier Otomatis & Proteksi Race Condition (Issue #63 & #65)

### A. Ringkasan Pekerjaan
1. **Helper Generator Identifier (`src/lib/identifier.ts` — Issue #63):**
   - Menetapkan format baku `User.identifier` per role:
     - `ADMIN` → `A-` dengan 3 digit zero-padding (`A-001`, ..., `A-999`, `A-1000`).
     - `TEACHER` → `G-` dengan 4 digit zero-padding (`G-0001`, ..., `G-9999`, `G-10000`).
     - `STAFF` → `St-` dengan 4 digit zero-padding (`St-0001`, ..., `St-9999`, `St-10000`).
     - `STUDENT` → `S-` dengan 4 digit zero-padding (`S-0001`, ..., `S-9999`, `S-10000`).
   - Menentukan aturan prioritas multi-role melalui `resolveIdentifierRule(roles)`: **`ADMIN` > `TEACHER` > `STAFF` > `STUDENT`** (contoh: akun `["TEACHER", "STAFF"]` otomatis memakai prefix `G-`).
   - Mengambil nomor urut terbesar melalui `generateNextIdentifier(roles, db?)` dengan query `startsWith: rule.prefix` (tanda `-` menjaga `St-` dan `S-` tidak saling bentrok) dan ekstraksi angka ketat `/^\d+$/` via `extractMaxSequence(...)` — **bukan `count()`** (aman terhadap celah nomor akibat hapus akun) dan **bukan string sort** (aman saat nomor melewati `999`/`9999` tanpa terpotong).
2. **Integrasi Server Actions, Proteksi Race Condition, & Penyesuaian Form (Issue #65):**
   - Menambahkan `isIdentifierUniqueConstraintError(error)` dan `createWithGeneratedIdentifier(roles, operation, maxAttempts = 5)` di `src/lib/identifier.ts`.
   - Menghapus kewajiban input `identifier` pada skema Create (`createStaffUserSchema`, `createTeacherSchema`, `createStudentSchema`) sambil mempertahankannya pada skema Update (`updateUserIdentifierSchema`, `updateTeacherSchema`, `updateStudentSchema`) untuk koreksi manual khusus `ADMIN`.
   - Mengintegrasikan `createWithGeneratedIdentifier` pada `createStaffUserAction`, `createTeacherAction`, dan `createStudentAction`, serta mengembalikan `generatedIdentifier` ke UI.
   - Memperbarui form tambah akun di `admin-users-manager.tsx`, `teachers-manager.tsx`, dan `students-manager.tsx` agar menampilkan kotak info *Identifier Otomatis* (tanpa input manual saat mode Tambah) dan menampilkan identifier yang dihasilkan pada notifikasi sukses.

### B. Alur Kerja End-to-End Pembuatan & Pembaruan Akun
1. **Input & Validasi Client:** `ADMIN`/`STAFF` mengisi form tambah user/guru/siswa tanpa kolom `identifier` → validasi client via skema Zod Create (`*.safeParse()`).
2. **Validasi Server & Hashing Sekali:** Server Action memverifikasi RBAC (`requireRole`), memvalidasi ulang payload via Zod, lalu menghitung `passwordHash` (`bcryptjs`) **satu kali sebelum transaksi** agar retry tidak mengulang hashing.
3. **Transaksi + Generate + Retry Race Condition (`createWithGeneratedIdentifier`):**
   - Membuka `prisma.$transaction(async (tx) => { ... })`.
   - Memanggil `generateNextIdentifier(roles, tx)` untuk membaca nomor terbesar pada prefix terkait lalu menghitung `maxSequence + 1` dengan `padStart`.
   - Menyimpan `User` beserta profil relasi (`StaffProfile`, `TeacherProfile`, `StudentProfile`, mapel/jenjang, atau riwayat sekolah awal) secara atomik.
   - **Jika dua admin menyimpan di detik yang sama:** PostgreSQL melempar `P2002` pada kolom `identifier`. `isIdentifierUniqueConstraintError(error)` mendeteksinya (mendukung `meta.target` maupun `driverAdapterError` pada `@prisma/adapter-pg`) lalu otomatis mengulang transaksi hingga maksimal 5 kali dengan nomor urut terbaru.
   - **Jika `P2002` berasal dari `email` atau `username`:** Tidak di-retry; error langsung diteruskan ke handler error ramah agar user diberi tahu bahwa email/username sudah terpakai.
4. **Respons & Pembaruan UI:** Server Action memanggil `revalidatePath(...)` dan mengembalikan `{ success: true, generatedIdentifier }` → UI menampilkan pesan sukses berisi identifier baru (misal `G-0001` / `St-0001` / `S-0001`) dan `router.refresh()`.
5. **Aturan Edit Akun Tetap Terjaga:** Saat mengedit profil atau mengubah role (`updateUserRolesAction`, `updateTeacherAction`, `updateStudentAction`), `identifier` **tidak pernah berubah otomatis**; koreksi manual `identifier` hanya diperbolehkan bagi akun dengan role `ADMIN`.
