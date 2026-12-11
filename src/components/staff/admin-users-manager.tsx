"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MoreHorizontal,
  Plus,
  Power,
  RotateCcw,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  adminResetUserPasswordToTodayAction,
  adminUpdateUserPasswordAction,
  createStaffUserAction,
  deleteStaffUserAction,
  toggleStaffAssistPermissionAction,
  toggleStaffTeacherRolePermissionAction,
  toggleStaffUserStatusAction,
  updateUserIdentifierAction,
  updateUserRolesAction,
} from "@/actions/admin-user.actions";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Gender, Role } from "@/generated/prisma/enums";
import { ROLE_LABELS } from "@/lib/role-routes";
import {
  adminUpdateUserPasswordSchema,
  createStaffUserSchema,
  updateUserIdentifierSchema,
  updateUserRolesSchema,
} from "@/lib/validations/admin-user";

export interface AdminUserListItem {
  id: string;
  identifier: string;
  email: string | null;
  username: string | null;
  fullName: string;
  gender: Gender;
  phone: string | null;
  roles: Role[];
  isActive: boolean;
  position: string | null;
  canAssistSessionInput: boolean;
  canManageTeacherStaffRole: boolean;
  historicalCount: number;
  pendingTeacherSchedulesCount: number;
}

const ALL_ROLES: Role[] = ["STAFF", "ADMIN", "TEACHER", "STUDENT"];

interface CreateUserFormState {
  fullName: string;
  gender: Gender;
  password: string;
  email: string;
  username: string;
  phone: string;
  address: string;
  position: string;
  notes: string;
  canAssistSessionInput: boolean;
  canManageTeacherStaffRole: boolean;
  roles: Role[];
}

const EMPTY_CREATE_FORM: CreateUserFormState = {
  fullName: "",
  gender: "MALE",
  password: "",
  email: "",
  username: "",
  phone: "",
  address: "",
  position: "",
  notes: "",
  canAssistSessionInput: false,
  canManageTeacherStaffRole: false,
  roles: ["STAFF"],
};

interface AdminUsersManagerProps {
  currentAdminId: string;
  users: AdminUserListItem[];
}

