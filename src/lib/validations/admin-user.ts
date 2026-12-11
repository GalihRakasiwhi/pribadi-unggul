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

export const roleEnum = z.enum(["ADMIN", "STAFF", "TEACHER", "STUDENT"]);

const uniqueRolesSchema = z
  .array(roleEnum)
  .transform((roles) => Array.from(new Set(roles)))
  .refine((roles) => roles.length >= 1, {
    message: "Pilih minimal 1 role untuk akun.",
  });

export const createStaffUserSchema = z.object({
  fullName: z.string().trim().min(1, "Nama lengkap wajib diisi."),
  gender: z.enum(["MALE", "FEMALE"]).default("MALE"),
  password: z.string().min(6, "Password minimal 6 karakter."),
  email: optionalEmailSchema,
  username: optionalTextSchema,
  phone: optionalTextSchema,
  address: optionalTextSchema,
  position: optionalTextSchema,
  notes: optionalTextSchema,
  canAssistSessionInput: z.boolean().default(false),
  canManageTeacherStaffRole: z.boolean().default(false),
  roles: uniqueRolesSchema,
});

export type CreateStaffUserInput = z.input<typeof createStaffUserSchema>;

export const updateUserRolesSchema = z.object({
  userId: z.string().trim().min(1, "ID pengguna wajib ada."),
  roles: uniqueRolesSchema,
});

export type UpdateUserRolesInput = z.input<typeof updateUserRolesSchema>;

export const updateUserIdentifierSchema = z.object({
  userId: z.string().trim().min(1, "ID pengguna wajib ada."),
  identifier: z
    .string()
    .trim()
    .min(1, "Identifier wajib diisi.")
    .max(64, "Identifier maksimal 64 karakter."),
});

export type UpdateUserIdentifierInput = z.input<
  typeof updateUserIdentifierSchema
>;

export const adminUpdateUserPasswordSchema = z.object({
  userId: z.string().trim().min(1, "ID pengguna wajib ada."),
  newPassword: z.string().min(6, "Password baru minimal 6 karakter."),
});

export type AdminUpdateUserPasswordInput = z.input<
  typeof adminUpdateUserPasswordSchema
>;

export const adminResetUserPasswordSchema = z.object({
  userId: z.string().trim().min(1, "ID pengguna wajib ada."),
});
