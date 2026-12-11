import { StaffTeacherProfileForm } from "@/components/shared/staff-teacher-profile-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRouteRole } from "@/lib/route-guard";
import { getStaffTeacherProfileData } from "@/lib/self-profile";

export const instant = false;

export default async function StaffProfilePage() {
  const user = await requireRouteRole(["ADMIN", "STAFF"]);
  const profile = await getStaffTeacherProfileData(user.id);

  if (!profile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Profil Tidak Ditemukan</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Data akun Anda tidak ditemukan.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <StaffTeacherProfileForm
      profile={profile}
      canEditIdentifier={user.roles.includes("ADMIN")}
    />
  );
}
