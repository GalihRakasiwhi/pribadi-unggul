"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, Trash2, Upload, User as UserIcon } from "lucide-react";
import { ChangePasswordCard } from "@/components/shared/change-password-card";
import { PageHeader } from "@/components/shared/page-header";
import { updateStudentSelfProfileAction } from "@/actions/student-profile.actions";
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
import { validateStorageFile } from "@/lib/validations/storage";
import { studentSelfProfileSchema } from "@/lib/validations/student-profile";

export interface StudentSelfProfileData {
  identifier: string;
  username: string | null;
  monthlyTarget: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  image: string | null;
  parentName: string | null;
  parentPhone: string | null;
}

interface StudentProfileFormProps {
  profile: StudentSelfProfileData;
}

export function StudentProfileForm({ profile }: StudentProfileFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [address, setAddress] = useState(profile.address ?? "");
  const [parentName, setParentName] = useState(profile.parentName ?? "");
  const [parentPhone, setParentPhone] = useState(profile.parentPhone ?? "");

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const displayedAvatarUrl =
    previewUrl ?? (removeAvatar ? null : profile.image);

  function handleFileChange(file: File | null) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    const check = validateStorageFile(file, "avatars");
    if (!check.success) {
      setErrorMsg(check.error);
      setSelectedFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setErrorMsg(null);
    setRemoveAvatar(false);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const parsed = studentSelfProfileSchema.safeParse({
      fullName,
      email,
      phone,
      address,
      parentName,
      parentPhone,
      removeAvatar,
    });

    if (!parsed.success) {
      setErrorMsg(
        parsed.error.issues[0]?.message ?? "Input profil tidak valid."
      );
      return;
    }

    if (selectedFile) {
      const fileCheck = validateStorageFile(selectedFile, "avatars");
      if (!fileCheck.success) {
        setErrorMsg(fileCheck.error);
        return;
      }
    }

    const formData = new FormData();
    formData.set("fullName", parsed.data.fullName);
    formData.set("email", parsed.data.email ?? "");
    formData.set("phone", parsed.data.phone ?? "");
    formData.set("address", parsed.data.address ?? "");
    formData.set("parentName", parsed.data.parentName ?? "");
    formData.set("parentPhone", parsed.data.parentPhone ?? "");
    formData.set("removeAvatar", String(parsed.data.removeAvatar));
    if (selectedFile) {
      formData.set("file", selectedFile);
    }

    setIsBusy(true);
    try {
      const result = await updateStudentSelfProfileAction(formData);
      if (!result.success) {
        setErrorMsg(result.error ?? "Gagal memperbarui profil.");
        return;
      }

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(null);
      setPreviewUrl(null);
      setRemoveAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setSuccessMsg("Profil Anda berhasil diperbarui.");
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Siswa"
        description="Perbarui data kontak, informasi orang tua/wali, dan foto profil Anda."
      />

      {/* Data Administratif Terkunci */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="size-4 text-muted-foreground" />
            Informasi Administratif (Terkunci)
          </CardTitle>
          <CardDescription>
            Data berikut dikelola oleh Admin/Staff dan tidak dapat diubah
            sendiri.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">
              Identifier / NIS
            </Label>
            <Input value={profile.identifier} disabled readOnly />
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Username</Label>
            <Input
              value={profile.username ?? "-"}
              disabled
              readOnly
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">
              Target Sesi Bulanan
            </Label>
            <Input
              value={`${profile.monthlyTarget} sesi / bulan`}
              disabled
              readOnly
            />
          </div>
        </CardContent>
      </Card>

      {/* Form Profil yang Dapat Diperbarui */}
      <Card>
        <CardHeader>
          <CardTitle>Data Pribadi &amp; Orang Tua / Wali</CardTitle>
          <CardDescription>
            Email bersifat opsional (boleh dikosongkan bila tidak memiliki
            email).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {errorMsg && (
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

            {/* Foto Profil */}
            <div className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted">
                {displayedAvatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={displayedAvatarUrl}
                    alt={fullName || "Foto profil"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserIcon className="size-8 text-muted-foreground" />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <Label htmlFor="avatar-file">
                  Foto Profil (JPEG, PNG, WebP, maks. 2 MB)
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    ref={fileInputRef}
                    id="avatar-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      handleFileChange(e.target.files?.[0] ?? null)
                    }
                    disabled={isBusy}
                    className="max-w-xs"
                  />
                  {displayedAvatarUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (previewUrl) {
                          URL.revokeObjectURL(previewUrl);
                        }
                        setSelectedFile(null);
                        setPreviewUrl(null);
                        setRemoveAvatar(true);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                      disabled={isBusy}
                    >
                      <Trash2 className="size-3.5 text-destructive" />
                      Hapus Foto
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="student-fullname">Nama Lengkap *</Label>
                <Input
                  id="student-fullname"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-email">Email (Opsional)</Label>
                <Input
                  id="student-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Kosongkan jika tidak ada"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-phone">Nomor HP Siswa</Label>
                <Input
                  id="student-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-parent-name">
                  Nama Orang Tua / Wali
                </Label>
                <Input
                  id="student-parent-name"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Nama orang tua / wali"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="student-parent-phone">
                  Nomor HP Orang Tua / Wali
                </Label>
                <Input
                  id="student-parent-phone"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="student-address">Alamat</Label>
                <textarea
                  id="student-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Alamat tempat tinggal"
                  disabled={isBusy}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isBusy}>
                {selectedFile ? (
                  <Upload className="size-4" />
                ) : (
                  <Check className="size-4" />
                )}
                {isBusy ? "Menyimpan..." : "Simpan Profil"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <ChangePasswordCard />
    </div>
  );
}
