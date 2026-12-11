import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireRouteRole(["TEACHER"]);
  return <>{children}</>;
}
