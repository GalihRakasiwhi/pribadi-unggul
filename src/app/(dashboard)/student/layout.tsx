import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRouteRole(["STUDENT"]);
  return <>{children}</>;
}
