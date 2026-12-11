import { SessionTimesManager } from "@/components/staff/session-times-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffSessionTimesPage() {
  await requireRouteRole(["ADMIN", "STAFF"]);

  const sessionTimes = await prisma.sessionTime.findMany({
    orderBy: [{ startTime: "asc" }, { label: "asc" }],
    select: {
      id: true,
      label: true,
      startTime: true,
      endTime: true,
    },
  });

  return <SessionTimesManager sessionTimes={sessionTimes} />;
}
