import { SchoolsManager } from "@/components/staff/schools-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffSchoolsPage() {
  await requireRouteRole(["ADMIN", "STAFF"]);

  const schools = await prisma.school.findMany({
    orderBy: [{ level: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      status: true,
      level: true,
      address: true,
      maps: true,
      email: true,
      phoneNumber: true,
      website: true,
      linkRef: true,
    },
  });

  return <SchoolsManager schools={schools} />;
}
