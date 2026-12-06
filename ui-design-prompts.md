# Panduan & Prompt Desain UI — Bimbel Pribadi Unggul

File ini berisi kumpulan prompt siap pakai (*copy-paste*) untuk **TweakCN AI** dan **Google Stitch** agar desain UI yang dihasilkan selaras dengan identitas warna logo **Pribadi Unggul**, menggunakan tipografi *sans-serif* yang bersih, dan mudah diimplementasikan ulang menggunakan **Shadcn/ui + Base UI (`base-nova`)**.

---

## Ringkasan Identitas Brand (dari Logo)

- **Logo Utama (`public/logo_pu.svg`):** Digunakan pada halaman Login dan area branding lebar.
- **Logo Lettermark (`public/logo_pu_lettermark.svg`):** Digunakan pada Sidebar header, Sidebar collapsed, dan Favicon.
- **Palet Warna:**
  - **Primary Blue:** `#1172BA` (tombol utama, active state, link, fokus)
  - **Secondary Teal:** `#00A99D` (aksen edukatif, status selesai/aktif, gradien halus bersama Primary Blue)
  - **Warm Accent (Orange-Red):** `#F79226` → `#EC2227` (highlight penting, badge perhatian/kuota, aksen kecil — gunakan secara terukur agar tetap elegan)
  - **Neutral Charcoal:** `#1E293B` / `#333333` (teks utama)
  - **Surface / Canvas:** `#F8FAFC` (latar dashboard) & `#FFFFFF` (permukaan card/modal dengan border halus `#E2E8F0`)
- **Tipografi (Sans-Serif):** `Plus Jakarta Sans` (utama, sangat rapi untuk UI berbahasa Indonesia & angka tabular) atau `Inter`.

---

## 1. Prompt untuk TweakCN AI (`tweakcn.com`)

