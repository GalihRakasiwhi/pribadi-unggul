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

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi."),
    newPassword: z.string().min(6, "Password baru minimal 6 karakter."),
    confirmPassword: z
      .string()
      .min(1, "Konfirmasi password baru wajib diisi."),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Konfirmasi password baru tidak cocok.",
        path: ["confirmPassword"],
      });
    }
    if (data.newPassword === data.currentPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Password baru tidak boleh sama dengan password saat ini.",
        path: ["newPassword"],
      });
    }
  });

export type ChangeOwnPasswordInput = z.input<typeof changeOwnPasswordSchema>;
