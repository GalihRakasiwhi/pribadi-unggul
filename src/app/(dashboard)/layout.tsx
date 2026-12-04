import { redirect } from "next/navigation";
import { DashboardHeader } from "@/components/shared/dashboard-header";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <DashboardHeader user={user} />
      <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
