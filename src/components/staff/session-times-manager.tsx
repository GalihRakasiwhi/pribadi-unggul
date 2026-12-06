"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Clock, Pencil, Plus, Trash2, X } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import {
  createSessionTimeAction,
  deleteSessionTimeAction,
  updateSessionTimeAction,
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
import { sessionTimeSchema } from "@/lib/validations/master";

export interface SessionTimeItem {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
}

interface SessionTimesManagerProps {
  sessionTimes: SessionTimeItem[];
}

export function SessionTimesManager({
  sessionTimes,
}: SessionTimesManagerProps) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [startTime, setStartTime] = useState("15:00");
  const [endTime, setEndTime] = useState("16:30");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setLabel("");
    setStartTime("15:00");
    setEndTime("16:30");
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const parsed = sessionTimeSchema.safeParse({ label, startTime, endTime });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data slot sesi tidak valid.");
      return;
    }

    setIsBusy(true);
    try {
      const result = editingId
        ? await updateSessionTimeAction(editingId, parsed.data)
        : await createSessionTimeAction(parsed.data);

      if (!result.success) {
        setError(result.error ?? "Gagal menyimpan slot sesi.");
        return;
      }

      resetForm();
      router.refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setIsBusy(true);
    try {
      const result = await deleteSessionTimeAction(id);
      if (!result.success) {
        setError(result.error ?? "Gagal menghapus slot sesi.");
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
      <PageHeader
        title="Master Slot Waktu Sesi"
        description="Atur daftar slot waktu pertemuan untuk penjadwalan dinamis."
      />

      <Card>
        <CardHeader>
          <CardTitle>
            {editingId ? "Edit Slot Sesi" : "Tambah Slot Sesi"}
          </CardTitle>
          <CardDescription>
            Masukkan label sesi serta jam mulai dan jam selesai (format 24 jam).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/20 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive-soft-foreground"
              >
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="session-label">Label Sesi *</Label>
                <Input
                  id="session-label"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Contoh: Sesi 1 (15:00 - 16:30)"
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-start">Jam Mulai *</Label>
                <Input
                  id="session-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  disabled={isBusy}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-end">Jam Selesai *</Label>
                <Input
                  id="session-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  disabled={isBusy}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={isBusy}>
                <Plus className="size-4" />
                {editingId ? "Simpan Perubahan" : "Tambah Slot"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  disabled={isBusy}
                >
                  <X className="size-4" />
                  Batal
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Slot Waktu ({sessionTimes.length})</CardTitle>
          <CardDescription>
            Diurutkan berdasarkan jam mulai paling awal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sessionTimes.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Belum ada slot waktu sesi"
              description="Tambahkan slot waktu baru pada form di atas."
              className="border-0 bg-transparent py-8"
            />
          ) : (
            <div className="divide-y">
              {sessionTimes.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <Clock className="size-4 text-primary" />
                    <div>
                      <p className="font-medium">{slot.label}</p>
                      <p className="font-mono text-xs text-muted-foreground tabular-nums">
                        {slot.startTime} &ndash; {slot.endTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingId(slot.id);
                        setLabel(slot.label);
                        setStartTime(slot.startTime);
                        setEndTime(slot.endTime);
                        setError(null);
                      }}
                      disabled={isBusy}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>

                    {confirmDeleteId === slot.id ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDelete(slot.id)}
                          disabled={isBusy}
                        >
                          Ya, Hapus
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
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
                        size="sm"
                        onClick={() => setConfirmDeleteId(slot.id)}
                        disabled={isBusy}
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
