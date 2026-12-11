"use server";

import { redirect } from "next/navigation";
import { Role } from "@/generated/prisma/client";
import {
  authenticateUser,
  clearSession,
  createSession,
  ForbiddenError,
  switchActiveRole,
  UnauthorizedError,
} from "@/lib/auth";
import { getDashboardPathByRole } from "@/lib/role-routes";
import {
  loginSchema,
  switchRoleSchema,
  type LoginInput,
} from "@/lib/validations/auth";

export interface AuthActionResult {
  error?: string;
}

export async function loginAction(input: LoginInput): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? "Input tidak valid.";
    return { error: firstError };
  }

  const user = await authenticateUser(parsed.data.login, parsed.data.password);
  if (!user) {
    return {
      error: "Email, username, atau ID / password salah, atau akun tidak aktif.",
    };
  }

  const initialRole = user.roles[0];
  await createSession(user.id, initialRole);

  redirect(getDashboardPathByRole(initialRole));
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/login");
}

export async function switchRoleAction(
  targetRole: Role
): Promise<AuthActionResult> {
  const parsed = switchRoleSchema.safeParse({ targetRole });
  if (!parsed.success) {
    return { error: "Role tujuan tidak valid." };
  }

  try {
    await switchActiveRole(parsed.data.targetRole);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login");
    }
    if (error instanceof ForbiddenError) {
      return { error: error.message };
    }
    return { error: "Gagal mengganti role aktif." };
  }

  redirect(getDashboardPathByRole(parsed.data.targetRole));
}
