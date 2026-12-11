/*
  Warnings:

  - You are about to drop the column `fileKey` on the `ActivityDocumentation` table. All the data in the column will be lost.
  - You are about to drop the column `fileName` on the `ActivityDocumentation` table. All the data in the column will be lost.
  - You are about to drop the column `fileUrl` on the `ActivityDocumentation` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `ActivityDocumentation` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ActivityDocumentation" DROP COLUMN "fileKey",
DROP COLUMN "fileName",
DROP COLUMN "fileUrl",
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateTable
CREATE TABLE "ActivityDocumentationImage" (
    "id" TEXT NOT NULL,
    "documentationId" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "publicId" TEXT,
    "fileName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityDocumentationImage_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ActivityDocumentationImage" ADD CONSTRAINT "ActivityDocumentationImage_documentationId_fkey" FOREIGN KEY ("documentationId") REFERENCES "ActivityDocumentation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
