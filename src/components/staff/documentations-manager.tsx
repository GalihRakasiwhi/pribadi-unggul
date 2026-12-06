"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  ExternalLink,
  ImageIcon,
  Images,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  addDocumentationImagesAction,
  createDocumentationAction,
  deleteDocumentationAction,
  deleteDocumentationImageAction,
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
import {
  documentationSchema,
  MAX_DOCUMENTATION_FILES,
  validateDocumentationFiles,
} from "@/lib/validations/documentation";

export interface DocumentationImageItem {
  id: string;
  fileUrl: string;
  fileName: string;
  publicId: string | null;
}

export interface DocumentationItem {
  id: string;
  title: string;
  description: string | null;
  activityDate: string; // YYYY-MM-DD
  uploadedByName: string;
  images: DocumentationImageItem[];
}

interface PreviewFileItem {
  file: File;
  previewUrl: string;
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

function revokePreviews(items: PreviewFileItem[]) {
  for (const item of items) {
    URL.revokeObjectURL(item.previewUrl);
  }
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
  const createFileInputRef = useRef<HTMLInputElement | null>(null);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [activityDate, setActivityDate] = useState(todayDate);
  const [description, setDescription] = useState("");
  const [createPreviews, setCreatePreviews] = useState<PreviewFileItem[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // State Modal Detail Galeri per Kegiatan
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [addPreviews, setAddPreviews] = useState<PreviewFileItem[]>([]);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [isDetailBusy, setIsDetailBusy] = useState(false);
  const [confirmDeleteImageId, setConfirmDeleteImageId] = useState<
    string | null
  >(null);
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(
    null
  );

  const selectedDoc =
    documentations.find((doc) => doc.id === selectedDocId) ?? null;

  useEffect(() => {
    return () => {
      revokePreviews(createPreviews);
    };
  }, [createPreviews]);

  useEffect(() => {
    return () => {
      revokePreviews(addPreviews);
    };
  }, [addPreviews]);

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

  function resetCreateForm() {
    revokePreviews(createPreviews);
    setTitle("");
    setActivityDate(todayDate);
    setDescription("");
    setCreatePreviews([]);
    setFormError(null);
    if (createFileInputRef.current) {
      createFileInputRef.current.value = "";
    }
  }

  function resetAddImagesForm() {
    revokePreviews(addPreviews);
    setAddPreviews([]);
    setDetailError(null);
    if (addFileInputRef.current) {
      addFileInputRef.current.value = "";
    }
  }

  function handleCreateFilesChange(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }

    const incoming = Array.from(fileList);
    const mergedFiles = [...createPreviews.map((p) => p.file), ...incoming];
    const check = validateDocumentationFiles(mergedFiles);
    if (!check.success) {
      setFormError(check.error);
      if (createFileInputRef.current) {
        createFileInputRef.current.value = "";
      }
      return;
    }

    setFormError(null);
    const nextPreviews = incoming.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setCreatePreviews((prev) => [...prev, ...nextPreviews]);
    if (createFileInputRef.current) {
      createFileInputRef.current.value = "";
    }
  }

  function removeCreatePreview(index: number) {
    setCreatePreviews((prev) => {
      const target = prev[index];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, i) => i !== index);
    });
  }

  function handleAddFilesChange(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }

    const incoming = Array.from(fileList);
    const mergedFiles = [...addPreviews.map((p) => p.file), ...incoming];
    const check = validateDocumentationFiles(mergedFiles);
    if (!check.success) {
      setDetailError(check.error);
      if (addFileInputRef.current) {
        addFileInputRef.current.value = "";
      }
      return;
    }

    setDetailError(null);
    const nextPreviews = incoming.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setAddPreviews((prev) => [...prev, ...nextPreviews]);
    if (addFileInputRef.current) {
      addFileInputRef.current.value = "";
    }
  }

  function removeAddPreview(index: number) {
    setAddPreviews((prev) => {
      const target = prev[index];
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = documentationSchema.safeParse({
      title,
      description,
      activityDate,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Input tidak valid.");
      return;
    }

    const files = createPreviews.map((p) => p.file);
    const filesCheck = validateDocumentationFiles(files);
    if (!filesCheck.success) {
      setFormError(filesCheck.error);
      return;
    }

    const formData = new FormData();
    formData.set("title", parsed.data.title);
    formData.set("description", parsed.data.description ?? "");
    formData.set("activityDate", parsed.data.activityDate);
    for (const file of files) {
      formData.append("files", file);
    }

    setIsBusy(true);
    try {
      const result = await createDocumentationAction(formData);
      if (!result.success) {
        setFormError(result.error ?? "Gagal mengunggah dokumentasi.");
        return;
      }

      resetCreateForm();
      setIsFormOpen(false);
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleAddImagesSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedDoc) {
      return;
    }
    setDetailError(null);

    const files = addPreviews.map((p) => p.file);
    const filesCheck = validateDocumentationFiles(files);
    if (!filesCheck.success) {
      setDetailError(filesCheck.error);
      return;
    }

    const formData = new FormData();
    for (const file of files) {
      formData.append("files", file);
    }

    setIsDetailBusy(true);
    try {
      const result = await addDocumentationImagesAction(
        selectedDoc.id,
        formData
      );
      if (!result.success) {
        setDetailError(result.error ?? "Gagal menambahkan foto.");
        return;
      }

      resetAddImagesForm();
      router.refresh();
    } finally {
      setIsDetailBusy(false);
    }
  }

  async function handleDeleteImage(imageId: string) {
    setDetailError(null);
    setIsDetailBusy(true);
    try {
      const result = await deleteDocumentationImageAction(imageId);
      if (!result.success) {
        setDetailError(result.error ?? "Gagal menghapus foto.");
        return;
      }
      setConfirmDeleteImageId(null);
      router.refresh();
    } finally {
      setIsDetailBusy(false);
    }
  }

  async function handleDeleteDocumentation(documentationId: string) {
    setDetailError(null);
    setIsDetailBusy(true);
    try {
      const result = await deleteDocumentationAction(documentationId);
      if (!result.success) {
        setDetailError(result.error ?? "Gagal menghapus kegiatan.");
        return;
      }
      setConfirmDeleteDocId(null);
      setSelectedDocId(null);
      resetAddImagesForm();
      router.refresh();
    } finally {
      setIsDetailBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dokumentasi Kegiatan"
        description="Unggah banyak foto kegiatan sekaligus dan kelola galeri per kegiatan."
        action={
          <Button
            type="button"
            onClick={() => {
              resetCreateForm();
              setIsFormOpen(true);
            }}
          >
            <Plus className="size-4" />
            Unggah Dokumentasi
          </Button>
        }
      />

      {isFormOpen && (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Unggah Dokumentasi Kegiatan Baru</CardTitle>
              <CardDescription>
                Pilih hingga {MAX_DOCUMENTATION_FILES} foto sekaligus (JPEG,
                PNG, atau WebP, maks. 5 MB per foto).
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                resetCreateForm();
                setIsFormOpen(false);
              }}
              aria-label="Tutup form dokumentasi"
            >
              <X className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSubmit} className="space-y-4" noValidate>
              {formError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
                >
                  {formError}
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
                  <Label htmlFor="doc-files">
                    Foto Dokumentasi ({createPreviews.length} /{" "}
                    {MAX_DOCUMENTATION_FILES}) *
                  </Label>
                  <Input
                    ref={createFileInputRef}
                    id="doc-files"
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => handleCreateFilesChange(e.target.files)}
                    disabled={isBusy}
                  />
                </div>
              </div>

              {createPreviews.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Pratinjau Foto Terpilih ({createPreviews.length} foto)
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {createPreviews.map((item, idx) => (
                      <div
                        key={`${item.file.name}-${idx}`}
                        className="group relative overflow-hidden rounded-lg border bg-muted"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="aspect-square w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeCreatePreview(idx)}
                          disabled={isBusy}
                          className="absolute top-1.5 right-1.5 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                          aria-label={`Hapus ${item.file.name}`}
                        >
                          <X className="size-3.5" />
                        </button>
                        <p className="truncate bg-background/90 px-2 py-1 text-[11px]">
                          {item.file.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    resetCreateForm();
                    setIsFormOpen(false);
                  }}
                  disabled={isBusy}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isBusy}>
                  <Upload className="size-4" />
                  {isBusy
                    ? "Mengunggah..."
                    : `Simpan & Unggah (${createPreviews.length} foto)`}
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
                Galeri Kegiatan ({filteredDocs.length})
              </CardTitle>
              <CardDescription>
                Klik kartu kegiatan untuk melihat seluruh foto, menambah foto,
                atau menghapus dokumentasi.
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
            <EmptyState
              icon={Images}
              title="Belum ada dokumentasi kegiatan yang sesuai"
              description="Unggah dokumentasi baru atau ubah kata kunci pencarian."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDocs.map((doc) => {
                const coverImage = doc.images[0];
                const extraCount = doc.images.length - 1;

                return (
                  <Card
                    key={doc.id}
                    className="flex flex-col overflow-hidden transition-colors hover:border-foreground/25"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        resetAddImagesForm();
                        setConfirmDeleteDocId(null);
                        setConfirmDeleteImageId(null);
                      }}
                      className="relative aspect-video w-full bg-muted text-left"
                    >
                      {coverImage ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={coverImage.fileUrl}
                          alt={doc.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <ImageIcon className="size-8" />
                        </div>
                      )}

                      <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-xs font-medium text-white">
                        <Images className="size-3.5" />
                        {extraCount > 0
                          ? `+${extraCount} foto (${doc.images.length} total)`
                          : `${doc.images.length} foto`}
                      </span>
                    </button>

                    <CardHeader className="pb-2">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="size-3.5" />
                        {formatDisplayDate(doc.activityDate)}
                      </div>
                      <CardTitle className="text-base">{doc.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col justify-between gap-3">
                      <div className="space-y-1">
                        {doc.description && (
                          <p className="line-clamp-2 text-sm text-muted-foreground">
                            {doc.description}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Oleh:{" "}
                          <span className="text-foreground">
                            {doc.uploadedByName}
                          </span>
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => {
                          setSelectedDocId(doc.id);
                          resetAddImagesForm();
                          setConfirmDeleteDocId(null);
                          setConfirmDeleteImageId(null);
                        }}
                      >
                        <Images className="size-3.5" />
                        Lihat Galeri ({doc.images.length} Foto)
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Detail Galeri per Kegiatan */}
      {selectedDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Galeri ${selectedDoc.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <Card className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b">
              <div className="space-y-1">
                <CardTitle>{selectedDoc.title}</CardTitle>
                <CardDescription>
                  {formatDisplayDate(selectedDoc.activityDate)} &middot;{" "}
                  {selectedDoc.images.length} foto &middot; Diunggah oleh{" "}
                  {selectedDoc.uploadedByName}
                </CardDescription>
                {selectedDoc.description && (
                  <p className="pt-1 text-sm text-muted-foreground">
                    {selectedDoc.description}
                  </p>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setSelectedDocId(null);
                  resetAddImagesForm();
                }}
                aria-label="Tutup detail galeri"
              >
                <X className="size-4" />
              </Button>
            </CardHeader>

            <CardContent className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {detailError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
                >
                  {detailError}
                </div>
              )}

              {/* Form Tambah Foto ke Kegiatan Ini */}
              <form
                onSubmit={handleAddImagesSubmit}
                className="space-y-3 rounded-lg border bg-muted/20 p-3"
                noValidate
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex-1 space-y-1.5">
                    <Label htmlFor="add-more-files">
                      Tambah Foto ke Kegiatan Ini
                    </Label>
                    <Input
                      ref={addFileInputRef}
                      id="add-more-files"
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => handleAddFilesChange(e.target.files)}
                      disabled={isDetailBusy}
                    />
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isDetailBusy || addPreviews.length === 0}
                  >
                    <Upload className="size-3.5" />
                    {isDetailBusy
                      ? "Mengunggah..."
                      : `Tambah (${addPreviews.length} foto)`}
                  </Button>
                </div>

                {addPreviews.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {addPreviews.map((item, idx) => (
                      <div
                        key={`${item.file.name}-${idx}`}
                        className="relative overflow-hidden rounded border bg-muted"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="aspect-square w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeAddPreview(idx)}
                          disabled={isDetailBusy}
                          className="absolute top-1 right-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-black"
                          aria-label={`Batal ${item.file.name}`}
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              {/* Daftar Seluruh Foto Kegiatan */}
              {selectedDoc.images.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Belum ada foto pada kegiatan ini. Tambahkan foto melalui form
                  di atas.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {selectedDoc.images.map((img) => (
                    <div
                      key={img.id}
                      className="overflow-hidden rounded-lg border bg-background"
                    >
                      <div className="aspect-video bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.fileUrl}
                          alt={img.fileName}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 p-2">
                        <a
                          href={img.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-w-0 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <span className="truncate">{img.fileName}</span>
                          <ExternalLink className="size-3 shrink-0" />
                        </a>

                        {confirmDeleteImageId === img.id ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              onClick={() => handleDeleteImage(img.id)}
                              disabled={isDetailBusy}
                            >
                              Ya
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => setConfirmDeleteImageId(null)}
                              disabled={isDetailBusy}
                            >
                              Batal
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => setConfirmDeleteImageId(img.id)}
                            disabled={isDetailBusy}
                            aria-label={`Hapus foto ${img.fileName}`}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-4 py-3 sm:px-6">
              {confirmDeleteDocId === selectedDoc.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-destructive">
                    Hapus kegiatan beserta seluruh fotonya?
                  </span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteDocumentation(selectedDoc.id)}
                    disabled={isDetailBusy}
                  >
                    Ya, Hapus Semua
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDeleteDocId(null)}
                    disabled={isDetailBusy}
                  >
                    Batal
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmDeleteDocId(selectedDoc.id)}
                  disabled={isDetailBusy}
                >
                  <Trash2 className="size-3.5" />
                  Hapus Seluruh Kegiatan
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSelectedDocId(null);
                  resetAddImagesForm();
                }}
              >
                Tutup
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
