"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Calendar, ExternalLink, Plus, Trash2, Upload, X } from "lucide-react";
import {
  createDocumentationAction,
  deleteDocumentationAction,
} from "@/actions/documentation.actions";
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
import { documentationSchema } from "@/lib/validations/documentation";
import { validateStorageFile } from "@/lib/validations/storage";

export interface DocumentationItem {
  id: string;
  title: string;
  description: string | null;
  activityDate: string; // YYYY-MM-DD
  fileUrl: string;
  fileName: string;
  uploadedByName: string;
}

function formatDisplayDate(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

interface DocumentationsManagerProps {
  documentations: DocumentationItem[];
  todayDate: string;
}

export function DocumentationsManager({
  documentations,
  todayDate,
}: DocumentationsManagerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [activityDate, setActivityDate] = useState(todayDate);
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const filteredDocs = documentations.filter((doc) => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return (
      doc.title.toLowerCase().includes(q) ||
      (doc.description?.toLowerCase().includes(q) ?? false)
    );
  });

  function resetForm() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setTitle("");
    setActivityDate(todayDate);
    setDescription("");
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleFileChange(file: File | null) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    const validation = validateStorageFile(file, "documentations");
    if (!validation.success) {
      setError(validation.error);
      setSelectedFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = documentationSchema.safeParse({
      title,
      description,
      activityDate,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Input tidak valid.");
      return;
    }

    if (!selectedFile) {
      setError("Pilih file foto dokumentasi terlebih dahulu.");
      return;
    }

    const fileCheck = validateStorageFile(selectedFile, "documentations");
    if (!fileCheck.success) {
      setError(fileCheck.error);
      return;
    }

    const formData = new FormData();
    formData.set("title", parsed.data.title);
    formData.set("description", parsed.data.description ?? "");
    formData.set("activityDate", parsed.data.activityDate);
    formData.set("file", selectedFile);

    setIsBusy(true);
    try {
      const result = await createDocumentationAction(formData);
      if (!result.success) {
        setError(result.error ?? "Gagal mengunggah dokumentasi.");
        return;
      }

      resetForm();
      setIsFormOpen(false);
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setIsBusy(true);
    try {
      const result = await deleteDocumentationAction(id);
      if (!result.success) {
        setError(result.error ?? "Gagal menghapus dokumentasi.");
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dokumentasi Kegiatan
          </h1>
          <p className="text-sm text-muted-foreground">
            Unggah dan kelola galeri foto dokumentasi kegiatan Bimbel Pribadi
            Unggul.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            resetForm();
            setIsFormOpen(true);
          }}
        >
          <Plus className="size-4" />
          Unggah Dokumentasi
        </Button>
      </div>

      {error && !isFormOpen && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {isFormOpen && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Unggah Dokumentasi Baru</CardTitle>
              <CardDescription>
                Mendukung foto JPEG, PNG, atau WebP (maksimal 5 MB).
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                resetForm();
                setIsFormOpen(false);
              }}
              aria-label="Tutup form dokumentasi"
            >
              <X className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="doc-title">Judul Kegiatan *</Label>
                  <Input
                    id="doc-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Tryout Akbar Persiapan UTBK"
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="doc-date">Tanggal Kegiatan *</Label>
                  <Input
                    id="doc-date"
                    type="date"
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    disabled={isBusy}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="doc-description">Deskripsi (Opsional)</Label>
                  <textarea
                    id="doc-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Catatan singkat mengenai kegiatan..."
                    disabled={isBusy}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="doc-file">Foto Dokumentasi *</Label>
                  <Input
                    ref={fileInputRef}
                    id="doc-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      handleFileChange(e.target.files?.[0] ?? null)
                    }
                    disabled={isBusy}
                  />
                </div>
              </div>

              {previewUrl && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Pratinjau Foto
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Pratinjau dokumentasi"
                    className="max-h-56 rounded-lg border object-cover"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetForm();
                    setIsFormOpen(false);
                  }}
                  disabled={isBusy}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isBusy}>
                  <Upload className="size-4" />
                  {isBusy ? "Mengunggah..." : "Simpan & Unggah"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>
                Galeri Dokumentasi ({filteredDocs.length})
              </CardTitle>
              <CardDescription>
                Diurutkan berdasarkan tanggal kegiatan terbaru.
              </CardDescription>
            </div>

            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau deskripsi..."
              className="w-full sm:w-64"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredDocs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Belum ada dokumentasi kegiatan yang sesuai.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDocs.map((doc) => (
                <Card key={doc.id} className="flex flex-col overflow-hidden">
                  <div className="relative aspect-video bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={doc.fileUrl}
                      alt={doc.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3.5" />
                        {formatDisplayDate(doc.activityDate)}
                      </span>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-foreground"
                      >
                        Buka
                        <ExternalLink className="size-3" />
                      </a>
                    </div>
                    <CardTitle className="text-base">{doc.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-3">
                    <div className="space-y-1">
                      {doc.description && (
                        <p className="line-clamp-3 text-sm text-muted-foreground">
                          {doc.description}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Diunggah oleh:{" "}
                        <span className="text-foreground">
                          {doc.uploadedByName}
                        </span>
                      </p>
                    </div>

                    <div className="flex justify-end border-t pt-2">
                      {confirmDeleteId === doc.id ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => handleDelete(doc.id)}
                            disabled={isBusy}
                          >
                            Ya, Hapus
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isBusy}
                          >
                            Batal
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => setConfirmDeleteId(doc.id)}
                          disabled={isBusy}
                        >
                          <Trash2 className="size-3" />
                          Hapus
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
