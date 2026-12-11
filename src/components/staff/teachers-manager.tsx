"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  GraduationCap,
  Pencil,
  Plus,
  Power,
  Trash2,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  createTeacherAction,
  deleteTeacherAction,
  deleteTeacherRateAction,
  toggleTeacherStatusAction,
  updateTeacherAction,
  upsertTeacherRateAction,
} from "@/actions/teacher.actions";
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
import { ROLE_LABELS } from "@/lib/role-routes";
import { cn } from "@/lib/utils";
import {
  createTeacherSchema,
  teacherRateSchema,
  updateTeacherSchema,
} from "@/lib/validations/teacher";

export interface TeacherRateItem {
  id: string;
  educationLevel: EducationLevel;
  effectiveYear: number;
  ratePerSession: number;
}

export interface TeacherItem {
  id: string;
  bio: string | null;
  historicalCount: number;
  pendingSchedulesCount: number;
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
  subjects: { id: string; name: string }[];
  grades: { id: string; name: string; level: EducationLevel }[];
  rates: TeacherRateItem[];
}

export interface MasterSubjectOption {
  id: string;
  name: string;
}

export interface MasterGradeOption {
  id: string;
  name: string;
  level: EducationLevel;
}

interface TeacherFormState {
  identifier: string;
  fullName: string;
  gender: Gender;
  password: string;
  email: string;
  username: string;
  phone: string;
  address: string;
  bio: string;
  isAlsoStaff: boolean;
  subjectIds: string[];
  gradeLevelIds: string[];
}

