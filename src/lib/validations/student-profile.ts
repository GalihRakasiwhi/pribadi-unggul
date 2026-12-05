import { z } from "zod";

function emptyToNull(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

const optionalTextSchema = z.preprocess(emptyToNull, z.string().nullable());

const optionalEmailSchema = z.preprocess(
  emptyToNull,
  z.string().email("Format email tidak valid.").nullable()
);

export const studentSelfProfileSchema = z.object({
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi."),
  email: optionalEmailSchema,
  phone: optionalTextSchema,
  address: optionalTextSchema,
  parentName: optionalTextSchema,
  parentPhone: optionalTextSchema,
  removeAvatar: z.boolean().default(false),
});

export type StudentSelfProfileInput = z.input<typeof studentSelfProfileSchema>;
