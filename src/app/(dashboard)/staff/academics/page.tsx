import { AcademicsManager } from "@/components/staff/academics-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffAcademicsPage() {
  await requireRouteRole(["ADMIN", "STAFF"]);

  const [subjects, gradeLevels] = await Promise.all([
    prisma.subject.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.gradeLevel.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      select: { id: true, name: true, level: true },
    }),
  ]);

  return <AcademicsManager subjects={subjects} gradeLevels={gradeLevels} />;
}