const EMPTY_FORM: TeacherFormState = {
  identifier: "",
  fullName: "",
  gender: "MALE",
  password: "",
  email: "",
  username: "",
  phone: "",
  address: "",
  bio: "",
  isAlsoStaff: false,
  subjectIds: [],
  gradeLevelIds: [],
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

interface TeachersManagerProps {
  teachers: TeacherItem[];
  subjects: MasterSubjectOption[];
  gradeLevels: MasterGradeOption[];
  currentUserId: string;
  isAdmin: boolean;
  canEditIdentifier: boolean;
  canManageTeacherStaffRole: boolean;
}

export function TeachersManager({
  teachers,
  subjects,
  gradeLevels,
  currentUserId,
  isAdmin,
  canEditIdentifier,
  canManageTeacherStaffRole,
}: TeachersManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // State Form Akun & Profil Guru
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TeacherFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [confirmDeleteTeacherId, setConfirmDeleteTeacherId] = useState<
    string | null
  >(null);
  const [isBusy, setIsBusy] = useState(false);

  // State Panel Tarif Guru
  const [rateTeacherId, setRateTeacherId] = useState<string | null>(null);
  const [rateLevel, setRateLevel] = useState<EducationLevel>("SD");
  const [rateYear, setRateYear] = useState<string>(
    String(new Date().getFullYear())
  );
  const [rateAmount, setRateAmount] = useState<string>("");
  const [rateError, setRateError] = useState<string | null>(null);
  const [isRateBusy, setIsRateBusy] = useState(false);

  const [levelFilter, setLevelFilter] = useState<"ALL" | EducationLevel>("ALL");

  const selectedRateTeacher =
    teachers.find((t) => t.id === rateTeacherId) ?? null;

  const filteredTeachers = teachers.filter((teacher) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      q.length === 0 ||
      teacher.user.fullName.toLowerCase().includes(q) ||
      teacher.user.identifier.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && teacher.user.isActive) ||
      (statusFilter === "INACTIVE" && !teacher.user.isActive);
    const matchesLevel =
      levelFilter === "ALL" ||
      teacher.grades.some((grade) => grade.level === levelFilter);
    return matchesSearch && matchesStatus && matchesLevel;
  });

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setIsFormOpen(true);
  }

  function openEditForm(teacher: TeacherItem) {
    setEditingId(teacher.id);
    setForm({
      identifier: teacher.user.identifier,
      fullName: teacher.user.fullName,
      gender: teacher.user.gender,
      password: "",
      email: teacher.user.email ?? "",
      username: teacher.user.username ?? "",
      phone: teacher.user.phone ?? "",
      address: teacher.user.address ?? "",
      bio: teacher.bio ?? "",
      isAlsoStaff: teacher.user.roles.includes("STAFF"),
      subjectIds: teacher.subjects.map((s) => s.id),
      gradeLevelIds: teacher.grades.map((g) => g.id),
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

  function toggleSelection(list: string[], id: string): string[] {
    return list.includes(id)
      ? list.filter((item) => item !== id)
      : [...list, id];
  }

  async function handleSubmitTeacher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSuccessMsg(null);

    const { identifier: _ignoredIdentifier, ...createPayload } = form;
    void _ignoredIdentifier;

    const parsed = editingId
      ? updateTeacherSchema.safeParse(form)
      : createTeacherSchema.safeParse(createPayload);

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Input tidak valid.");
      return;
    }

    setIsBusy(true);
    try {
      const result = editingId
        ? await updateTeacherAction(editingId, form)
        : await createTeacherAction(createPayload);

      if (!result.success) {
        setFormError(result.error ?? "Gagal menyimpan data guru.");
        return;
      }

      const wasCreating = !editingId;
      closeForm();
      if (wasCreating) {
        setSuccessMsg(
          result.generatedIdentifier
            ? `Akun guru berhasil dibuat dengan identifier ${result.generatedIdentifier}.`
            : "Akun guru berhasil dibuat."
        );
      } else {
        setSuccessMsg("Data guru berhasil diperbarui.");
      }
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleToggleStatus(teacherId: string) {
    setFormError(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await toggleTeacherStatusAction(teacherId);
      if (!result.success) {
        setFormError(result.error ?? "Gagal mengubah status akun guru.");
        return;
      }
      setSuccessMsg("Status akun guru berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDeleteTeacher(teacherId: string) {
    setFormError(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await deleteTeacherAction(teacherId);
      if (!result.success) {
        setFormError(result.error ?? "Gagal menghapus akun guru.");
        setConfirmDeleteTeacherId(null);
        return;
      }
      setConfirmDeleteTeacherId(null);
      setSuccessMsg("Akun guru berhasil dihapus permanen.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSubmitRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRateTeacher) {
      return;
    }
    setRateError(null);

    const parsed = teacherRateSchema.safeParse({
      teacherId: selectedRateTeacher.id,
      educationLevel: rateLevel,
      effectiveYear: rateYear,
      ratePerSession: rateAmount,
    });

    if (!parsed.success) {
      setRateError(parsed.error.issues[0]?.message ?? "Input tarif tidak valid.");
      return;
    }

    setIsRateBusy(true);
    try {
      const result = await upsertTeacherRateAction({
        teacherId: selectedRateTeacher.id,
        educationLevel: rateLevel,
        effectiveYear: rateYear,
        ratePerSession: rateAmount,
      });

      if (!result.success) {
        setRateError(result.error ?? "Gagal menyimpan tarif guru.");
        return;
      }

      setRateAmount("");
      router.refresh();
    } finally {
      setIsRateBusy(false);
    }
  }

  async function handleDeleteRate(rateId: string) {
    setRateError(null);
    setIsRateBusy(true);
    try {
      const result = await deleteTeacherRateAction(rateId);
      if (!result.success) {
        setRateError(result.error ?? "Gagal menghapus tarif guru.");
        return;
      }
      router.refresh();
    } finally {
      setIsRateBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Guru & Tarif"
        description="Kelola akun guru, penugasan mapel/jenjang, dan tarif per sesi berdasarkan jenjang serta tahun berlaku."
        action={
          <Button type="button" onClick={openCreateForm}>
            <Plus className="size-4" />
            Tambah Guru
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
              {editingId ? "Edit Akun & Profil Guru" : "Tambah Guru Baru"}
            </DialogTitle>
            <DialogDescription>
              Akun guru mendukung login via identifier, username, atau email
              (opsional).
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleSubmitTeacher}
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
                    Identifier Otomatis:
                  </span>{" "}
                  Kode guru (format <code>G-0001</code>) akan dibuat otomatis
                  oleh sistem setelah akun disimpan.
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Boolean(editingId) && (
                  <div className="space-y-2">
                    <Label htmlFor="teacher-identifier">
                      Identifier / Kode Guru *
                    </Label>
                    <Input
                      id="teacher-identifier"
                      value={form.identifier}
                      onChange={(e) =>
                        setForm({ ...form, identifier: e.target.value })
                      }
                      placeholder="Contoh: G-0001"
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
                  <Label htmlFor="teacher-fullname">Nama Lengkap *</Label>
                  <Input
                    id="teacher-fullname"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    placeholder="Nama lengkap guru"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacher-gender">Jenis Kelamin *</Label>
                  <select
                    id="teacher-gender"
                    value={form.gender}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        gender: e.target.value as Gender,
                      })
                    }
                    disabled={isBusy}
                    className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="MALE">Laki-laki</option>
                    <option value="FEMALE">Perempuan</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacher-password">
                    {editingId
                      ? "Password Baru (opsional)"
                      : "Password Awal *"}
                  </Label>
                  <Input
                    id="teacher-password"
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
                  <Label htmlFor="teacher-email">Email (Opsional)</Label>
                  <Input
                    id="teacher-email"
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="guru@pribadiunggul.id"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacher-username">Username (Opsional)</Label>
                  <Input
                    id="teacher-username"
                    value={form.username}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value })
                    }
                    placeholder="Username login"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacher-phone">Nomor Telepon</Label>
                  <Input
                    id="teacher-phone"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="08xxxxxxxxxx"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="teacher-address">Alamat</Label>
                  <Input
                    id="teacher-address"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Alamat lengkap"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="teacher-bio">Bio Singkat</Label>
                  <Input
                    id="teacher-bio"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Latar belakang / catatan"
                    disabled={isBusy}
                  />
                </div>
              </div>

              {canManageTeacherStaffRole ? (
                <div className="rounded-lg border p-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.isAlsoStaff}
                      onChange={(e) =>
                        setForm({ ...form, isAlsoStaff: e.target.checked })
                      }
                      disabled={isBusy}
                      className="size-4 rounded border-input"
                    />
                    <span>
                      Merangkap sebagai Staff (Multi-Role: Guru &amp; Staff)
                    </span>
                  </label>
                </div>
              ) : (
                Boolean(editingId) && (
                  <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3">
                    <label className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={form.isAlsoStaff}
                        disabled
                        readOnly
                        className="size-4 rounded border-input"
                      />
                      <span>
                        Merangkap sebagai Staff:{" "}
                        {form.isAlsoStaff ? "Ya (Multi-Role)" : "Tidak"}
                      </span>
                    </label>
                    <p className="text-xs text-muted-foreground">
                      Hanya ADMIN atau STAFF berizin khusus yang dapat
                      menambah/melepas role STAFF pada guru.
                    </p>
                  </div>
                )
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-lg border p-3">
                  <p className="text-sm font-medium">
                    Mata Pelajaran yang Diampu
                  </p>
                  {subjects.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Belum ada master mata pelajaran.
                    </p>
                  ) : (
                    <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                      {subjects.map((subject) => (
                        <label
                          key={subject.id}
                          className="flex cursor-pointer items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={form.subjectIds.includes(subject.id)}
                            onChange={() =>
                              setForm({
                                ...form,
                                subjectIds: toggleSelection(
                                  form.subjectIds,
                                  subject.id
                                ),
                              })
                            }
                            disabled={isBusy}
                            className="size-4 rounded border-input"
                          />
                          <span>{subject.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 rounded-lg border p-3">
                  <p className="text-sm font-medium">
                    Tingkatan Kelas yang Diampu
                  </p>
                  {gradeLevels.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Belum ada master tingkatan kelas.
                    </p>
                  ) : (
                    <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                      {gradeLevels.map((grade) => (
                        <label
                          key={grade.id}
                          className="flex cursor-pointer items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={form.gradeLevelIds.includes(grade.id)}
                            onChange={() =>
                              setForm({
                                ...form,
                                gradeLevelIds: toggleSelection(
                                  form.gradeLevelIds,
                                  grade.id
                                ),
                              })
                            }
                            disabled={isBusy}
                            className="size-4 rounded border-input"
                          />
                          <span>
                            {grade.name}{" "}
                            <span className="text-xs text-muted-foreground">
                              ({grade.level})
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              </div>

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
                      : "Simpan Guru"}
                </Button>
              </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedRateTeacher)}
        onOpenChange={(open) => {
          if (!open) {
            setRateTeacherId(null);
            setRateError(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              Tarif per Sesi &mdash; {selectedRateTeacher?.user.fullName}
            </DialogTitle>
            <DialogDescription>
              Atur tarif per jenjang (SD, SMP, SMA) dan tahun berlaku. Tarif
              tahun baru tidak mengubah riwayat tahun sebelumnya.
            </DialogDescription>
          </DialogHeader>
          {selectedRateTeacher && (
            <div className="space-y-4">
            <form
              onSubmit={handleSubmitRate}
              className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="rate-level">Jenjang *</Label>
                <select
                  id="rate-level"
                  value={rateLevel}
                  onChange={(e) =>
                    setRateLevel(e.target.value as EducationLevel)
                  }
                  disabled={isRateBusy}
                  className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                  <option value="SMA">SMA</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rate-year">Tahun Berlaku *</Label>
                <Input
                  id="rate-year"
                  type="number"
                  min={2020}
                  max={2100}
                  value={rateYear}
                  onChange={(e) => setRateYear(e.target.value)}
                  disabled={isRateBusy}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rate-amount">Tarif / Sesi (Rp) *</Label>
                <Input
                  id="rate-amount"
                  type="number"
                  min={1}
                  placeholder="Contoh: 75000"
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  disabled={isRateBusy}
                />
              </div>

              <Button type="submit" disabled={isRateBusy}>
                <Plus className="size-4" />
                Simpan Tarif
              </Button>
            </form>

            {rateError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
              >
                {rateError}
              </div>
            )}

            {selectedRateTeacher.rates.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Belum ada tarif yang diatur untuk guru ini.
              </p>
            ) : (
              <div className="divide-y rounded-lg border">
                {selectedRateTeacher.rates.map((rate) => (
                  <div
                    key={rate.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-medium tabular-nums">
                        {rate.effectiveYear}
                      </span>
                      <LevelBadge level={rate.educationLevel} />
                      <span className="font-semibold tabular-nums">
                        {formatRupiah(rate.ratePerSession)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        / sesi
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="destructive"
                      size="xs"
                      onClick={() => handleDeleteRate(rate.id)}
                      disabled={isRateBusy}
                    >
                      <Trash2 className="size-3" />
                      Hapus
                    </Button>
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
              <CardTitle>Daftar Guru ({filteredTeachers.length})</CardTitle>
              <CardDescription>
                Cari berdasarkan nama, identifier, atau jenjang yang diampu.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau ID guru..."
                className="w-full sm:w-56"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "ALL" | "ACTIVE" | "INACTIVE"
                  )
                }
                aria-label="Filter status akun"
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
          {filteredTeachers.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="Belum ada data guru yang sesuai"
              description="Tambahkan guru baru atau ubah filter pencarian di atas."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="divide-y">
              {filteredTeachers.map((teacher) => {
                const isSelf = teacher.user.id === currentUserId;
                const isTargetAdmin = teacher.user.roles.includes("ADMIN");
                const canMutateTargetStatus =
                  !isSelf && (!isTargetAdmin || isAdmin);
                const hasPendingSchedules =
                  teacher.user.isActive && teacher.pendingSchedulesCount > 0;
                const canDeleteTarget =
                  canMutateTargetStatus && teacher.historicalCount === 0;
                const isConfirmingDelete =
                  confirmDeleteTeacherId === teacher.id;

                return (
                <div
                  key={teacher.id}
                  className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{teacher.user.fullName}</p>
                      <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-medium">
                        {teacher.user.identifier}
                      </span>
                      <StatusBadge
                        status={teacher.user.isActive ? "aktif" : "nonaktif"}
                      />
                      {teacher.user.roles.map((role) => (
                        <span
                          key={role}
                          className="rounded-md border px-1.5 py-0.5 text-[11px] text-muted-foreground"
                        >
                          {ROLE_LABELS[role]}
                        </span>
                      ))}
                      {teacher.pendingSchedulesCount > 0 && (
                        <span className="rounded-md border border-brand-orange/25 bg-brand-orange-soft px-2 py-0.5 text-[11px] font-medium text-brand-orange-soft-foreground tabular-nums">
                          {teacher.pendingSchedulesCount} jadwal belum
                          terlaksana
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {[
                        teacher.user.email,
                        teacher.user.username
                          ? `@${teacher.user.username}`
                          : null,
                        teacher.user.phone,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Tanpa email/username"}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Mapel:{" "}
                      <span className="text-foreground">
                        {teacher.subjects.length > 0
                          ? teacher.subjects.map((s) => s.name).join(", ")
                          : "-"}
                      </span>{" "}
                      &middot; Jenjang:{" "}
                      <span className="text-foreground">
                        {teacher.grades.length > 0
                          ? teacher.grades.map((g) => g.name).join(", ")
                          : "-"}
                      </span>{" "}
                      &middot; Tarif:{" "}
                      <span className="text-foreground">
                        {teacher.rates.length} entri
                      </span>
                    </p>

                    {teacher.historicalCount > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Memiliki {teacher.historicalCount} riwayat data
                        operasional (gunakan Nonaktifkan untuk menjaga histori)
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setRateTeacherId(teacher.id);
                        setRateError(null);
                      }}
                      disabled={isBusy}
                    >
                      <Wallet className="size-3.5" />
                      Tarif
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditForm(teacher)}
                      disabled={isBusy}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      variant={
                        teacher.user.isActive ? "secondary" : "outline"
                      }
                      size="sm"
                      onClick={() => handleToggleStatus(teacher.id)}
                      disabled={
                        isBusy ||
                        !canMutateTargetStatus ||
                        hasPendingSchedules
                      }
                      title={
                        isSelf
                          ? "Tidak dapat menonaktifkan akun sendiri"
                          : isTargetAdmin && !isAdmin
                            ? "Hanya ADMIN yang dapat mengubah status akun ADMIN"
                            : hasPendingSchedules
                              ? `Guru tidak dapat dinonaktifkan karena masih memiliki ${teacher.pendingSchedulesCount} jadwal mengajar yang belum terlaksana`
                              : undefined
                      }
                    >
                      <Power className="size-3.5" />
                      {teacher.user.isActive ? "Nonaktifkan" : "Aktifkan"}
                    </Button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteTeacher(teacher.id)}
                          disabled={isBusy}
                        >
                          Ya, Hapus
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteTeacherId(null)}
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
                        onClick={() => setConfirmDeleteTeacherId(teacher.id)}
                        disabled={isBusy || !canDeleteTarget}
                        title={
                          isSelf
                            ? "Tidak dapat menghapus akun sendiri"
                            : isTargetAdmin && !isAdmin
                              ? "Hanya ADMIN yang dapat menghapus akun ADMIN"
                              : teacher.historicalCount > 0
                                ? "Guru sudah memiliki riwayat data operasional; gunakan Nonaktifkan"
                                : "Hapus akun guru permanen"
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
