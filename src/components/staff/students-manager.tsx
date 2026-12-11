"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Power, School, Trash2, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  addAcademicHistoryAction,
  createStudentAction,
  deleteStudentAction,
  toggleStudentStatusAction,
  updateStudentAction,
} from "@/actions/student.actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EducationLevel, Gender, Role } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import {
  academicHistorySchema,
  createStudentSchema,
  updateStudentSchema,
} from "@/lib/validations/student";

export interface StudentHistoryItem {
  id: string;
  schoolId: string;
  schoolName: string;
  level: EducationLevel;
  className: string;
  academicYear: string;
  isCurrent: boolean;
  createdAt: string;
}

export interface StudentItem {
  id: string;
  parentName: string | null;
  parentPhone: string | null;
  monthlyTarget: number;
  historicalCount: number;
  user: {
    id: string;
    identifier: string;
    email: string | null;
    username: string | null;
    fullName: string;
    gender: Gender;
    phone: string | null;
    address: string | null;
    roles: Role[];
    isActive: boolean;
  };
  academicHistories: StudentHistoryItem[];
}

export interface MasterSchoolOption {
  id: string;
  name: string;
  level: EducationLevel;
}

interface StudentFormState {
  identifier: string;
  fullName: string;
  gender: Gender;
  password: string;
  email: string;
  username: string;
  phone: string;
  address: string;
  parentName: string;
  parentPhone: string;
  monthlyTarget: string;
  initialSchoolId: string;
  initialLevel: EducationLevel;
  initialClassName: string;
  initialAcademicYear: string;
}

const EMPTY_FORM: StudentFormState = {
  identifier: "",
  fullName: "",
  gender: "MALE",
  password: "",
  email: "",
  username: "",
  phone: "",
  address: "",
  parentName: "",
  parentPhone: "",
  monthlyTarget: "16",
  initialSchoolId: "",
  initialLevel: "SD",
  initialClassName: "",
  initialAcademicYear: "2026/2027",
};

interface StudentsManagerProps {
  students: StudentItem[];
  schools: MasterSchoolOption[];
  currentUserId: string;
  isAdmin: boolean;
  canEditIdentifier: boolean;
}