Gunakan prompt ini di tab **AI Theme Generator** pada [tweakcn.com](https://tweakcn.com) untuk menghasilkan token CSS (`oklch`) yang siap ditempel ke `src/app/globals.css`.

```text
Create a modern, clean, and trustworthy EdTech / tutoring center dashboard theme for "Bimbel Pribadi Unggul" (Indonesian private tutoring academy), designed for Shadcn/ui + Base UI.

Brand palette derived from our logo:
- Primary: Deep Ocean Blue (#1172BA) for primary buttons, active sidebar items, and focus rings.
- Secondary / Chart Accent: Fresh Teal (#00A99D) for positive states, completed sessions, and subtle accents.
- Warm Accent / Highlight: Vibrant Amber-Orange (#F79226) and Coral Red (#EC2227) for destructive/warning accents and chart highlights.
- Light mode background: Soft cool off-white (#F8FAFC) with crisp pure white cards (#FFFFFF) and subtle slate borders (#E2E8F0) so cards have clear depth without heavy shadows.
- Sidebar (Light mode): Clean white or ultra-light cool tint (#F1F5F9) with deep blue active pill indicators.
- Dark mode: Deep slate navy (#0B1220 background, #111A2E cards) with bright sky-blue (#38BDF8 / #2A8AD4) primary and crisp teal (#14B8A6) accents.
- Typography: Plus Jakarta Sans (clean geometric sans-serif) for headings and body, JetBrains Mono for codes/IDs.
- Border radius: 0.625rem (10px), soft and friendly yet structured.
- Shadows: Subtle, diffused elevation for cards, popovers, and dialogs.
```

---

## 2. Prompt untuk Google Stitch (`stitch.withgoogle.com`)

> **Tips untuk Google Stitch:**
> 1. Unggah `public/logo_pu.svg` atau `public/logo_pu_lettermark.svg` sebagai gambar referensi (jika fitur attachment tersedia) agar Stitch membaca karakter warnanya secara akurat.
> 2. Gunakan prompt di bawah satu per satu untuk menghasilkan beberapa layar eksplorasi.
> 3. Prompt ditulis dalam Bahasa Inggris agar kualitas layout & estetika Stitch maksimal, sementara **seluruh teks UI diminta dalam Bahasa Indonesia** sesuai aplikasi.

---

### Prompt 2A — UI Component Showcase (Card, Form, Modal, Table, Badges)
*Gunakan ini untuk mengeksplorasi gaya isi di dalam Card, Form, Modal/Dialog, dan Badge agar bisa memilih gaya komponen yang paling cocok.*

```text
Design a clean, modern SaaS EdTech UI component showcase screen in Indonesian for "Bimbel Pribadi Unggul" (a dynamic private tutoring dashboard), styled to be 100% implementable with Shadcn/ui and Base UI.

Visual Style & Branding:
- Font: Plus Jakarta Sans (clean sans-serif), tabular numbers for metrics and currency.
- Colors: Primary Blue (#1172BA), Secondary Teal (#00A99D), Warm Orange accent (#F79226) used sparingly, background #F8FAFC, crisp white cards (#FFFFFF) with 1px #E2E8F0 borders and subtle shadows. Border radius 10px–12px.
- Clean, airy, high-readability aesthetic (similar to Linear / Vercel / modern EdTech SaaS), no clutter, no heavy gradients on backgrounds.

Arrange the following realistic UI blocks on a clean canvas so we can compare component design details:
1. KPI Stat Card: "Sesi Bulan Ini" showing "14 / 16 Sesi", a sleek Teal-to-Blue progress bar, subtle icon badge in top-right, and small trend caption "+2 sesi minggu ini".
2. Session Schedule Card: Shows a tutoring session with level badge ("SMP" in soft blue, "SD" in soft teal, "SMA" in soft orange), subject "Matematika", time slot "16:00 - 17:30", teacher name with avatar initial, and student avatar stack ("3 Siswa").
3. Modal / Dialog ("Tambah Jadwal Sesi"): A polished Shadcn-style modal overlay with header title, short subtitle, structured 2-column form (Tanggal date picker, Slot Waktu select, Jenjang segmented/select SD/SMP/SMA, Mata Pelajaran select, Guru select), a multi-select searchable chip list for "Pilih Siswa", inline validation helper text, and sticky footer with ghost "Batal" button and Primary Blue "Simpan Jadwal" button.
4. Data Table Card: Compact modern table with search input, level filter pills, clean row hover states, status badges ("Terjadwal", "Selesai", "Dibatalkan"), and row action icon buttons.
```

---

### Prompt 2B — Dashboard Utama Staff & Navigasi Sidebar
*Gunakan ini untuk melihat komposisi layout utama (Sidebar + Header + KPI Cards + Ringkasan Operasional).*

```text
Design a desktop web application dashboard (1440x900) in Indonesian for "Bimbel Pribadi Unggul", a private tutoring management system, designed for Shadcn/ui + Base UI components.

Visual Style & Branding:
- Font: Plus Jakarta Sans (modern sans-serif).
- Colors: Primary Blue (#1172BA), Teal (#00A99D), Warm Orange (#F79226) only for highlights/alerts, canvas background #F8FAFC, pure white cards (#FFFFFF) with 1px #E2E8F0 borders.
- Crisp spacing, clear typographic hierarchy, Lucide-style thin outline icons.

Layout Structure:
1. Left Collapsible Sidebar (260px, white background with subtle right border):
   - Top brand header with "PU" teal-blue-orange geometric lettermark logo and text "Pribadi Unggul" + subtle subtitle "Portal Operasional".
   - Grouped navigation with subtle section labels:
     - UTAMA: Dashboard (active with soft blue pill background #1172BA/10 and blue icon/text), Jadwal Sesi.
     - AKADEMIK: Siswa, Guru, Mata Pelajaran, Sekolah, Slot Waktu.
     - OPERASIONAL: Upah Guru, Dokumentasi, Manajemen User.
   - Bottom profile card showing user avatar, name "Budi Santoso", and a sleek Role Switcher pill ("Mode: Staff ⇄ Guru") so multi-role users can switch views without logging out.
2. Top Header Bar (clean, minimal):
   - Breadcrumb / Page Title "Dashboard Operasional", current date in Indonesian ("Minggu, 6 Desember 2026"), and quick action primary button "+ Buat Jadwal".
3. Main Content Area:
   - Row 1 (4 KPI Cards in a balanced grid): "Total Siswa Aktif (128)", "Guru Aktif (18)", "Sesi Hari Ini (14)", "Estimasi Upah Bulan Ini (Rp 18.450.000)". Each card has a soft tinted icon container, bold tabular number, and concise subtitle.
   - Row 2 (2-column asymmetric grid 65% / 35%):
     - Left Card: "Jadwal Sesi Hari Ini" — clean list/table of today's dynamic tutoring sessions with time slot badge, subject, level badge (SD/SMP/SMA), teacher name, student count, and status badge.
     - Right Card: "Pemantauan Kuota Siswa (Target 16 Sesi/Bulan)" — clean list of students with progress bars (Teal for on-track, Orange for low quota warning) and quick link "Lihat Semua".
```

---

### Prompt 2C — Halaman Manajemen Jadwal Dinamis & Modal Buat Jadwal
*Gunakan ini untuk melihat tampilan tabel/kartu jadwal + modal form yang rapi.*

```text
Design a desktop web screen (1440x900) in Indonesian for "Manajemen Jadwal Sesi" inside the "Bimbel Pribadi Unggul" dashboard, styled strictly for Shadcn/ui + Base UI.

Visual Style:
- Font: Plus Jakarta Sans (sans-serif), clean modern EdTech aesthetic.
- Colors: Primary Blue (#1172BA), Teal (#00A99D), Orange accent (#F79226), soft neutral background #F8FAFC, white cards #FFFFFF with #E2E8F0 borders.

Content:
- Keep the same left sidebar and minimal top header.
- Filter Toolbar Card: Date range / month selector, Level filter pills (Semua, SD, SMP, SMA), Teacher dropdown filter, Search input, and view toggle (Daftar / Kartu) + Primary button "+ Jadwal Baru".
- Main Schedule Area: Clean grouped schedule cards by date ("Senin, 7 Desember 2026"), where each session card shows:
  - Left accent stripe colored by level (Teal for SD, Blue for SMP, Orange for SMA).
  - Time slot in bold monospace/tabular ("15:00 – 16:30").
  - Subject title ("Fisika — SMP") and Teacher name ("Ibu Ratna Dewi").
  - List of enrolled student chips ("Andi Pratama", "Siti Rahma", "+1 lainnya").
  - Right-side status badge ("Terjadwal" / "Selesai") and subtle edit/detail action button.
- Include an open clean Dialog/Modal on top (with subtle backdrop blur) titled "Buat Jadwal Sesi Baru" featuring well-spaced form fields (Tanggal, Slot Waktu, Jenjang, Mata Pelajaran, Pengajar, and multi-select Siswa with removable tags), cleanly structured in a 2-column grid with clear labels and Primary Blue submit button.
```

---

### Prompt 2D — Portal Guru (Jadwal Mengajar & Rekap Upah) dan Portal Siswa (Kuota & Riwayat Akademik)
*Gunakan salah satu atau keduanya untuk melihat tampilan role Guru & Siswa.*

```text
Design a clean desktop dashboard screen (1440x900) in Indonesian for the "Portal Siswa" of "Bimbel Pribadi Unggul", styled for Shadcn/ui + Base UI.

Visual Style:
- Font: Plus Jakarta Sans (sans-serif).
- Colors: Primary Blue (#1172BA), Teal (#00A99D), Warm Orange (#F79226) for subtle accents, #F8FAFC background, crisp white cards (#FFFFFF) with subtle 1px borders.

Content:
- Clean sidebar with "PU" lettermark logo and simple student menu: Ringkasan, Jadwal Saya, Riwayat Akademik, Profil.
- Hero Summary Banner Card (subtle soft blue-teal tint, not heavy): Greeting "Halo, Andi Pratama!", school badge "SMPN 1 Bandung • Kelas 8", and a prominent visual progress widget for "Kuota Sesi Bulan Ini: 12 dari 16 Sesi (75%)" with a smooth Teal-to-Blue progress bar.
- 2-column content below:
  - Left Card ("Jadwal Belajar Mendatang"): Clean timeline cards showing date badge, time slot, subject, teacher name, and a button "Unduh Materi" (when learning material is attached).
  - Right Card ("Riwayat Akademik & Sekolah"): Clean vertical timeline showing historical school/grade progression (e.g., "2025/2026 — SMPN 1 Bandung (Kelas 8) • Aktif", "2024/2025 — SMPN 1 Bandung (Kelas 7)", "2023/2024 — SDN 02 Merdeka (Kelas 6)") without overwriting old records.
```

---

### Prompt 2E — Halaman Login Split-Screen Modern
*Gunakan ini untuk halaman autentikasi dengan `logo_pu.svg`.*

```text
Design a modern split-screen desktop login page (1440x900) in Indonesian for "Bimbel Pribadi Unggul", built for Shadcn/ui + Base UI.

Visual Style:
- Font: Plus Jakarta Sans (clean sans-serif).
- Brand colors: Teal (#00A99D) to Deep Blue (#1172BA), subtle Orange (#F79226) accent.

Layout:
- Left Panel (45% width): Deep refined blue-to-teal gradient (#1172BA to #00A99D) with subtle geometric pattern, clean headline "Kelola Pembelajaran Privat Lebih Terstruktur", short supporting copy for Staff, Guru, and Siswa, and 3 small glassmorphic feature highlights (Jadwal Dinamis, Pantau Kuota 16 Sesi, Rekap Upah Otomatis).
- Right Panel (55% width, pure white #FFFFFF): Centered clean login form card (max-width 400px):
  - Top: "Pribadi Unggul" full logo (PU symbol with teal-blue & orange bookmark accent + "Pribadi Unggul" wordmark).
  - Heading "Selamat Datang Kembali" and subtitle "Masuk menggunakan Email atau ID Pengguna (Username / Kode Guru / NIS)".
  - Input 1: Label "Email atau ID Pengguna", placeholder "contoh: guru01 atau nama@email.com".
  - Input 2: Label "Kata Sandi" with show/hide password eye icon.
  - Full-width Primary Blue (#1172BA) button "Masuk ke Dashboard".
  - Clean footer note "© 2026 Bimbel Pribadi Unggul".
```

---

## 3. Langkah Setelah Dapat Hasil dari Stitch / TweakCN

1. **Dari TweakCN:** Copy blok CSS `:root` dan `.dark` lalu berikan ke sini untuk kita pasang di `src/app/globals.css` (plus konfigurasi font `Plus Jakarta Sans` di `src/app/layout.tsx`).
2. **Dari Google Stitch:** Ambil **screenshot** (atau export HTML) dari desain yang paling kamu suka, lalu kirim ke chat ini. Kita akan jadikan itu acuan untuk memperbarui layout, card, form, modal, dan tabel secara konsisten menggunakan komponen **Shadcn/ui + Base UI** yang sudah terpasang di proyek.
