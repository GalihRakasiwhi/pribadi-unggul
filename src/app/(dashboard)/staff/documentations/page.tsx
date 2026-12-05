import { DocumentationsManager } from "@/components/staff/documentations-manager";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StaffDocumentationsPage() {
  await requireRouteRole(["ADMIN", "STAFF"]);

  const rows = await prisma.activityDocumentation.findMany({
    orderBy: [{ activityDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      title: true,
      description: true,
      activityDate: true,
      fileUrl: true,
      fileName: true,
      uploadedBy: {
        select: { fullName: true },
      },
    },
  });

  const documentations = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    activityDate: row.activityDate.toISOString().slice(0, 10),
    fileUrl: row.fileUrl,
    fileName: row.fileName,
    uploadedByName: row.uploadedBy.fullName,
  }));

  const todayDate = new Date().toISOString().slice(0, 10);

  return (
    <DocumentationsManager
      documentations={documentations}
      todayDate={todayDate}
    />
  );
}
