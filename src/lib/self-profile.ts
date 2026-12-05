import type { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export interface StaffTeacherProfileData {
  identifier: string;
  username: string | null;
  roles: Role[];
  isActive: boolean;
  fullName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  image: string | null;
  position: string | null;
  notes: string | null;
  bio: string | null;
}

export async function getStaffTeacherProfileData(
  userId: string
): Promise<StaffTeacherProfileData | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      identifier: true,
      username: true,
      roles: true,
      isActive: true,
      fullName: true,
      email: true,
      phone: true,
      address: true,
      image: true,
      staffProfile: {
        select: {
          position: true,
          notes: true,
        },
      },
      teacherProfile: {
        select: {
          bio: true,
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  return {
    identifier: user.identifier,
    username: user.username,
    roles: user.roles,
    isActive: user.isActive,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    address: user.address,
    image: user.image,
    position: user.staffProfile?.position ?? null,
    notes: user.staffProfile?.notes ?? null,
    bio: user.teacherProfile?.bio ?? null,
  };
}
