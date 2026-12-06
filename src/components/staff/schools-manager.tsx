"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, School, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
import {
  createSchoolAction,
  deleteSchoolAction,
  updateSchoolAction,
} from "@/actions/master.actions";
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
import type { EducationLevel, SchoolStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import { schoolSchema } from "@/lib/validations/master";

export interface SchoolItem {
  id: string;
  name: string;
  status: SchoolStatus;
  level: EducationLevel;
  address: string | null;
  maps: string | null;
  email: string | null;
  phoneNumber: string | null;
  website: string | null;
  linkRef: string | null;
}

interface SchoolFormState {
  name: string;
  status: SchoolStatus;
  level: EducationLevel;
  address: string;
  phoneNumber: string;
  email: string;
  website: string;
  maps: string;
  linkRef: string;
}

const EMPTY_FORM: SchoolFormState = {
  name: "",
  status: "PUBLIC",
  level: "SD",
  address: "",
  phoneNumber: "",
  email: "",
  website: "",
  maps: "",
  linkRef: "",
};

const STATUS_LABELS: Record<SchoolStatus, string> = {
  PUBLIC: "Negeri",
  PRIVATE: "Swasta",
};

interface SchoolsManagerProps {
  schools: SchoolItem[];
}

export function SchoolsManager({ schools }: SchoolsManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<"ALL" | EducationLevel>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | SchoolStatus>("ALL");

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SchoolFormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredSchools = schools.filter((school) => {
    const matchesSearch = school.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesLevel =
      levelFilter === "ALL" || school.level === levelFilter;
    const matchesStatus =
      statusFilter === "ALL" || school.status === statusFilter;
    return matchesSearch && matchesLevel && matchesStatus;
  });

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setIsFormOpen(true);
  }

  function openEditForm(school: SchoolItem) {
    setEditingId(school.id);
    setForm({
      name: school.name,
      status: school.status,
      level: school.level,
      address: school.address ?? "",
      phoneNumber: school.phoneNumber ?? "",
      email: school.email ?? "",
      website: school.website ?? "",
      maps: school.maps ?? "",
      linkRef: school.linkRef ?? "",
    });
    setError(null);
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = schoolSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Input tidak valid.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = editingId
        ? await updateSchoolAction(editingId, form)
        : await createSchoolAction(form);

      if (!result.success) {
        setError(result.error ?? "Gagal menyimpan data sekolah.");
        return;
      }

      closeForm();
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setIsSubmitting(true);
    try {
      const result = await deleteSchoolAction(id);
      if (!result.success) {
        setError(result.error ?? "Gagal menghapus sekolah.");
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Sekolah"
        description="Kelola data sekolah asal siswa untuk analisis potensi sekolah."
        action={
          <Button type="button" onClick={openCreateForm}>
            <Plus className="size-4" />
            Tambah Sekolah
          </Button>
        }
      />

      {error && !isFormOpen && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
        >
          {error}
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
              {editingId ? "Edit Sekolah" : "Tambah Sekolah Baru"}
            </DialogTitle>
            <DialogDescription>
              Lengkapi informasi sekolah di bawah ini.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                  <Label htmlFor="school-name">Nama Sekolah *</Label>
                  <Input
                    id="school-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: SDN 1 Contoh"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="school-status">Status *</Label>
                  <select
                    id="school-status"
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as SchoolStatus,
                      })
                    }
                    disabled={isSubmitting}
                    className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="PUBLIC">Negeri (PUBLIC)</option>
                    <option value="PRIVATE">Swasta (PRIVATE)</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="school-level">Jenjang *</Label>
                  <select
                    id="school-level"
                    value={form.level}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        level: e.target.value as EducationLevel,
                      })
                    }
                    disabled={isSubmitting}
                    className="flex h-9 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="SD">SD</option>
                    <option value="SMP">SMP</option>
                    <option value="SMA">SMA</option>
                  </select>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="school-address">Alamat</Label>
                  <Input
                    id="school-address"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Alamat lengkap sekolah"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="school-phone">Nomor Telepon</Label>
                  <Input
                    id="school-phone"
                    value={form.phoneNumber}
                    onChange={(e) =>
                      setForm({ ...form, phoneNumber: e.target.value })
                    }
                    placeholder="021-xxxxxxx / 08xxx"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="school-email">Email</Label>
                  <Input
                    id="school-email"
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="info@sekolah.sch.id"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="school-website">Website</Label>
                  <Input
                    id="school-website"
                    type="url"
                    value={form.website}
                    onChange={(e) =>
                      setForm({ ...form, website: e.target.value })
                    }
                    placeholder="https://sekolah.sch.id"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="school-maps">Google Maps</Label>
                  <Input
                    id="school-maps"
                    value={form.maps}
                    onChange={(e) => setForm({ ...form, maps: e.target.value })}
                    placeholder="Link atau koordinat Google Maps"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="school-linkref">Link Referensi</Label>
                  <Input
                    id="school-linkref"
                    type="url"
                    value={form.linkRef}
                    onChange={(e) =>
                      setForm({ ...form, linkRef: e.target.value })
                    }
                    placeholder="https://referensi.data.kemdikbud.go.id/..."
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <DialogFooter className="-mx-6 -mb-6 px-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isSubmitting}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Menyimpan..."
                    : editingId
                      ? "Simpan Perubahan"
                      : "Simpan Sekolah"}
                </Button>
              </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar Sekolah ({filteredSchools.length})</CardTitle>
              <CardDescription>
                Filter berdasarkan nama, jenjang, atau status sekolah.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama sekolah..."
                className="w-full sm:w-52"
              />
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "ALL" | SchoolStatus)
                }
                className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label="Filter status"
              >
                <option value="ALL">Semua Status</option>
                <option value="PUBLIC">Negeri</option>
                <option value="PRIVATE">Swasta</option>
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
          {filteredSchools.length === 0 ? (
            <EmptyState
              icon={School}
              title="Belum ada data sekolah yang sesuai"
              description="Tambahkan sekolah baru atau ubah kata kunci filter di atas."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="divide-y">
              {filteredSchools.map((school) => (
                <div
                  key={school.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{school.name}</p>
                      <LevelBadge level={school.level} />
                      <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                        {STATUS_LABELS[school.status]}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {[school.address, school.phoneNumber, school.email]
                        .filter(Boolean)
                        .join(" · ") || "Belum ada detail alamat/kontak."}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditForm(school)}
                      disabled={isSubmitting}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>

                    {confirmDeleteId === school.id ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(school.id)}
                          disabled={isSubmitting}
                        >
                          Ya, Hapus
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isSubmitting}
                        >
                          Batal
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => setConfirmDeleteId(school.id)}
                        disabled={isSubmitting}
                      >
                        <Trash2 className="size-3.5" />
                        Hapus
                      </Button>
                    )}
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
