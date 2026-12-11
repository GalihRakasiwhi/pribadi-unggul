import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRouteRole(["ADMIN", "STAFF"]);
  return <>{children}</>;
}