export function AdminUsersManager({
  currentAdminId,
  users,
}: AdminUsersManagerProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  // Form Tambah User/Staff
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateUserFormState>(EMPTY_CREATE_FORM);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Inline Ubah Role, Identifier, Password, Reset, & Konfirmasi Hapus
  const [editingRolesUserId, setEditingRolesUserId] = useState<string | null>(
    null
  );
  const [draftRoles, setDraftRoles] = useState<Role[]>([]);
  const [editingIdentifierUserId, setEditingIdentifierUserId] = useState<
    string | null
  >(null);
  const [draftIdentifier, setDraftIdentifier] = useState("");
  const [editingPasswordUserId, setEditingPasswordUserId] = useState<
    string | null
  >(null);
  const [draftNewPassword, setDraftNewPassword] = useState("");
  const [showDraftPassword, setShowDraftPassword] = useState(false);
  const [confirmResetPasswordUserId, setConfirmResetPasswordUserId] = useState<
    string | null
  >(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(
    null
  );

  const filteredUsers = users.filter((u) => {
    const matchesRole = roleFilter === "ALL" || u.roles.includes(roleFilter);
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && u.isActive) ||
      (statusFilter === "INACTIVE" && !u.isActive);

    const q = search.trim().toLowerCase();
    if (!q) {
      return matchesRole && matchesStatus;
    }

    const matchesText =
      u.fullName.toLowerCase().includes(q) ||
      u.identifier.toLowerCase().includes(q) ||
      (u.email?.toLowerCase().includes(q) ?? false);

    return matchesRole && matchesStatus && matchesText;
  });

  function toggleRoleInList(list: Role[], role: Role): Role[] {
    return list.includes(role)
      ? list.filter((r) => r !== role)
      : [...list, role];
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = createStaffUserSchema.safeParse(form);
    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Input akun tidak valid."
      );
      return;
    }

    setIsBusy(true);
    try {
      const result = await createStaffUserAction(form);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal membuat akun baru.");
        return;
      }

      setForm(EMPTY_CREATE_FORM);
      setIsCreateOpen(false);
      setSuccessMsg(
        result.generatedIdentifier
          ? `Akun pengguna baru berhasil dibuat dengan identifier ${result.generatedIdentifier}.`
          : "Akun pengguna baru berhasil dibuat."
      );
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSaveRoles(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = updateUserRolesSchema.safeParse({
      userId,
      roles: draftRoles,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Pilihan role tidak valid.");
      return;
    }

    setIsBusy(true);
    try {
      const result = await updateUserRolesAction(parsed.data);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal memperbarui role.");
        return;
      }

      setEditingRolesUserId(null);
      setSuccessMsg("Role akun berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSaveIdentifier(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = updateUserIdentifierSchema.safeParse({
      userId,
      identifier: draftIdentifier,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Identifier tidak valid."
      );
      return;
    }

    setIsBusy(true);
    try {
      const result = await updateUserIdentifierAction(parsed.data);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal memperbarui identifier.");
        return;
      }

      setEditingIdentifierUserId(null);
      setSuccessMsg("Identifier akun berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleToggleStatus(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await toggleStaffUserStatusAction(userId);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal mengubah status akun.");
        return;
      }
      setSuccessMsg("Status akun berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleToggleAssistPermission(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await toggleStaffAssistPermissionAction(userId);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal mengubah izin bantu input.");
        return;
      }
      setSuccessMsg("Izin bantuan input absensi & materi berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleToggleTeacherRolePermission(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await toggleStaffTeacherRolePermissionAction(userId);
      if (!result.success) {
        setErrorMsg(
          result.error ?? "Gagal mengubah izin kelola role STAFF guru."
        );
        return;
      }
      setSuccessMsg("Izin kelola role STAFF pada akun guru berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDeleteUser(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await deleteStaffUserAction(userId);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal menghapus akun.");
        setConfirmDeleteUserId(null);
        return;
      }
      setConfirmDeleteUserId(null);
      setSuccessMsg("Akun berhasil dihapus permanen.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleSaveUserPassword(userId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = adminUpdateUserPasswordSchema.safeParse({
      userId,
      newPassword: draftNewPassword,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Input password tidak valid."
      );
      return;
    }

    setIsBusy(true);
    try {
      const result = await adminUpdateUserPasswordAction(parsed.data);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal mengganti password akun.");
        return;
      }

      setEditingPasswordUserId(null);
      setDraftNewPassword("");
      setShowDraftPassword(false);
      setSuccessMsg("Password akun pengguna berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleResetUserPassword(userId: string, fullName: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsBusy(true);
    try {
      const result = await adminResetUserPasswordToTodayAction(userId);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal mereset password akun.");
        setConfirmResetPasswordUserId(null);
        return;
      }

      setConfirmResetPasswordUserId(null);
      setSuccessMsg(
        result.temporaryPassword
          ? `Password akun ${fullName} berhasil direset menjadi ${result.temporaryPassword} (tanggal hari ini). Mohon informasikan kepada pengguna untuk segera mengganti password setelah login.`
          : `Password akun ${fullName} berhasil direset ke tanggal hari ini.`
      );
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Staff & Role Pengguna"
        description="Khusus ADMIN: tambah akun Staff/multi-role, ubah hak akses role, nonaktifkan, atau hapus akun yang belum memiliki riwayat data."
        action={
          <Button
            type="button"
            onClick={() => {
              setForm(EMPTY_CREATE_FORM);
              setErrorMsg(null);
              setSuccessMsg(null);
              setIsCreateOpen(true);
            }}
          >
            <Plus className="size-4" />
            Tambah Staff / User
          </Button>
        }
      />

      {errorMsg && !isCreateOpen && (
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

      <Dialog
        open={isCreateOpen}
        onOpenChange={(open) => {
          if (!open) {
            setIsCreateOpen(false);
            setErrorMsg(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              Tambah Akun Staff / User Baru
            </DialogTitle>
            <DialogDescription>
              Pilih role secara eksplisit (misalnya Staff saja, atau multi-role
              Staff + Guru).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-5" noValidate>
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
                >
                  {errorMsg}
                </div>
              )}

              <div className="rounded-lg border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  Identifier Otomatis:
                </span>{" "}
                Sistem membuat identifier sesuai prioritas role (ADMIN:{" "}
                <code>A-001</code>, Guru: <code>G-0001</code>, Staff:{" "}
                <code>St-0001</code>, Siswa: <code>S-0001</code>).
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="admin-user-fullname">Nama Lengkap *</Label>
                  <Input
                    id="admin-user-fullname"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    placeholder="Nama lengkap"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-user-gender">Jenis Kelamin *</Label>
                  <select
                    id="admin-user-gender"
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
                  <Label htmlFor="admin-user-password">Password Awal *</Label>
                  <Input
                    id="admin-user-password"
                    type="password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    placeholder="Minimal 6 karakter"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-user-email">Email (Opsional)</Label>
                  <Input
                    id="admin-user-email"
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="staff@pribadiunggul.id"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-user-username">
                    Username (Opsional)
                  </Label>
                  <Input
                    id="admin-user-username"
                    value={form.username}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value })
                    }
                    placeholder="Username login"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-user-phone">Nomor HP</Label>
                  <Input
                    id="admin-user-phone"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="08xxxxxxxxxx"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-user-position">
                    Jabatan Staff (Opsional)
                  </Label>
                  <Input
                    id="admin-user-position"
                    value={form.position}
                    onChange={(e) =>
                      setForm({ ...form, position: e.target.value })
                    }
                    placeholder="Contoh: Admin Operasional"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="admin-user-notes">Catatan Staff</Label>
                  <Input
                    id="admin-user-notes"
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder="Catatan singkat"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="admin-user-address">Alamat</Label>
                  <Input
                    id="admin-user-address"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    placeholder="Alamat tempat tinggal"
                    disabled={isBusy}
                  />
                </div>
              </div>

              <div className="space-y-2 rounded-lg border p-3">
                <p className="text-sm font-medium">
                  Pilih Role Akun (Minimal 1) *
                </p>
                <div className="flex flex-wrap gap-4">
                  {ALL_ROLES.map((role) => (
                    <label
                      key={role}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={form.roles.includes(role)}
                        onChange={() =>
                          setForm({
                            ...form,
                            roles: toggleRoleInList(form.roles, role),
                          })
                        }
                        disabled={isBusy}
                        className="size-4 rounded border-input"
                      />
                      <span>{ROLE_LABELS[role]}</span>
                    </label>
                  ))}
                </div>
              </div>

              {(form.roles.includes("STAFF") || form.roles.includes("ADMIN")) && (
                <div className="space-y-2.5 rounded-lg border p-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.canAssistSessionInput}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          canAssistSessionInput: e.target.checked,
                        })
                      }
                      disabled={isBusy}
                      className="size-4 rounded border-input"
                    />
                    <span>
                      Izinkan bantu input absensi &amp; materi jadwal (khusus
                      Staff terpilih)
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.canManageTeacherStaffRole}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          canManageTeacherStaffRole: e.target.checked,
                        })
                      }
                      disabled={isBusy}
                      className="size-4 rounded border-input"
                    />
                    <span>
                      Izinkan kelola role STAFF pada akun Guru (khusus Staff
                      terpilih)
                    </span>
                  </label>
                </div>
              )}

              <DialogFooter className="-mx-6 -mb-6 px-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsCreateOpen(false);
                    setErrorMsg(null);
                  }}
                  disabled={isBusy}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isBusy}>
                  {isBusy ? "Menyimpan..." : "Simpan Akun"}
                </Button>
              </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Daftar Pengguna ({filteredUsers.length})</CardTitle>
              <CardDescription>
                Filter berdasarkan role atau status akun.
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              <Input
                type="search"
                name="user-list-search"
                autoComplete="off"
                spellCheck={false}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, ID, atau email..."
                className="w-full sm:w-52"
              />
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as "ALL" | Role)
                }
                aria-label="Filter role"
                className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <option value="ALL">Semua Role</option>
                {ALL_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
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
        </CardHeader>
        <CardContent>
          {filteredUsers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Tidak ada pengguna yang sesuai"
              description="Ubah kata kunci pencarian atau filter role/status di atas."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="divide-y">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentAdminId;
                const isEditingRoles = editingRolesUserId === u.id;
                const isEditingIdentifier = editingIdentifierUserId === u.id;
                const isEditingPassword = editingPasswordUserId === u.id;
                const isConfirmingResetPassword =
                  confirmResetPasswordUserId === u.id;
                const isConfirmingDelete = confirmDeleteUserId === u.id;
                const hasPendingTeacherSchedules =
                  u.isActive && u.pendingTeacherSchedulesCount > 0;

                return (
                  <div key={u.id} className="space-y-3 py-3.5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">
                            {u.fullName}
                            {isSelf && (
                              <span className="ml-1.5 text-xs text-muted-foreground">
                                (Anda)
                              </span>
                            )}
                          </p>
                          <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-medium">
                            {u.identifier}
                          </span>
                          <StatusBadge
                            status={u.isActive ? "aktif" : "nonaktif"}
                          />
                          {u.roles.map((role) => (
                            <span
                              key={role}
                              className="rounded-md border px-1.5 py-0.5 text-[11px] font-medium"
                            >
                              {ROLE_LABELS[role]}
                            </span>
                          ))}
                          {u.roles.includes("STAFF") &&
                            !u.roles.includes("ADMIN") &&
                            u.canAssistSessionInput && (
                              <span className="rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary-soft-foreground">
                                Izin Input Absensi/Materi
                              </span>
                            )}
                          {u.roles.includes("STAFF") &&
                            !u.roles.includes("ADMIN") &&
                            u.canManageTeacherStaffRole && (
                              <span className="rounded-md border border-brand-teal/20 bg-brand-teal-soft px-2 py-0.5 text-[11px] font-medium text-brand-teal-soft-foreground">
                                Izin Role Staff Guru
                              </span>
                            )}
                          {u.pendingTeacherSchedulesCount > 0 && (
                            <span className="rounded-md border border-brand-orange/25 bg-brand-orange-soft px-2 py-0.5 text-[11px] font-medium text-brand-orange-soft-foreground tabular-nums">
                              {u.pendingTeacherSchedulesCount} jadwal guru belum
                              terlaksana
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-muted-foreground">
                          {[
                            u.position,
                            u.email,
                            u.username ? `@${u.username}` : null,
                            u.phone,
                          ]
                            .filter(Boolean)
                            .join(" · ") || "Tanpa detail tambahan"}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {u.historicalCount > 0
                            ? `Memiliki ${u.historicalCount} riwayat data operasional (gunakan Nonaktifkan untuk menjaga histori)`
                            : "Belum memiliki riwayat data operasional"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 lg:justify-end">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteUser(u.id)}
                              disabled={isBusy}
                            >
                              Ya, Hapus
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmDeleteUserId(null)}
                              disabled={isBusy}
                            >
                              Batal
                            </Button>
                          </div>
                        ) : isConfirmingResetPassword ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="default"
                              size="sm"
                              onClick={() =>
                                handleResetUserPassword(u.id, u.fullName)
                              }
                              disabled={isBusy}
                            >
                              Ya, Reset ke Tanggal Hari Ini
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setConfirmResetPasswordUserId(null)
                              }
                              disabled={isBusy}
                            >
                              Batal
                            </Button>
                          </div>
                        ) : (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (isEditingRoles) {
                                  setEditingRolesUserId(null);
                                } else {
                                  setEditingRolesUserId(u.id);
                                  setDraftRoles(u.roles);
                                  setErrorMsg(null);
                                  setSuccessMsg(null);
                                }
                              }}
                              disabled={isBusy}
                            >
                              <Shield className="size-3.5" />
                              Ubah Role
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="icon-sm"
                                    aria-label={`Aksi lainnya untuk ${u.fullName}`}
                                    disabled={isBusy}
                                  />
                                }
                              >
                                <MoreHorizontal className="size-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuItem
                                  onClick={() => {
                                    if (isEditingIdentifier) {
                                      setEditingIdentifierUserId(null);
                                    } else {
                                      setEditingIdentifierUserId(u.id);
                                      setDraftIdentifier(u.identifier);
                                      setErrorMsg(null);
                                      setSuccessMsg(null);
                                    }
                                  }}
                                >
                                  <KeyRound className="size-4" />
                                  <span>Ubah Identifier</span>
                                </DropdownMenuItem>

                                {u.roles.includes("STAFF") &&
                                  !u.roles.includes("ADMIN") && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        onClick={() =>
                                          handleToggleAssistPermission(u.id)
                                        }
                                      >
                                        <span>
                                          {u.canAssistSessionInput
                                            ? "Cabut Izin Absensi/Materi"
                                            : "Izinkan Absensi/Materi"}
                                        </span>
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() =>
                                          handleToggleTeacherRolePermission(u.id)
                                        }
                                      >
                                        <span>
                                          {u.canManageTeacherStaffRole
                                            ? "Cabut Izin Role Staff Guru"
                                            : "Izinkan Role Staff Guru"}
                                        </span>
                                      </DropdownMenuItem>
                                    </>
                                  )}

                                {!isSelf && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => {
                                        if (isEditingPassword) {
                                          setEditingPasswordUserId(null);
                                          setDraftNewPassword("");
                                          setShowDraftPassword(false);
                                        } else {
                                          setEditingPasswordUserId(u.id);
                                          setDraftNewPassword("");
                                          setShowDraftPassword(false);
                                          setConfirmResetPasswordUserId(null);
                                          setErrorMsg(null);
                                          setSuccessMsg(null);
                                        }
                                      }}
                                    >
                                      <Lock className="size-4" />
                                      <span>Ganti Password</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setConfirmResetPasswordUserId(u.id);
                                        setEditingPasswordUserId(null);
                                        setErrorMsg(null);
                                        setSuccessMsg(null);
                                      }}
                                    >
                                      <RotateCcw className="size-4" />
                                      <span>Reset Password</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      disabled={
                                        isBusy || hasPendingTeacherSchedules
                                      }
                                      onClick={() => handleToggleStatus(u.id)}
                                    >
                                      <Power className="size-4" />
                                      <span>
                                        {u.isActive
                                          ? "Nonaktifkan Akun"
                                          : "Aktifkan Akun"}
                                      </span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      variant="destructive"
                                      disabled={
                                        isBusy || u.historicalCount > 0
                                      }
                                      onClick={() =>
                                        setConfirmDeleteUserId(u.id)
                                      }
                                    >
                                      <Trash2 className="size-4" />
                                      <span>Hapus Akun</span>
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditingPassword && (
                      <form
                        autoComplete="off"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleSaveUserPassword(u.id);
                        }}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2.5"
                      >
                        <div className="flex flex-1 flex-wrap items-center gap-3">
                          <Label
                            htmlFor={`edit-password-${u.id}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            Password Baru:
                          </Label>
                          <div className="relative w-full max-w-xs">
                            <Input
                              id={`edit-password-${u.id}`}
                              name={`new-password-${u.id}`}
                              type={showDraftPassword ? "text" : "password"}
                              autoComplete="new-password"
                              value={draftNewPassword}
                              onChange={(e) =>
                                setDraftNewPassword(e.target.value)
                              }
                              disabled={isBusy}
                              className="h-8 pr-9"
                              placeholder="Minimal 6 karakter"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowDraftPassword((prev) => !prev)
                              }
                              disabled={isBusy}
                              aria-label={
                                showDraftPassword
                                  ? "Sembunyikan password"
                                  : "Tampilkan password"
                              }
                              className="absolute top-1/2 right-1.5 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              {showDraftPassword ? (
                                <EyeOff className="size-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="size-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setEditingPasswordUserId(null);
                              setDraftNewPassword("");
                              setShowDraftPassword(false);
                            }}
                            disabled={isBusy}
                          >
                            Batal
                          </Button>
                          <Button type="submit" size="xs" disabled={isBusy}>
                            Simpan Password
                          </Button>
                        </div>
                      </form>
                    )}

                    {isEditingIdentifier && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2.5">
                        <div className="flex flex-1 flex-wrap items-center gap-3">
                          <Label
                            htmlFor={`edit-identifier-${u.id}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            Identifier Baru:
                          </Label>
                          <Input
                            id={`edit-identifier-${u.id}`}
                            value={draftIdentifier}
                            onChange={(e) => setDraftIdentifier(e.target.value)}
                            disabled={isBusy}
                            className="h-8 max-w-xs"
                            placeholder="Contoh: STAFF-001"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setEditingIdentifierUserId(null)}
                            disabled={isBusy}
                          >
                            Batal
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => handleSaveIdentifier(u.id)}
                            disabled={isBusy}
                          >
                            Simpan Identifier
                          </Button>
                        </div>
                      </div>
                    )}

                    {isEditingRoles && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="text-xs font-medium text-muted-foreground">
                            Pilih Role:
                          </span>
                          {ALL_ROLES.map((role) => (
                            <label
                              key={role}
                              className="flex cursor-pointer items-center gap-1.5 text-sm"
                            >
                              <input
                                type="checkbox"
                                checked={draftRoles.includes(role)}
                                onChange={() =>
                                  setDraftRoles((prev) =>
                                    toggleRoleInList(prev, role)
                                  )
                                }
                                disabled={isBusy}
                                className="size-4 rounded border-input"
                              />
                              <span>{ROLE_LABELS[role]}</span>
                            </label>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setEditingRolesUserId(null)}
                            disabled={isBusy}
                          >
                            Batal
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => handleSaveRoles(u.id)}
                            disabled={isBusy}
                          >
                            Simpan Role
                          </Button>
                        </div>
                      </div>
                    )}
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