export function StudentsManager({
  students,
  schools,
  currentUserId,
  isAdmin,
  canEditIdentifier,
}: StudentsManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  // State Form Akun & Profil Siswa
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StudentFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<
    string | null
  >(null);
  const [isBusy, setIsBusy] = useState(false);

  // State Panel Riwayat Sekolah
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);
  const [historySchoolId, setHistorySchoolId] = useState(
    schools[0]?.id ?? ""
  );
  const [historyLevel, setHistoryLevel] = useState<EducationLevel>(
    schools[0]?.level ?? "SD"
  );
  const [historyClassName, setHistoryClassName] = useState("");
  const [historyAcademicYear, setHistoryAcademicYear] = useState("2026/2027");
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [isHistoryBusy, setIsHistoryBusy] = useState(false);

  const [levelFilter, setLevelFilter] = useState<"ALL" | EducationLevel>("ALL");

  const selectedHistoryStudent =
    students.find((s) => s.id === historyStudentId) ?? null;

  const filteredStudents = students.filter((student) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      q.length === 0 ||
      student.user.fullName.toLowerCase().includes(q) ||
      student.user.identifier.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && student.user.isActive) ||
      (statusFilter === "INACTIVE" && !student.user.isActive);
    const currentSchool = student.academicHistories.find((h) => h.isCurrent);
    const matchesLevel =
      levelFilter === "ALL" || currentSchool?.level === levelFilter;
    return matchesSearch && matchesStatus && matchesLevel;
  });

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditForm(student: StudentItem) {
    setEditingId(student.id);
    setForm({
      ...EMPTY_FORM,
      identifier: student.user.identifier,
      fullName: student.user.fullName,
      gender: student.user.gender,
      password: "",
      email: student.user.email ?? "",
      username: student.user.username ?? "",
      phone: student.user.phone ?? "",
      address: student.user.address ?? "",
      parentName: student.parentName ?? "",
      parentPhone: student.parentPhone ?? "",
      monthlyTarget: String(student.monthlyTarget),
    });
    setFormError(null);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
  }

  function openHistoryPanel(student: StudentItem) {
    setHistoryStudentId(student.id);
    setHistoryError(null);
    if (schools.length > 0 && !historySchoolId) {
      setHistorySchoolId(schools[0].id);
      setHistoryLevel(schools[0].level);
    }
  }

  async function handleSubmitStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const { identifier: _ignoredIdentifier, ...restForm } = form;
    void _ignoredIdentifier;

    const createPayload = {
      ...restForm,
      monthlyTarget: Number(form.monthlyTarget),
    };
    const updatePayload = {
      ...form,
      monthlyTarget: Number(form.monthlyTarget),
    };

    const parsed = editingId
      ? updateStudentSchema.safeParse(updatePayload)
      : createStudentSchema.safeParse(createPayload);

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Input tidak valid.");
      return;
    }

    setIsBusy(true);
    try {
      const result = editingId
        ? await updateStudentAction(editingId, updatePayload)
        : await createStudentAction(createPayload);

      if (!result.success) {
        setFormError(result.error ?? "Gagal menyimpan data siswa.");
        return;
      }

      const wasCreating = !editingId;
      closeForm();
      if (wasCreating) {
        setSuccessMsg(
          result.generatedIdentifier
            ? `Akun siswa berhasil dibuat dengan identifier ${result.generatedIdentifier}.`
            : "Akun siswa berhasil dibuat."
        );
      } else {
        setSuccessMsg("Data siswa berhasil diperbarui.");
      }
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleToggleStatus(studentId: string) {
    setFormError(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await toggleStudentStatusAction(studentId);
      if (!result.success) {
        setFormError(result.error ?? "Gagal mengubah status akun siswa.");
        return;
      }
      setSuccessMsg("Status akun siswa berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDeleteStudent(studentId: string) {
    setFormError(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await deleteStudentAction(studentId);
      if (!result.success) {
        setFormError(result.error ?? "Gagal menghapus akun siswa.");
        setConfirmDeleteStudentId(null);
        return;
      }
      setConfirmDeleteStudentId(null);
      setSuccessMsg("Akun siswa berhasil dihapus permanen.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSubmitHistory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedHistoryStudent) {
      return;
    }
    setHistoryError(null);

    const payload = {
      studentId: selectedHistoryStudent.id,
      schoolId: historySchoolId,
      level: historyLevel,
      className: historyClassName,
      academicYear: historyAcademicYear,
    };

    const parsed = academicHistorySchema.safeParse(payload);
    if (!parsed.success) {
      setHistoryError(
        parsed.error.issues[0]?.message ?? "Data riwayat sekolah tidak valid."
      );
      return;
    }

    setIsHistoryBusy(true);
    try {
      const result = await addAcademicHistoryAction(parsed.data);
      if (!result.success) {
        setHistoryError(result.error ?? "Gagal menyimpan riwayat sekolah.");
        return;
      }

      setHistoryClassName("");
      router.refresh();
    } finally {
      setIsHistoryBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Siswa & Riwayat Sekolah"
        description="Kelola akun siswa (tanpa kewajiban email), data wali, target sesi bulanan, serta riwayat sekolah dan kelas."
        action={
          <Button type="button" onClick={openCreateForm}>
            <Plus className="size-4" />
            Tambah Siswa
          </Button>
        }
      />

      {formError && !isFormOpen && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
        >
          {formError}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="rounded-lg border border-brand-teal/20 bg-brand-teal-soft px-3.5 py-2.5 text-sm text-brand-teal-soft-foreground"
        >
          {successMsg}
        </div>
      )}

      <Dialog
        open={isFormOpen}
        onOpenChange={(open) => {
          if (!open) {
            closeForm();
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {editingId ? "Edit Akun & Profil Siswa" : "Tambah Siswa Baru"}
            </DialogTitle>
            <DialogDescription>
              Email bersifat opsional sehingga cocok untuk siswa SD; siswa
              tetap bisa login menggunakan Identifier atau Username.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleSubmitStudent}
            className="space-y-5"
            noValidate
          >
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
              >
                {formError}
              </div>
            )}

            {!editingId && (
              <div className="rounded-lg border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Identifier / NIS Otomatis:
                </span>{" "}
                Nomor induk siswa (format <code>S-0001</code>) akan dibuat
                otomatis oleh sistem setelah akun disimpan.
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Boolean(editingId) && (
                <div className="space-y-2">
                  <Label htmlFor="student-identifier">
                    Identifier / NIS *
                  </Label>
                  <Input
                    id="student-identifier"
                    value={form.identifier}
                    onChange={(e) =>
                      setForm({ ...form, identifier: e.target.value })
                    }
                    placeholder="Contoh: S-0001"
                    disabled={isBusy || !canEditIdentifier}
                  />
                  {!canEditIdentifier && (
                    <p className="text-[11px] text-muted-foreground">
                      Perubahan identifier hanya dapat dilakukan oleh ADMIN.
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="student-fullname">Nama Lengkap *</Label>
                <Input
                  id="student-fullname"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm({ ...form, fullName: e.target.value })
                  }
                  placeholder="Nama lengkap siswa"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-gender">Jenis Kelamin *</Label>
                <select
                  id="student-gender"
                  value={form.gender}
                  onChange={(e) =>
                    setForm({ ...form, gender: e.target.value as Gender })
                  }
                  disabled={isBusy}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="MALE">Laki-laki</option>
                  <option value="FEMALE">Perempuan</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-password">
                  {editingId
                    ? "Password Baru (opsional)"
                    : "Password Awal *"}
                </Label>
                <Input
                  id="student-password"
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder={
                    editingId
                      ? "Kosongkan jika tidak diubah"
                      : "Minimal 6 karakter"
                  }
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-email">Email (Opsional)</Label>
                <Input
                  id="student-email"
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                  placeholder="Kosongkan jika belum punya email"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-username">Username (Opsional)</Label>
                <Input
                  id="student-username"
                  value={form.username}
                  onChange={(e) =>
                    setForm({ ...form, username: e.target.value })
                  }
                  placeholder="Username login"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-phone">Nomor HP Siswa</Label>
                <Input
                  id="student-phone"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                  placeholder="08xxxxxxxxxx"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-parent-name">Nama Orang Tua / Wali</Label>
                <Input
                  id="student-parent-name"
                  value={form.parentName}
                  onChange={(e) =>
                    setForm({ ...form, parentName: e.target.value })
                  }
                  placeholder="Nama wali siswa"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-parent-phone">
                  Nomor HP Orang Tua / Wali
                </Label>
                <Input
                  id="student-parent-phone"
                  value={form.parentPhone}
                  onChange={(e) =>
                    setForm({ ...form, parentPhone: e.target.value })
                  }
                  placeholder="08xxxxxxxxxx"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-target">Target Sesi / Bulan *</Label>
                <Input
                  id="student-target"
                  type="number"
                  min={1}
                  max={60}
                  value={form.monthlyTarget}
                  onChange={(e) =>
                    setForm({ ...form, monthlyTarget: e.target.value })
                  }
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="student-address">Alamat</Label>
                <Input
                  id="student-address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  placeholder="Alamat tempat tinggal siswa"
                  disabled={isBusy}
                />
              </div>
            </div>

            {!editingId && (
              <div className="space-y-3 rounded-lg border p-3">
                <div>
                  <p className="text-sm font-medium">
                    Sekolah &amp; Kelas Awal (Opsional)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Dapat diisi langsung saat membuat siswa atau ditambahkan
                    nanti lewat tombol Riwayat Sekolah.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="init-school">Sekolah</Label>
                    <select
                      id="init-school"
                      value={form.initialSchoolId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const matched = schools.find((s) => s.id === nextId);
                        setForm({
                          ...form,
                          initialSchoolId: nextId,
                          initialLevel: matched?.level ?? form.initialLevel,
                        });
                      }}
                      disabled={isBusy}
                      className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">-- Pilih Sekolah --</option>
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.name} ({school.level})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="init-level">Jenjang</Label>
                    <select
                      id="init-level"
                      value={form.initialLevel}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          initialLevel: e.target.value as EducationLevel,
                        })
                      }
                      disabled={isBusy || !form.initialSchoolId}
                      className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="init-class">Kelas</Label>
                    <Input
                      id="init-class"
                      value={form.initialClassName}
                      onChange={(e) =>
                        setForm({ ...form, initialClassName: e.target.value })
                      }
                      placeholder="Contoh: 6A"
                      disabled={isBusy || !form.initialSchoolId}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="init-year">Tahun Ajaran</Label>
                    <Input
                      id="init-year"
                      value={form.initialAcademicYear}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          initialAcademicYear: e.target.value,
                        })
                      }
                      placeholder="Contoh: 2026/2027"
                      disabled={isBusy || !form.initialSchoolId}
                    />
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="-mx-6 -mb-6 px-6">
              <Button
                type="button"
                variant="outline"
                onClick={closeForm}
                disabled={isBusy}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isBusy}>
                {isBusy
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan"
                    : "Simpan Siswa"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedHistoryStudent)}
        onOpenChange={(open) => {
          if (!open) {
            setHistoryStudentId(null);
            setHistoryError(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              Riwayat Sekolah &amp; Kelas &mdash;{" "}
              {selectedHistoryStudent?.user.fullName}
            </DialogTitle>
            <DialogDescription>
              Menambahkan sekolah/kelas baru otomatis menandai riwayat lama
              menjadi non-aktif (isCurrent = false) agar histori asal sekolah
              tetap utuh.
            </DialogDescription>
          </DialogHeader>
          {selectedHistoryStudent && (
            <div className="space-y-4">
              {schools.length === 0 ? (
                <p className="rounded-lg border p-3 text-sm text-muted-foreground">
                  Belum ada data master sekolah. Tambahkan sekolah terlebih dahulu
                  di menu Sekolah.
                </p>
              ) : (
                <form
                  onSubmit={handleSubmitHistory}
                  className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:items-end"
                  noValidate
                >
                  <div className="space-y-1.5 lg:col-span-2">
                    <Label htmlFor="history-school">Sekolah *</Label>
                    <select
                      id="history-school"
                      value={historySchoolId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        const matched = schools.find((s) => s.id === nextId);
                        setHistorySchoolId(nextId);
                        if (matched) {
                          setHistoryLevel(matched.level);
                        }
                      }}
                      disabled={isHistoryBusy}
                      className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {schools.map((school) => (
                        <option key={school.id} value={school.id}>
                          {school.name} ({school.level})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="history-level">Jenjang *</Label>
                    <select
                      id="history-level"
                      value={historyLevel}
                      onChange={(e) =>
                        setHistoryLevel(e.target.value as EducationLevel)
                      }
                      disabled={isHistoryBusy}
                      className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="SD">SD</option>
                      <option value="SMP">SMP</option>
                      <option value="SMA">SMA</option>
                    </select>
                  </div>

                  <div className="space-y-1.5 ">
                    <Label htmlFor="history-class">Kelas *</Label>
                    <Input
                      id="history-class"
                      value={historyClassName}
                      onChange={(e) => setHistoryClassName(e.target.value)}
                      placeholder="Contoh: 7A"
                      disabled={isHistoryBusy}
                    />
                  </div>

                  <div className="space-y-1.5 lg:col-span-2">
                    <Label htmlFor="history-year">Tahun Ajaran *</Label>
                    <div className="flex gap-2">
                      <Input
                        id="history-year"
                        value={historyAcademicYear}
                        onChange={(e) => setHistoryAcademicYear(e.target.value)}
                        placeholder="2026/2027"
                        disabled={isHistoryBusy}
                      />
                      <Button type="submit" disabled={isHistoryBusy}>
                        <Plus className="size-4" />
                        Simpan
                      </Button>
                    </div>
                  </div>
                </form>
              )}

              {historyError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
                >
                  {historyError}
                </div>
              )}

              {selectedHistoryStudent.academicHistories.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  Belum ada catatan riwayat sekolah untuk siswa ini.
                </p>
              ) : (
                <div className="divide-y rounded-lg border">
                  {selectedHistoryStudent.academicHistories.map((history) => (
                    <div
                      key={history.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          status={history.isCurrent ? "aktif" : "nonaktif"}
                          label={history.isCurrent ? "Aktif" : "Riwayat"}
                        />
                        <span className="font-medium">{history.schoolName}</span>
                        <LevelBadge level={history.level} />
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-xs">
                          Kelas {history.className}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        TA {history.academicYear}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar Siswa ({filteredStudents.length})</CardTitle>
              <CardDescription>
                Cari berdasarkan nama, NIS/identifier, atau jenjang sekolah aktif.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau ID siswa..."
                className="w-full sm:w-56"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "ALL" | "ACTIVE" | "INACTIVE"
                  )
                }
                aria-label="Filter status akun siswa"
                className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="ALL">Semua Status</option>
                <option value="ACTIVE">Aktif</option>
                <option value="INACTIVE">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
            {(["ALL", "SD", "SMP", "SMA"] as const).map((lvl) => {
              const isActive = levelFilter === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors duration-150",
                    isActive
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {lvl === "ALL" ? "Semua Jenjang" : lvl}
                </button>
              );
            })}
          </div>
        </CardHeader>
        <CardContent>
          {filteredStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Belum ada data siswa yang sesuai"
              description="Tambahkan siswa baru atau ubah filter pencarian di atas."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="divide-y">
              {filteredStudents.map((student) => {
                const currentSchool = student.academicHistories.find(
                  (h) => h.isCurrent
                );
                const isSelf = student.user.id === currentUserId;
                const isTargetAdmin = student.user.roles.includes("ADMIN");
                const canMutateTargetStatus =
                  !isSelf && (!isTargetAdmin || isAdmin);
                const canDeleteTarget =
                  canMutateTargetStatus && student.historicalCount === 0;
                const isConfirmingDelete =
                  confirmDeleteStudentId === student.id;

                return (
                  <div
                    key={student.id}
                    className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{student.user.fullName}</p>
                        <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-medium">
                          {student.user.identifier}
                        </span>
                        <span className="rounded-md border px-1.5 py-0.5 text-[11px] text-muted-foreground">
                          {student.user.gender === "MALE"
                            ? "Laki-laki"
                            : "Perempuan"}
                        </span>
                        <StatusBadge
                          status={student.user.isActive ? "aktif" : "nonaktif"}
                        />
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Wali:{" "}
                        <span className="text-foreground">
                          {student.parentName ?? "-"}
                        </span>
                        {student.parentPhone
                          ? ` (${student.parentPhone})`
                          : ""}{" "}
                        &middot; Target:{" "}
                        <span className="text-foreground">
                          {student.monthlyTarget} sesi/bulan
                        </span>
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Sekolah Aktif:{" "}
                        <span className="text-foreground">
                          {currentSchool
                            ? `${currentSchool.schoolName} (${currentSchool.level} - ${currentSchool.className}, ${currentSchool.academicYear})`
                            : "Belum tercatat"}
                        </span>
                      </p>

                      {student.historicalCount > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Memiliki {student.historicalCount} riwayat data
                          operasional (gunakan Nonaktifkan untuk menjaga
                          histori)
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openHistoryPanel(student)}
                        disabled={isBusy}
                      >
                        <School className="size-3.5" />
                        Riwayat Sekolah
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditForm(student)}
                        disabled={isBusy}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>

                      <Button
                        type="button"
                        variant={
                          student.user.isActive ? "secondary" : "outline"
                        }
                        size="sm"
                        onClick={() => handleToggleStatus(student.id)}
                        disabled={isBusy || !canMutateTargetStatus}
                        title={
                          isSelf
                            ? "Tidak dapat menonaktifkan akun sendiri"
                            : isTargetAdmin && !isAdmin
                              ? "Hanya ADMIN yang dapat mengubah status akun ADMIN"
                              : undefined
                        }
                      >
                        <Power className="size-3.5" />
                        {student.user.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteStudent(student.id)}
                            disabled={isBusy}
                          >
                            Ya, Hapus
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteStudentId(null)}
                            disabled={isBusy}
                          >
                            Batal
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setConfirmDeleteStudentId(student.id)}
                          disabled={isBusy || !canDeleteTarget}
                          title={
                            isSelf
                              ? "Tidak dapat menghapus akun sendiri"
                              : isTargetAdmin && !isAdmin
                                ? "Hanya ADMIN yang dapat menghapus akun ADMIN"
                                : student.historicalCount > 0
                                  ? "Siswa sudah memiliki riwayat data operasional; gunakan Nonaktifkan"
                                  : "Hapus akun siswa permanen"
                          }
                        >
                          <Trash2 className="size-3.5" />
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
