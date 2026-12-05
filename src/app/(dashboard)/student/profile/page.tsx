import { StudentProfileForm } from "@/components/student/student-profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireRouteRole } from "@/lib/route-guard";

export const instant = false;

export default async function StudentProfilePage() {
  const user = await requireRouteRole(["STUDENT"]);

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: {
      parentName: true,
      parentPhone: true,
      monthlyTarget: true,
      user: {
        select: {
          identifier: true,
          username: true,
          fullName: true,
          email: true,
          phone: true,
          address: true,
          image: true,
        },
      },
    },
  });

  if (!studentProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profil Siswa Belum Tersedia</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Akun Anda belum terhubung dengan profil siswa. Hubungi Admin atau
            Staff untuk melengkapi data Anda.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <StudentProfileForm
      profile={{
        identifier: studentProfile.user.identifier,
        username: studentProfile.user.username,
        monthlyTarget: studentProfile.monthlyTarget,
        fullName: studentProfile.user.fullName,
        email: studentProfile.user.email,
        phone: studentProfile.user.phone,
        address: studentProfile.user.address,
        image: studentProfile.user.image,
        parentName: studentProfile.parentName,
        parentPhone: studentProfile.parentPhone,
      }}
    />
  );
}
