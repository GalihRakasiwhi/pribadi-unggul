import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardPathByRole } from "@/lib/role-routes";

export const instant = false;

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  redirect(getDashboardPathByRole(user.activeRole));
}
