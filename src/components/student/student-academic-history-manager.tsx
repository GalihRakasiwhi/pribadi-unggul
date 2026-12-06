"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Pencil, Plus, School, X } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  createStudentSelfAcademicHistoryAction,
  setCurrentAcademicHistoryAction,
  updateStudentSelfAcademicHistoryAction,
} from "@/actions/student-profile.actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EducationLevel, SchoolStatus } from "@/generated/prisma/enums";
import { studentAcademicHistorySchema } from "@/lib/validations/student-profile";

export interface StudentAcademicHistoryItem {
  id: string;
  schoolId: string;
  schoolName: string;
  schoolStatus: SchoolStatus;
  level: EducationLevel;
  className: string;
  academicYear: string;
  isCurrent: boolean;
}

export interface AcademicSchoolOption {
  id: string;
  name: string;
  level: EducationLevel;
  status: SchoolStatus;
}

interface AcademicFormState {
  schoolId: string;
  level: EducationLevel;
  className: string;
  academicYear: string;
  isCurrent: boolean;
}

interface StudentAcademicHistoryManagerProps {
  histories: StudentAcademicHistoryItem[];
  schools: AcademicSchoolOption[];
}

export function StudentAcademicHistoryManager({
  histories,
  schools,
}: StudentAcademicHistoryManagerProps) {
  const router = useRouter();
  const currentHistory = histories.find((h) => h.isCurrent) ?? null;

  const defaultSchool = schools[0];
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AcademicFormState>({
    schoolId: defaultSchool?.id ?? "",
    level: defaultSchool?.level ?? "SD",
    className: "",
    academicYear: "2026/2027",
    isCurrent: true,
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  function openCreateForm() {
    setEditingId(null);
    setForm({
      schoolId: defaultSchool?.id ?? "",
      level: defaultSchool?.level ?? "SD",
      className: "",
      academicYear: "2026/2027",
      isCurrent: true,
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsFormOpen(true);
  }

  function openEditForm(item: StudentAcademicHistoryItem) {
    setEditingId(item.id);
    setForm({
      schoolId: item.schoolId,
      level: item.level,
      className: item.className,
      academicYear: item.academicYear,
      isCurrent: item.isCurrent,
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingId(null);
    setErrorMsg(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = studentAcademicHistorySchema.safeParse(form);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Input riwayat sekolah tidak valid."
      );
      return;
    }

    setIsBusy(true);
    try {
      const result = editingId
        ? await updateStudentSelfAcademicHistoryAction(editingId, parsed.data)
        : await createStudentSelfAcademicHistoryAction(parsed.data);

      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal menyimpan riwayat sekolah.");
        return;
      }

      closeForm();
      setSuccessMsg(
        editingId
          ? "Riwayat sekolah berhasil diperbarui."
          : "Riwayat sekolah berhasil ditambahkan."
      );
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSetCurrent(historyId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await setCurrentAcademicHistoryAction(historyId);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal mengubah sekolah aktif.");
        return;
      }
      setSuccessMsg("Sekolah & kelas aktif berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Sekolah & Kelas"
        description="Catat sekolah dan kelas Anda saat ini tanpa menghapus riwayat sekolah sebelumnya."
        action={
          <Button
            type="button"
            onClick={openCreateForm}
            disabled={schools.length === 0}
          >
            <Plus className="size-4" />
            Tambah Riwayat Sekolah
          </Button>
        }
      />

      {errorMsg && !isFormOpen && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
        >
          {errorMsg}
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

      {/* Highlight Sekolah & Kelas Aktif Saat Ini */}
      <Card>
        <CardHeader className="pb-2">
          <CardDescription>Sekolah &amp; Kelas Aktif Saat Ini</CardDescription>
          <CardTitle className="flex items-center gap-2 text-lg">
            <School className="size-5 text-muted-foreground" />
            {currentHistory
              ? currentHistory.schoolName
              : "Belum ada sekolah aktif yang dicatat"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {currentHistory ? (
            <p className="text-sm text-muted-foreground">
              Jenjang:{" "}
              <span className="font-medium text-foreground">
                {currentHistory.level}
              </span>{" "}
              &middot; Kelas:{" "}
              <span className="font-medium text-foreground">
                {currentHistory.className}
              </span>{" "}
              &middot; Tahun Ajaran:{" "}
              <span className="font-medium text-foreground">
                {currentHistory.academicYear}
              </span>
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Klik tombol &ldquo;Tambah Riwayat Sekolah&rdquo; untuk mencatat
              sekolah dan kelas Anda saat ini.
            </p>
          )}
        </CardContent>
      </Card>

      {isFormOpen && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>
                {editingId
                  ? "Edit Riwayat Sekolah & Kelas"
                  : "Tambah Riwayat Sekolah & Kelas"}
              </CardTitle>
              <CardDescription>
                Jika ditandai aktif, riwayat aktif sebelumnya otomatis diubah
                menjadi riwayat lama agar histori tetap utuh.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={closeForm}
              aria-label="Tutup form riwayat sekolah"
            >
              <X className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
                >
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="academic-school">Sekolah *</Label>
                  <select
                    id="academic-school"
                    value={form.schoolId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const matched = schools.find((s) => s.id === nextId);
                      setForm({
                        ...form,
                        schoolId: nextId,
                        level: matched?.level ?? form.level,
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

                <div className="space-y-2">
                  <Label htmlFor="academic-level">Jenjang *</Label>
                  <select
                    id="academic-level"
                    value={form.level}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        level: e.target.value as EducationLevel,
                      })
                    }
                    disabled={isBusy}
                    className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="academic-class">Kelas *</Label>
                  <Input
                    id="academic-class"
                    value={form.className}
                    onChange={(e) =>
                      setForm({ ...form, className: e.target.value })
                    }
                    placeholder="Contoh: 6A / 9B / 12 IPA 1"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="academic-year">Tahun Ajaran *</Label>
                  <Input
                    id="academic-year"
                    value={form.academicYear}
                    onChange={(e) =>
                      setForm({ ...form, academicYear: e.target.value })
                    }
                    placeholder="Contoh: 2026/2027"
                    disabled={isBusy}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.isCurrent}
                  onChange={(e) =>
                    setForm({ ...form, isCurrent: e.target.checked })
                  }
                  disabled={isBusy}
                  className="size-4 rounded border-input"
                />
                <span>Tandai sebagai sekolah &amp; kelas aktif saat ini</span>
              </label>

              <div className="flex justify-end gap-2">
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
                      : "Simpan Riwayat"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar Riwayat Sekolah ({histories.length})</CardTitle>
          <CardDescription>
            Histori sekolah sebelumnya tetap tersimpan rapi untuk pencatatan
            akademik.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {histories.length === 0 ? (
            <EmptyState
              icon={School}
              title="Belum ada riwayat sekolah yang tercatat"
              description="Klik tombol Tambah Riwayat Sekolah untuk mulai mencatat."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="divide-y">
              {histories.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={item.isCurrent ? "aktif" : "nonaktif"}
                        label={item.isCurrent ? "Aktif" : "Riwayat"}
                      />
                      <p className="font-medium">{item.schoolName}</p>
                      <LevelBadge level={item.level} />
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs">
                        Kelas {item.className}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Tahun Ajaran {item.academicYear} &middot;{" "}
                      {item.schoolStatus === "PUBLIC" ? "Negeri" : "Swasta"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!item.isCurrent && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleSetCurrent(item.id)}
                        disabled={isBusy}
                      >
                        <CheckCircle2 className="size-3.5" />
                        Jadikan Aktif
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditForm(item)}
                      disabled={isBusy}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
