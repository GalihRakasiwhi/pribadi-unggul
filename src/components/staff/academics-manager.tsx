"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, GraduationCap, Pencil, Plus, Trash2, X } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { LevelBadge } from "@/components/shared/level-badge";
import { PageHeader } from "@/components/shared/page-header";
import {
  createGradeLevelAction,
  createSubjectAction,
  deleteGradeLevelAction,
  deleteSubjectAction,
  updateGradeLevelAction,
  updateSubjectAction,
} from "@/actions/master.actions";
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
import type { EducationLevel } from "@/generated/prisma/enums";
import { gradeLevelSchema, subjectSchema } from "@/lib/validations/master";

export interface SubjectItem {
  id: string;
  name: string;
}

export interface GradeLevelItem {
  id: string;
  name: string;
  level: EducationLevel;
}

interface AcademicsManagerProps {
  subjects: SubjectItem[];
  gradeLevels: GradeLevelItem[];
}

export function AcademicsManager({
  subjects,
  gradeLevels,
}: AcademicsManagerProps) {
  const router = useRouter();

  // State Mata Pelajaran
  const [subjectName, setSubjectName] = useState("");
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [isSubjectBusy, setIsSubjectBusy] = useState(false);
  const [confirmDeleteSubjectId, setConfirmDeleteSubjectId] = useState<
    string | null
  >(null);

  // State Tingkatan Kelas
  const [gradeName, setGradeName] = useState("");
  const [gradeLevel, setGradeLevel] = useState<EducationLevel>("SD");
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [isGradeBusy, setIsGradeBusy] = useState(false);
  const [confirmDeleteGradeId, setConfirmDeleteGradeId] = useState<
    string | null
  >(null);

  async function handleSubjectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubjectError(null);

    const parsed = subjectSchema.safeParse({ name: subjectName });
    if (!parsed.success) {
      setSubjectError(
        parsed.error.issues[0]?.message ?? "Nama mata pelajaran tidak valid."
      );
      return;
    }

    setIsSubjectBusy(true);
    try {
      const result = editingSubjectId
        ? await updateSubjectAction(editingSubjectId, parsed.data)
        : await createSubjectAction(parsed.data);

      if (!result.success) {
        setSubjectError(result.error ?? "Gagal menyimpan mata pelajaran.");
        return;
      }

      setSubjectName("");
      setEditingSubjectId(null);
      router.refresh();
    } finally {
      setIsSubjectBusy(false);
    }
  }

  async function handleDeleteSubject(id: string) {
    setSubjectError(null);
    setIsSubjectBusy(true);
    try {
      const result = await deleteSubjectAction(id);
      if (!result.success) {
        setSubjectError(result.error ?? "Gagal menghapus mata pelajaran.");
        return;
      }
      setConfirmDeleteSubjectId(null);
      router.refresh();
    } finally {
      setIsSubjectBusy(false);
    }
  }

  async function handleGradeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGradeError(null);

    const parsed = gradeLevelSchema.safeParse({
      name: gradeName,
      level: gradeLevel,
    });
    if (!parsed.success) {
      setGradeError(
        parsed.error.issues[0]?.message ?? "Data tingkatan kelas tidak valid."
      );
      return;
    }

    setIsGradeBusy(true);
    try {
      const result = editingGradeId
        ? await updateGradeLevelAction(editingGradeId, parsed.data)
        : await createGradeLevelAction(parsed.data);

      if (!result.success) {
        setGradeError(result.error ?? "Gagal menyimpan tingkatan kelas.");
        return;
      }

      setGradeName("");
      setGradeLevel("SD");
      setEditingGradeId(null);
      router.refresh();
    } finally {
      setIsGradeBusy(false);
    }
  }

  async function handleDeleteGrade(id: string) {
    setGradeError(null);
    setIsGradeBusy(true);
    try {
      const result = await deleteGradeLevelAction(id);
      if (!result.success) {
        setGradeError(result.error ?? "Gagal menghapus tingkatan kelas.");
        return;
      }
      setConfirmDeleteGradeId(null);
      router.refresh();
    } finally {
      setIsGradeBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Master Mapel & Jenjang"
        description="Kelola daftar mata pelajaran dan tingkatan kelas (SD, SMP, SMA)."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Section Mata Pelajaran */}
        <Card>
          <CardHeader>
            <CardTitle>Mata Pelajaran ({subjects.length})</CardTitle>
            <CardDescription>
              Contoh: Matematika, Fisika, Bahasa Inggris.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleSubjectSubmit}
              className="flex flex-col gap-2 sm:flex-row"
              noValidate
            >
              <div className="flex-1">
                <Label htmlFor="subject-name" className="sr-only">
                  Nama Mata Pelajaran
                </Label>
                <Input
                  id="subject-name"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="Nama mata pelajaran..."
                  disabled={isSubjectBusy}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={isSubjectBusy}>
                  <Plus className="size-4" />
                  {editingSubjectId ? "Simpan" : "Tambah"}
                </Button>
                {editingSubjectId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setEditingSubjectId(null);
                      setSubjectName("");
                      setSubjectError(null);
                    }}
                    aria-label="Batal edit mata pelajaran"
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            </form>

            {subjectError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
              >
                {subjectError}
              </div>
            )}

            {subjects.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Belum ada mata pelajaran"
                description="Tambahkan mata pelajaran pertama melalui form di atas."
                className="border-0 bg-transparent py-6"
              />
            ) : (
              <div className="divide-y">
                {subjects.map((subject) => (
                  <div
                    key={subject.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <span className="text-sm font-medium">{subject.name}</span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setEditingSubjectId(subject.id);
                          setSubjectName(subject.name);
                          setSubjectError(null);
                        }}
                        disabled={isSubjectBusy}
                      >
                        <Pencil className="size-3" />
                        Edit
                      </Button>

                      {confirmDeleteSubjectId === subject.id ? (
                        <>
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => handleDeleteSubject(subject.id)}
                            disabled={isSubjectBusy}
                          >
                            Ya
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setConfirmDeleteSubjectId(null)}
                            disabled={isSubjectBusy}
                          >
                            Batal
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => setConfirmDeleteSubjectId(subject.id)}
                          disabled={isSubjectBusy}
                        >
                          <Trash2 className="size-3" />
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

        {/* Section Tingkatan Kelas */}
        <Card>
          <CardHeader>
            <CardTitle>Tingkatan Kelas ({gradeLevels.length})</CardTitle>
            <CardDescription>
              Contoh: Kelas 6 SD, Kelas 9 SMP, Kelas 12 SMA.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={handleGradeSubmit}
              className="flex flex-col gap-2 sm:flex-row"
              noValidate
            >
              <div className="flex-1">
                <Label htmlFor="grade-name" className="sr-only">
                  Nama Tingkatan Kelas
                </Label>
                <Input
                  id="grade-name"
                  value={gradeName}
                  onChange={(e) => setGradeName(e.target.value)}
                  placeholder="Contoh: Kelas 7 SMP"
                  disabled={isGradeBusy}
                />
              </div>
              <select
                value={gradeLevel}
                onChange={(e) =>
                  setGradeLevel(e.target.value as EducationLevel)
                }
                disabled={isGradeBusy}
                aria-label="Jenjang pendidikan"
                className="flex h-9 rounded-lg border border-input bg-card px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
              </select>
              <div className="flex gap-2">
                <Button type="submit" disabled={isGradeBusy}>
                  <Plus className="size-4" />
                  {editingGradeId ? "Simpan" : "Tambah"}
                </Button>
                {editingGradeId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      setEditingGradeId(null);
                      setGradeName("");
                      setGradeLevel("SD");
                      setGradeError(null);
                    }}
                    aria-label="Batal edit tingkatan kelas"
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            </form>

            {gradeError && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
              >
                {gradeError}
              </div>
            )}

            {gradeLevels.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="Belum ada tingkatan kelas"
                description="Tambahkan tingkatan kelas untuk jenjang SD, SMP, atau SMA."
                className="border-0 bg-transparent py-6"
              />
            ) : (
              <div className="divide-y">
                {gradeLevels.map((grade) => (
                  <div
                    key={grade.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{grade.name}</span>
                      <LevelBadge level={grade.level} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setEditingGradeId(grade.id);
                          setGradeName(grade.name);
                          setGradeLevel(grade.level);
                          setGradeError(null);
                        }}
                        disabled={isGradeBusy}
                      >
                        <Pencil className="size-3" />
                        Edit
                      </Button>

                      {confirmDeleteGradeId === grade.id ? (
                        <>
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            onClick={() => handleDeleteGrade(grade.id)}
                            disabled={isGradeBusy}
                          >
                            Ya
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setConfirmDeleteGradeId(null)}
                            disabled={isGradeBusy}
                          >
                            Batal
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          size="xs"
                          onClick={() => setConfirmDeleteGradeId(grade.id)}
                          disabled={isGradeBusy}
                        >
                          <Trash2 className="size-3" />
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
    </div>
  );
}
