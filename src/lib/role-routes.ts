import type { Role } from "@/generated/prisma/enums";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  STAFF: "Staff",
  TEACHER: "Guru",
  STUDENT: "Siswa",
};

export function getDashboardPathByRole(role: Role): string {
  switch (role) {
    case "ADMIN":
    case "STAFF":
      return "/staff";
    case "TEACHER":
      return "/teacher";
    case "STUDENT":
      return "/student";
  }
}
