import { z } from "zod";

export const loginSchema = z.object({
  login: z
    .string()
    .trim()
    .min(1, "Email, username, atau ID wajib diisi."),
  password: z.string().min(1, "Password wajib diisi."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const switchRoleSchema = z.object({
  targetRole: z.enum(["ADMIN", "STAFF", "TEACHER", "STUDENT"]),
});

export type SwitchRoleInput = z.infer<typeof switchRoleSchema>;
