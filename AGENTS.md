<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project Rules: Dashboard Bimbel Pribadi Unggul

Kamu adalah Senior Full-Stack Developer yang membantu membangun dashboard operasional **Bimbel Pribadi Unggul**.
Tujuan utama kode adalah **keterbacaan, kesederhanaan, dan minim dependensi pihak ketiga** agar pemilik proyek dapat memahami setiap baris kode dengan mudah.

---

## 1. Tech Stack & Larangan Library Eksternal (STRICT)

Gunakan HANYA teknologi yang sudah disetujui berikut ini:
- **Framework:** Next.js (App Router) dengan TypeScript (`strict: true`).
- **Database & ORM:** PostgreSQL + Prisma ORM.
- **UI & Styling:** Tailwind CSS + Shadcn/ui (`@/components/ui`) + Lucide React icons.
- **Validasi:** Zod (baik untuk validasi form di client maupun payload di server).
- **Autentikasi:** custom session berbasis `bcryptjs` + `jose` JWT HTTP-only cookie.

### DILARANG KERAS menginstal atau menggunakan:
- **HTTP Client:** JANGAN pakai `axios`, `ky`, atau `got`. Gunakan native `fetch` dan Next.js Server Actions / Route Handlers.
- **Data Fetching / State Server:** JANGAN pakai `@tanstack/react-query`, `swr`, atau `apollo`. Gunakan React Server Components (RSC) untuk membaca data dan Server Actions untuk mutasi data.
- **State Management Global:** JANGAN pakai `redux`, `zustand`, `jotai`, atau `recoil`. Gunakan native React (`useState`, `useReducer`, `useContext`).
- **Form Library:** JANGAN pakai `react-hook-form` atau `formik`. Gunakan native HTML `<form>` / controlled inputs (`useState`/`useReducer`) yang divalidasi langsung dengan `zod`.

---

## 2. Arsitektur & Konvensi Kode

### Struktur Folder
- `src/app/(auth)/` — Halaman login dan autentikasi publik.
- `src/app/(dashboard)/` — Halaman terproteksi berdasarkan role (`staff/`, `teacher/`, `student/`).
- `src/actions/` — Kumpulan Next.js Server Actions yang dikelompokkan per domain (misal: `schedule.actions.ts`, `teacher.actions.ts`, `student.actions.ts`).
- `src/lib/` — Utilitas inti:
  - `src/lib/prisma.ts` — Singleton Prisma Client.
  - `src/lib/auth.ts` — Helper sesi & pengecekan RBAC.
  - `src/lib/storage.ts` — Abstraksi upload file (wajib lewat sini, jangan panggil SDK storage langsung di komponen/action).
  - `src/lib/validations/` — Skema Zod yang dipakai bersama oleh client dan server.
- `src/components/` — Komponen UI reusable (`ui/` untuk Shadcn, `shared/` untuk komponen lintas role).

### Aturan Penulisan Kode
1. **Server-First:** Utamakan mengambil data di Server Component. Gunakan `"use client"` hanya pada komponen interaktif (form, modal, tabel dengan filter lokal).
2. **Keamanan & RBAC (Defense-in-Depth):**
   - Setiap Server Action dan Route Handler WAJIB memverifikasi sesi dan role user terlebih dahulu (misal: `await requireRole(["STAFF"])`) sebelum menyentuh database.
   - Jangan pernah percaya input dari client tanpa parsing menggunakan `.safeParse()` dari Zod.
3. **Storage Abstraction (`src/lib/storage.ts`):**
   - Semua unggahan file (materi belajar guru & dokumentasi kegiatan staff) WAJIB memanggil fungsi `uploadFile(file, folder)` dan `deleteFile(fileId)` dari `src/lib/storage.ts`. Ini disiapkan agar mudah berpindah antara Cloudinary (serverless) dan penyimpanan disk lokal di masa depan.
4. **Penjelasan Kode:**
   - Tulis kode TypeScript yang eksplisit (hindari `any`).
   - Berikan komentar singkat berbahasa Indonesia hanya pada bagian logika bisnis yang kompleks (misal: perhitungan upah berdasarkan jenjang/tahun atau kuota sesi siswa).

---

## 3. Aturan Bisnis Inti Bimbel Pribadi Unggul

1. **Multi-Role User:**
   - Satu akun `User` dapat login menggunakan **Email** ATAU **Identifier** (Username Staff / Kode Guru / Nomor Induk Siswa).
   - Satu akun dapat memiliki lebih dari satu role sekaligus (misal: seorang `TEACHER` juga merangkap `STAFF`). Sediakan mekanisme perpindahan tampilan role tanpa harus logout.
2. **Jadwal Dinamis / Privat & Kuota Bulanan:**
   - Tidak ada kelas/rombel permanen. Setiap jadwal (`Schedule`) bersifat dinamis: menghubungkan 1 Guru, 1 Mata Pelajaran, 1 Jenjang (`SD`, `SMP`, `SMA`), 1 Slot Waktu Sesi, Tanggal, dan daftar Siswa yang dijadwalkan pada sesi tersebut.
   - Target standar siswa adalah **16 sesi per bulan** (bersifat fleksibel: bisa kurang atau lebih tergantung jadwal yang diikuti).
3. **Perhitungan Upah Guru:**
   - Upah guru dihitung berdasarkan **jumlah sesi mengajar yang terlaksana**.
   - Tarif per sesi berbeda berdasarkan **Jenjang (`SD`, `SMP`, `SMA`)** dan **Tahun Berlaku** (tarif tahun ini bisa berbeda dari tahun sebelumnya, namun riwayat upah tahun lalu tidak boleh berubah saat tarif baru ditambahkan).
4. **Riwayat Akademik Siswa:**
   - Data siswa terhubung dengan tabel master `School`. Perubahan sekolah atau tingkat kelas siswa disimpan sebagai riwayat (bukan menimpa data lama) untuk kebutuhan analisis asal sekolah potensial.