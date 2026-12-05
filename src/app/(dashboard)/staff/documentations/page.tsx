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
      uploadedBy: {
        select: { fullName: true },
      },
      images: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          fileUrl: true,
          fileName: true,
          publicId: true,
        },
      },
    },
  });

  const documentations = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    activityDate: row.activityDate.toISOString().slice(0, 10),
    uploadedByName: row.uploadedBy.fullName,
    images: row.images,
  }));

  const todayDate = new Date().toISOString().slice(0, 10);

  return (
    <DocumentationsManager
      documentations={documentations}
      todayDate={todayDate}
    />
  );
}
