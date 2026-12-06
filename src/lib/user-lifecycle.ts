import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteFile } from "@/lib/storage";

export interface UserLifecycleActionResult {
  success: boolean;
  error?: string;
}

export async function countOtherActiveAdmins(
  excludeUserId: string
): Promise<number> {
  return prisma.user.count({
    where: {
      id: { not: excludeUserId },
      isActive: true,
      roles: { has: Role.ADMIN },
    },
  });
}

export async function safeToggleUserActiveStatus(params: {
  targetUserId: string;
  actorUserId: string;
  actorIsAdmin: boolean;
}): Promise<UserLifecycleActionResult> {
  const { targetUserId, actorUserId, actorIsAdmin } = params;

  if (targetUserId === actorUserId) {
    return {
      success: false,
      error: "Anda tidak dapat menonaktifkan akun Anda sendiri.",
    };
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      isActive: true,
      roles: true,
      teacherProfile: {
        select: { id: true },
      },
    },
  });

  if (!target) {
    return { success: false, error: "Akun pengguna tidak ditemukan." };
  }

  if (target.roles.includes("ADMIN") && !actorIsAdmin) {
    return {
      success: false,
      error: "Hanya ADMIN yang dapat mengubah status akun ADMIN.",
    };
  }

  // Proteksi agar akun ADMIN aktif terakhir tidak bisa dinonaktifkan
  if (target.isActive && target.roles.includes("ADMIN")) {
    const otherActiveAdmins = await countOtherActiveAdmins(targetUserId);
    if (otherActiveAdmins === 0) {
      return {
        success: false,
        error: "Tidak dapat menonaktifkan satu-satunya akun ADMIN yang aktif.",
      };
    }
  }

  // Blokir penonaktifan guru jika masih ada jadwal mengajar yang belum terlaksana
  if (target.isActive && target.teacherProfile) {
    const pendingSchedulesCount = await prisma.schedule.count({
      where: {
        teacherId: target.teacherProfile.id,
        isCompleted: false,
      },
    });

    if (pendingSchedulesCount > 0) {
      return {
        success: false,
        error: `Guru tidak dapat dinonaktifkan karena masih memiliki ${pendingSchedulesCount} jadwal mengajar yang belum terlaksana. Silakan alihkan atau selesaikan jadwal tersebut terlebih dahulu.`,
      };
    }
  }

  await prisma.user.update({
    where: { id: targetUserId },
    data: { isActive: !target.isActive },
  });

  return { success: true };
}

export async function safeDeleteUserAccount(params: {
  targetUserId: string;
  actorUserId: string;
  actorIsAdmin: boolean;
}): Promise<UserLifecycleActionResult> {
  const { targetUserId, actorUserId, actorIsAdmin } = params;

  if (targetUserId === actorUserId) {
    return {
      success: false,
      error: "Anda tidak dapat menghapus akun Anda sendiri.",
    };
  }

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      isActive: true,
      roles: true,
      imagePublicId: true,
      _count: {
        select: {
          uploadedDocumentations: true,
        },
      },
      teacherProfile: {
        select: {
          _count: {
            select: { schedules: true },
          },
        },
      },
      studentProfile: {
        select: {
          _count: {
            select: {
              scheduleItems: true,
              academicHistories: true,
            },
          },
        },
      },
    },
  });

  if (!target) {
    return { success: false, error: "Akun pengguna tidak ditemukan." };
  }

  if (target.roles.includes("ADMIN") && !actorIsAdmin) {
    return {
      success: false,
      error: "Hanya ADMIN yang dapat menghapus akun ADMIN.",
    };
  }

  // Proteksi agar akun ADMIN aktif terakhir tidak bisa dihapus
  if (target.isActive && target.roles.includes("ADMIN")) {
    const otherActiveAdmins = await countOtherActiveAdmins(targetUserId);
    if (otherActiveAdmins === 0) {
      return {
        success: false,
        error: "Tidak dapat menghapus satu-satunya akun ADMIN yang aktif.",
      };
    }
  }

  // Periksa seluruh relasi historis kritis sebelum hapus permanen
  const docsCount = target._count.uploadedDocumentations;
  const teacherSchedulesCount = target.teacherProfile?._count.schedules ?? 0;
  const studentSessionsCount =
    target.studentProfile?._count.scheduleItems ?? 0;
  const studentHistoriesCount =
    target.studentProfile?._count.academicHistories ?? 0;

  const blockingReasons: string[] = [];
  if (docsCount > 0) {
    blockingReasons.push(`${docsCount} dokumentasi kegiatan`);
  }
  if (teacherSchedulesCount > 0) {
    blockingReasons.push(`${teacherSchedulesCount} jadwal mengajar`);
  }
  if (studentSessionsCount > 0) {
    blockingReasons.push(`${studentSessionsCount} sesi belajar siswa`);
  }
  if (studentHistoriesCount > 0) {
    blockingReasons.push(`${studentHistoriesCount} riwayat sekolah siswa`);
  }

  if (blockingReasons.length > 0) {
    return {
      success: false,
      error: `Akun tidak dapat dihapus permanen karena masih terikat dengan ${blockingReasons.join(", ")}. Gunakan opsi Nonaktifkan Akun agar data historis tetap utuh.`,
    };
  }

  await prisma.user.delete({ where: { id: targetUserId } });

  if (target.imagePublicId) {
    await deleteFile(target.imagePublicId, "image").catch((storageErr) => {
      console.error("Gagal menghapus avatar user di storage:", storageErr);
    });
  }

  return { success: true };
}
