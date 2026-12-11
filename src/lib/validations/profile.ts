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

const optionalIdentifierSchema = z.preprocess(
  emptyToNull,
  z.string().max(64, "Identifier maksimal 64 karakter.").nullable()
);

export const selfProfileSchema = z.object({
  identifier: optionalIdentifierSchema.optional(),
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi."),
  email: optionalEmailSchema,
  phone: optionalTextSchema,
  address: optionalTextSchema,
  position: optionalTextSchema,
  notes: optionalTextSchema,
  bio: optionalTextSchema,
  removeAvatar: z.boolean().default(false),
});

export type SelfProfileInput = z.input<typeof selfProfileSchema>;
