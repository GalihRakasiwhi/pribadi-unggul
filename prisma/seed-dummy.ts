import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  AttendanceStatus,
  EducationLevel,
  Gender,
  PrismaClient,
  Role,
  SchoolStatus,
} from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

const DEFAULT_DUMMY_PASSWORD = "Password123!";
const ADMIN_PASSWORD = "Admin12345!";

const SUBJECT_NAMES = [
  "B. Indonesia",
  "B. Inggris",
  "Biologi",
  "Fisika",
  "IPA",
  "IPS",
  "Kimia",
  "Matematika",
  "PKN",
] as const;

const GRADE_LEVEL_SPECS: { name: string; level: EducationLevel }[] = [
  { name: "1 - SD", level: EducationLevel.SD },
  { name: "2 - SD", level: EducationLevel.SD },
  { name: "3 - SD", level: EducationLevel.SD },
  { name: "4 - SD", level: EducationLevel.SD },
  { name: "5 - SD", level: EducationLevel.SD },
  { name: "6 - SD", level: EducationLevel.SD },
  { name: "7 - SMP", level: EducationLevel.SMP },
  { name: "8 - SMP", level: EducationLevel.SMP },
  { name: "9 - SMP", level: EducationLevel.SMP },
  { name: "10 - SMA", level: EducationLevel.SMA },
  { name: "11 - SMA", level: EducationLevel.SMA },
  { name: "12 - SMA", level: EducationLevel.SMA },
];

const SCHOOL_SPECS: {
  name: string;
  level: EducationLevel;
  status: SchoolStatus;
  address: string;
  phoneNumber: string;
}[] = [
    {
      name: "SDN 01 Pribadi Unggul",
      level: EducationLevel.SD,
      status: SchoolStatus.PUBLIC,
      address: "Jl. Merdeka No. 10",
      phoneNumber: "022-4201001",
    },
    {
      name: "SD Swasta Harapan Bangsa",
      level: EducationLevel.SD,
      status: SchoolStatus.PRIVATE,
      address: "Jl. Cendrawasih No. 24",
      phoneNumber: "022-4201002",
    },
    {
      name: "SMPN 01 Nusantara",
      level: EducationLevel.SMP,
      status: SchoolStatus.PUBLIC,
      address: "Jl. Diponegoro No. 15",
      phoneNumber: "022-4202001",
    },
    {
      name: "SMP Swasta Cendekia",
      level: EducationLevel.SMP,
      status: SchoolStatus.PRIVATE,
      address: "Jl. Melati No. 8",
      phoneNumber: "022-4202002",
    },
    {
      name: "SMAN 01 Merdeka",
      level: EducationLevel.SMA,
      status: SchoolStatus.PUBLIC,
      address: "Jl. Jenderal Sudirman No. 45",
      phoneNumber: "022-4203001",
    },
    {
      name: "SMA Swasta Bina Prestasi",
      level: EducationLevel.SMA,
      status: SchoolStatus.PRIVATE,
      address: "Jl. Ahmad Yani No. 88",
      phoneNumber: "022-4203002",
    },
  ];

const SESSION_TIME_SPECS: {
  key: string;
  level: EducationLevel;
  label: string;
  startTime: string;
  endTime: string;
}[] = [
    {
      key: "SD_1",
      level: EducationLevel.SD,
      label: "Sesi SD 1 (14:30 - 15:45)",
      startTime: "14:30",
      endTime: "15:45",
    },
    {
      key: "SD_2",
      level: EducationLevel.SD,
      label: "Sesi SD 2 (16:00 - 17:15)",
      startTime: "16:00",
      endTime: "17:15",
    },
    {
      key: "SMP_1",
      level: EducationLevel.SMP,
      label: "Sesi SMP 1 (15:00 - 16:15)",
      startTime: "15:00",
      endTime: "16:15",
    },
    {
      key: "SMP_2",
      level: EducationLevel.SMP,
      label: "Sesi SMP 2 (16:30 - 17:45)",
      startTime: "16:30",
      endTime: "17:45",
    },
    {
      key: "SMA_1",
      level: EducationLevel.SMA,
      label: "Sesi SMA 1 (16:30 - 17:45)",
      startTime: "16:30",
      endTime: "17:45",
    },
    {
      key: "SMA_2",
      level: EducationLevel.SMA,
      label: "Sesi SMA 2 (18:15 - 19:30)",
      startTime: "18:15",
      endTime: "19:30",
    },
  ];

const STAFF_ONLY_SPECS = [
  {
    identifier: "St-001",
    fullName: "Rina Wulandari",
    username: "rina.staff",
    email: "rina.staff@pribadiunggul.id",
    gender: Gender.FEMALE,
    phone: "081210000001",
    position: "Koordinator Operasional",
    canAssistSessionInput: true,
    canManageTeacherStaffRole: true,
  },
  {
    identifier: "St-002",
    fullName: "Hendra Kusuma",
    username: "hendra.staff",
    email: "hendra.staff@pribadiunggul.id",
    gender: Gender.MALE,
    phone: "081210000002",
    position: "Admin Akademik",
    canAssistSessionInput: false,
    canManageTeacherStaffRole: false,
  },
];

interface TeacherSeedSpec {
  identifier: string;
  fullName: string;
  gender: Gender;
  levels: EducationLevel[];
  subjects: readonly string[];
  isAlsoStaff?: boolean;
  staffPosition?: string;
}

const TEACHER_SPECS: TeacherSeedSpec[] = [
  // 4 Guru SD (semua mapel; G-0001 merangkap Staff; G-0004 mengajar SD & SMP)
  {
    identifier: "G-0001",
    fullName: "Siti Nurhaliza, S.Pd",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SD],
    subjects: SUBJECT_NAMES,
    isAlsoStaff: true,
    staffPosition: "Koordinator Guru SD",
  },
  {
    identifier: "G-0002",
    fullName: "Budi Santoso, S.Pd",
    gender: Gender.MALE,
    levels: [EducationLevel.SD],
    subjects: SUBJECT_NAMES,
  },
  {
    identifier: "G-0003",
    fullName: "Dewi Lestari, S.Pd",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SD],
    subjects: SUBJECT_NAMES,
  },
  {
    identifier: "G-0004",
    fullName: "Agus Pratama, S.Pd",
    gender: Gender.MALE,
    levels: [EducationLevel.SD, EducationLevel.SMP],
    subjects: SUBJECT_NAMES,
  },
  // 5 Guru SMP (masing-masing 2 mapel berbeda)
  {
    identifier: "G-0005",
    fullName: "Ratna Sari, S.Si",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SMP],
    subjects: ["Matematika", "IPA"],
  },
  {
    identifier: "G-0006",
    fullName: "Dedi Kurniawan, S.Pd",
    gender: Gender.MALE,
    levels: [EducationLevel.SMP],
    subjects: ["B. Indonesia", "PKN"],
  },
  {
    identifier: "G-0007",
    fullName: "Nadia Putri, S.Pd",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SMP],
    subjects: ["B. Inggris", "IPS"],
  },
  {
    identifier: "G-0008",
    fullName: "Fajar Nugroho, S.Pd",
    gender: Gender.MALE,
    levels: [EducationLevel.SMP],
    subjects: ["Fisika", "Matematika"],
  },
  {
    identifier: "G-0009",
    fullName: "Lina Marlina, S.Si",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SMP],
    subjects: ["Biologi", "IPA"],
  },
  // 6 Guru SMA (masing-masing 1 mapel)
  {
    identifier: "G-0010",
    fullName: "Drs. Bambang Wijaya",
    gender: Gender.MALE,
    levels: [EducationLevel.SMA],
    subjects: ["Matematika"],
  },
  {
    identifier: "G-0011",
    fullName: "Ir. Eko Prasetyo",
    gender: Gender.MALE,
    levels: [EducationLevel.SMA],
    subjects: ["Fisika"],
  },
  {
    identifier: "G-0012",
    fullName: "Maya Anggraini, M.Si",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SMA],
    subjects: ["Kimia"],
  },
  {
    identifier: "G-0013",
    fullName: "drh. Yuni Kartika",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SMA],
    subjects: ["Biologi"],
  },
  {
    identifier: "G-0014",
    fullName: "Rizky Ramadhan, S.S",
    gender: Gender.MALE,
    levels: [EducationLevel.SMA],
    subjects: ["B. Inggris"],
  },
  {
    identifier: "G-0015",
    fullName: "Sri Wahyuni, M.Pd",
    gender: Gender.FEMALE,
    levels: [EducationLevel.SMA],
    subjects: ["B. Indonesia"],
  },
];

const STUDENT_NAMES_SD = [
  "Alya Zahra",
  "Bima Sakti",
  "Citra Kirana",
  "Daffa Alvaro",
  "Eka Putri",
  "Farel Hidayat",
  "Gita Permata",
  "Hafiz Ramadhan",
  "Intan Cahaya",
  "Joko Susilo",
];

const STUDENT_NAMES_SMP = [
  "Keisha Azzahra",
  "Luthfi Hakim",
  "Mutiara Indah",
  "Naufal Pratama",
  "Olivia Maharani",
  "Pramudya Ananta",
  "Qori Salsabila",
  "Raka Mahendra",
  "Syifa Aulia",
  "Tegar Saputra",
];

const STUDENT_NAMES_SMA = [
  "Umar Faruq",
  "Vina Amelia",
  "Wahyu Firmansyah",
  "Xena Larasati",
  "Yoga Adiputra",
  "Zahra Nabila",
  "Arif Budiman",
  "Bella Safitri",
  "Cahyo Wibowo",
  "Dinda Puspita",
];

const TOPIC_SUMMARIES = [
  "Pemahaman konsep dasar & latihan soal terstruktur",
  "Pendalaman materi bab berjalan dan pembahasan PR",
  "Latihan soal persiapan ulangan harian",
  "Review materi pekan sebelumnya & kuis singkat",
  "Pembahasan soal HOTS dan strategi pengerjaan cepat",
];

function padNumber(num: number, length: number): string {
  return String(num).padStart(length, "0");
}

function getTodayUtcStart(): Date {
  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  return new Date(`${todayStr}T00:00:00.000Z`);
}

async function main() {
  console.log("Memulai seeding dummy data Bimbel Pribadi Unggul...");

  const [adminPasswordHash, dummyPasswordHash] = await Promise.all([
    bcrypt.hash(ADMIN_PASSWORD, 10),
    bcrypt.hash(DEFAULT_DUMMY_PASSWORD, 10),
  ]);

  // 0. Pastikan akun ADMIN A-001 tersedia
  await prisma.user.upsert({
    where: { identifier: "A-001" },
    update: {
      email: "admin@pribadiunggul.id",
      username: "admin",
      passwordHash: adminPasswordHash,
      fullName: "Administrator Pribadi Unggul",
      gender: Gender.MALE,
      phone: "081234567890",
      address: "Jl. Ranggamalela No. 11, Tamansari, Bandung",
      roles: [Role.ADMIN],
      isActive: true,
    },
    create: {
      identifier: "A-001",
      email: "admin@pribadiunggul.id",
      username: "admin",
      passwordHash: adminPasswordHash,
      fullName: "Administrator Pribadi Unggul",
      gender: Gender.MALE,
      phone: "081234567890",
      address: "Jl. Ranggamalela No. 11, Tamansari, Bandung",
      roles: [Role.ADMIN],
      isActive: true,
    },
  });

  // 1. User Staff (hanya STAFF) 2 orang: St-001, St-002
  for (const spec of STAFF_ONLY_SPECS) {
    const user = await prisma.user.upsert({
      where: { identifier: spec.identifier },
      update: {
        email: spec.email,
        username: spec.username,
        passwordHash: dummyPasswordHash,
        fullName: spec.fullName,
        gender: spec.gender,
        phone: spec.phone,
        roles: [Role.STAFF],
        isActive: true,
      },
      create: {
        identifier: spec.identifier,
        email: spec.email,
        username: spec.username,
        passwordHash: dummyPasswordHash,
        fullName: spec.fullName,
        gender: spec.gender,
        phone: spec.phone,
        roles: [Role.STAFF],
        isActive: true,
      },
    });

    await prisma.staffProfile.upsert({
      where: { userId: user.id },
      update: {
        position: spec.position,
        canAssistSessionInput: spec.canAssistSessionInput,
        canManageTeacherStaffRole: spec.canManageTeacherStaffRole,
      },
      create: {
        userId: user.id,
        position: spec.position,
        canAssistSessionInput: spec.canAssistSessionInput,
        canManageTeacherStaffRole: spec.canManageTeacherStaffRole,
      },
    });
  }

  // 2. Mata Pelajaran (9 mapel)
  const subjectByName = new Map<string, string>();
  for (const name of SUBJECT_NAMES) {
    const subject = await prisma.subject.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    subjectByName.set(name, subject.id);
  }

  // 3. Tingkatan Kelas (12 tingkatan)
  const gradeLevelsByEdu: Record<
    EducationLevel,
    { id: string; name: string; level: EducationLevel }[]
  > = {
    SD: [],
    SMP: [],
    SMA: [],
  };

  for (const spec of GRADE_LEVEL_SPECS) {
    const grade = await prisma.gradeLevel.upsert({
      where: { name: spec.name },
      update: { level: spec.level },
      create: { name: spec.name, level: spec.level },
    });
    gradeLevelsByEdu[spec.level].push(grade);
  }

  // 4. Data Sekolah (6 sekolah, 2 per jenjang)
  const schoolsByEdu: Record<EducationLevel, { id: string; name: string }[]> = {
    SD: [],
    SMP: [],
    SMA: [],
  };

  for (const spec of SCHOOL_SPECS) {
    const school = await prisma.school.upsert({
      where: { name: spec.name },
      update: {
        level: spec.level,
        status: spec.status,
        address: spec.address,
        phoneNumber: spec.phoneNumber,
      },
      create: spec,
    });
    schoolsByEdu[spec.level].push({ id: school.id, name: school.name });
  }

  // 5. Slot Sesi Belajar (6 slot: 2 SD, 2 SMP, 2 SMA)
  const sessionTimesByEdu: Record<EducationLevel, { id: string; label: string }[]> =
  {
    SD: [],
    SMP: [],
    SMA: [],
  };

  for (const spec of SESSION_TIME_SPECS) {
    const slot = await prisma.sessionTime.upsert({
      where: { label: spec.label },
      update: {
        startTime: spec.startTime,
        endTime: spec.endTime,
      },
      create: {
        label: spec.label,
        startTime: spec.startTime,
        endTime: spec.endTime,
      },
    });
    sessionTimesByEdu[spec.level].push({ id: slot.id, label: slot.label });
  }

  // 6. User Teacher 15 orang (G-0001 s/d G-0015) + Mapel + Jenjang + Tarif
  const currentYear = new Date().getFullYear();
  const baseRatesCurrentYear: Record<EducationLevel, number> = {
    SD: 50000,
    SMP: 65000,
    SMA: 80000,
  };
  const baseRatesPrevYear: Record<EducationLevel, number> = {
    SD: 45000,
    SMP: 60000,
    SMA: 75000,
  };

  interface SeededTeacher {
    id: string;
    identifier: string;
    levels: EducationLevel[];
    subjectIds: string[];
  }

  const seededTeachers: SeededTeacher[] = [];

  for (let i = 0; i < TEACHER_SPECS.length; i++) {
    const spec = TEACHER_SPECS[i];
    const roles: Role[] = spec.isAlsoStaff
      ? [Role.TEACHER, Role.STAFF]
      : [Role.TEACHER];
    const username = spec.identifier.toLowerCase().replace("-", "");
    const email = `${username}@pribadiunggul.id`;

    const user = await prisma.user.upsert({
      where: { identifier: spec.identifier },
      update: {
        email,
        username,
        passwordHash: dummyPasswordHash,
        fullName: spec.fullName,
        gender: spec.gender,
        phone: `08122000${padNumber(i + 1, 4)}`,
        roles,
        isActive: true,
      },
      create: {
        identifier: spec.identifier,
        email,
        username,
        passwordHash: dummyPasswordHash,
        fullName: spec.fullName,
        gender: spec.gender,
        phone: `08122000${padNumber(i + 1, 4)}`,
        roles,
        isActive: true,
      },
    });

    if (spec.isAlsoStaff) {
      await prisma.staffProfile.upsert({
        where: { userId: user.id },
        update: {
          position: spec.staffPosition ?? "Staff Akademik",
          canAssistSessionInput: true,
          canManageTeacherStaffRole: false,
        },
        create: {
          userId: user.id,
          position: spec.staffPosition ?? "Staff Akademik",
          canAssistSessionInput: true,
          canManageTeacherStaffRole: false,
        },
      });
    }

    const teacherProfile = await prisma.teacherProfile.upsert({
      where: { userId: user.id },
      update: {
        bio: `Pengajar jenjang ${spec.levels.join(" & ")} Bimbel Pribadi Unggul.`,
      },
      create: {
        userId: user.id,
        bio: `Pengajar jenjang ${spec.levels.join(" & ")} Bimbel Pribadi Unggul.`,
      },
    });

    // Reset dan isi ulang relasi mapel & tingkatan kelas guru agar selalu sinkron
    await prisma.teacherSubject.deleteMany({
      where: { teacherId: teacherProfile.id },
    });
    const subjectIds = spec.subjects
      .map((name) => subjectByName.get(name))
      .filter((id): id is string => Boolean(id));

    await prisma.teacherSubject.createMany({
      data: subjectIds.map((subjectId) => ({
        teacherId: teacherProfile.id,
        subjectId,
      })),
      skipDuplicates: true,
    });

    await prisma.teacherGradeLevel.deleteMany({
      where: { teacherId: teacherProfile.id },
    });
    const gradeIds = spec.levels.flatMap((lvl) =>
      gradeLevelsByEdu[lvl].map((g) => g.id)
    );
    await prisma.teacherGradeLevel.createMany({
      data: gradeIds.map((gradeLevelId) => ({
        teacherId: teacherProfile.id,
        gradeLevelId,
      })),
      skipDuplicates: true,
    });

    // Tarif guru untuk tahun berjalan dan tahun lalu
    for (const lvl of spec.levels) {
      await prisma.teacherRate.upsert({
        where: {
          teacherId_educationLevel_effectiveYear: {
            teacherId: teacherProfile.id,
            educationLevel: lvl,
            effectiveYear: currentYear,
          },
        },
        update: { ratePerSession: baseRatesCurrentYear[lvl] },
        create: {
          teacherId: teacherProfile.id,
          educationLevel: lvl,
          effectiveYear: currentYear,
          ratePerSession: baseRatesCurrentYear[lvl],
        },
      });

      await prisma.teacherRate.upsert({
        where: {
          teacherId_educationLevel_effectiveYear: {
            teacherId: teacherProfile.id,
            educationLevel: lvl,
            effectiveYear: currentYear - 1,
          },
        },
        update: { ratePerSession: baseRatesPrevYear[lvl] },
        create: {
          teacherId: teacherProfile.id,
          educationLevel: lvl,
          effectiveYear: currentYear - 1,
          ratePerSession: baseRatesPrevYear[lvl],
        },
      });
    }

    seededTeachers.push({
      id: teacherProfile.id,
      identifier: spec.identifier,
      levels: spec.levels,
      subjectIds,
    });
  }

  // 7. Siswa 30 orang (10 SD, 10 SMP, 10 SMA) + Riwayat Akademik
  const studentGroups: { level: EducationLevel; names: string[] }[] = [
    { level: EducationLevel.SD, names: STUDENT_NAMES_SD },
    { level: EducationLevel.SMP, names: STUDENT_NAMES_SMP },
    { level: EducationLevel.SMA, names: STUDENT_NAMES_SMA },
  ];

  const studentsByEdu: Record<
    EducationLevel,
    { id: string; gradeLevelId: string }[]
  > = {
    SD: [],
    SMP: [],
    SMA: [],
  };

  let studentSeq = 0;
  const academicYearNow = `${currentYear}/${currentYear + 1}`;
  const academicYearPrev = `${currentYear - 1}/${currentYear}`;

  for (const group of studentGroups) {
    const levelGrades = gradeLevelsByEdu[group.level];
    const levelSchools = schoolsByEdu[group.level];

    for (let idx = 0; idx < group.names.length; idx++) {
      studentSeq += 1;
      const identifier = `S-${padNumber(studentSeq, 4)}`;
      const fullName = group.names[idx];
      const username = `siswa${padNumber(studentSeq, 3)}`;
      // Sebagian siswa SD tanpa email untuk mencerminkan aturan bisnis
      const email =
        group.level === EducationLevel.SD && idx % 2 === 0
          ? null
          : `${username}@pribadiunggul.id`;
      const gender = idx % 2 === 0 ? Gender.FEMALE : Gender.MALE;

      const user = await prisma.user.upsert({
        where: { identifier },
        update: {
          email,
          username,
          passwordHash: dummyPasswordHash,
          fullName,
          gender,
          phone: `08133000${padNumber(studentSeq, 4)}`,
          roles: [Role.STUDENT],
          isActive: true,
        },
        create: {
          identifier,
          email,
          username,
          passwordHash: dummyPasswordHash,
          fullName,
          gender,
          phone: `08133000${padNumber(studentSeq, 4)}`,
          roles: [Role.STUDENT],
          isActive: true,
        },
      });

      const studentProfile = await prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: {
          parentName: `Orang Tua ${fullName.split(" ")[0]}`,
          parentPhone: `08154000${padNumber(studentSeq, 4)}`,
          monthlyTarget: 16,
        },
        create: {
          userId: user.id,
          parentName: `Orang Tua ${fullName.split(" ")[0]}`,
          parentPhone: `08154000${padNumber(studentSeq, 4)}`,
          monthlyTarget: 16,
        },
      });

      const assignedGrade = levelGrades[idx % levelGrades.length];
      const assignedSchool = levelSchools[idx % levelSchools.length];
      const classNumber = assignedGrade.name.split(" ")[0];
      const classSuffix = idx % 2 === 0 ? "A" : "B";

      // Reset riwayat akademik siswa dummy agar idempotent
      await prisma.studentAcademicHistory.deleteMany({
        where: { studentId: studentProfile.id },
      });

      // Tambahkan 1 riwayat lama untuk siswa SMP & SMA agar timeline terlihat jelas
      if (group.level === EducationLevel.SMP) {
        const prevSdSchool = schoolsByEdu.SD[idx % schoolsByEdu.SD.length];
        await prisma.studentAcademicHistory.create({
          data: {
            studentId: studentProfile.id,
            schoolId: prevSdSchool.id,
            level: EducationLevel.SD,
            className: `6${classSuffix}`,
            academicYear: academicYearPrev,
            isCurrent: false,
          },
        });
      } else if (group.level === EducationLevel.SMA) {
        const prevSmpSchool = schoolsByEdu.SMP[idx % schoolsByEdu.SMP.length];
        await prisma.studentAcademicHistory.create({
          data: {
            studentId: studentProfile.id,
            schoolId: prevSmpSchool.id,
            level: EducationLevel.SMP,
            className: `9${classSuffix}`,
            academicYear: academicYearPrev,
            isCurrent: false,
          },
        });
      }

      await prisma.studentAcademicHistory.create({
        data: {
          studentId: studentProfile.id,
          schoolId: assignedSchool.id,
          level: group.level,
          className: `${classNumber}${classSuffix}`,
          academicYear: academicYearNow,
          isCurrent: true,
        },
      });

      studentsByEdu[group.level].push({
        id: studentProfile.id,
        gradeLevelId: assignedGrade.id,
      });
    }
  }

  // 8. Jadwal 3 bulan ke belakang dari bulan sekarang (+ 7 hari ke depan)
  // SD: Senin (1), Rabu (3), Jumat (5)
  // SMP: Selasa (2), Kamis (4), Sabtu (6)
  // SMA: Selasa (2), Rabu (3), Jumat (5)
  const todayStart = getTodayUtcStart();
  const rangeStart = new Date(
    Date.UTC(todayStart.getUTCFullYear(), todayStart.getUTCMonth() - 3, 1)
  );
  const rangeEnd = new Date(todayStart);
  rangeEnd.setUTCDate(rangeEnd.getUTCDate() + 7);

  // Hapus jadwal yang dibuat oleh guru dummy dalam rentang ini agar idempotent
  const seededTeacherIds = seededTeachers.map((t) => t.id);
  await prisma.schedule.deleteMany({
    where: {
      teacherId: { in: seededTeacherIds },
      sessionDate: { gte: rangeStart, lte: rangeEnd },
    },
  });

  const scheduleDaysByEdu: Record<EducationLevel, number[]> = {
    SD: [1, 3, 5],
    SMP: [2, 4, 6],
    SMA: [2, 3, 5],
  };

  const teachersByEdu: Record<EducationLevel, SeededTeacher[]> = {
    SD: seededTeachers.filter((t) => t.levels.includes(EducationLevel.SD)),
    SMP: seededTeachers.filter((t) => t.levels.includes(EducationLevel.SMP)),
    SMA: seededTeachers.filter((t) => t.levels.includes(EducationLevel.SMA)),
  };

  const levelCounters: Record<EducationLevel, number> = { SD: 0, SMP: 0, SMA: 0 };
  let totalSchedulesCreated = 0;

  const cursor = new Date(rangeStart);
  while (cursor <= rangeEnd) {
    const dayOfWeek = cursor.getUTCDay();
    const sessionDate = new Date(cursor);
    const isPastSession = sessionDate < todayStart;

    for (const level of [
      EducationLevel.SD,
      EducationLevel.SMP,
      EducationLevel.SMA,
    ]) {
      if (!scheduleDaysByEdu[level].includes(dayOfWeek)) {
        continue;
      }

      const slots = sessionTimesByEdu[level];
      const levelTeachers = teachersByEdu[level];
      const levelStudents = studentsByEdu[level];
      const levelGrades = gradeLevelsByEdu[level];

      // Buat 2 sesi per hari jadwal (1 per slot waktu jenjang tersebut)
      for (let slotIdx = 0; slotIdx < slots.length; slotIdx++) {
        const counter = levelCounters[level];
        levelCounters[level] += 1;

        const slot = slots[slotIdx];
        const teacher = levelTeachers[counter % levelTeachers.length];
        const subjectId =
          teacher.subjectIds[counter % teacher.subjectIds.length];
        const gradeLevel = levelGrades[counter % levelGrades.length];

        // Pilih 3 siswa secara bergilir agar kuota bulanan merata
        const pickedStudents = [
          levelStudents[(counter * 3) % levelStudents.length],
          levelStudents[(counter * 3 + 1) % levelStudents.length],
          levelStudents[(counter * 3 + 2) % levelStudents.length],
        ];
        const uniqueStudentIds = Array.from(
          new Set(pickedStudents.map((s) => s.id))
        );

        await prisma.schedule.create({
          data: {
            sessionDate,
            teacherId: teacher.id,
            subjectId,
            gradeLevelId: gradeLevel.id,
            sessionTimeId: slot.id,
            isCompleted: isPastSession,
            topicSummary: isPastSession
              ? TOPIC_SUMMARIES[counter % TOPIC_SUMMARIES.length]
              : null,
            notes: `Sesi reguler ${level}`,
            students: {
              create: uniqueStudentIds.map((studentId, sIdx) => {
                // Simulasikan variasi kehadiran untuk sesi yang sudah berlalu
                let status: AttendanceStatus = AttendanceStatus.HADIR;
                if (isPastSession && (counter + sIdx) % 13 === 0) {
                  status = AttendanceStatus.IZIN;
                } else if (isPastSession && (counter + sIdx) % 19 === 0) {
                  status = AttendanceStatus.SAKIT;
                } else if (isPastSession && (counter + sIdx) % 29 === 0) {
                  status = AttendanceStatus.ALPA;
                }
                return { studentId, status };
              }),
            },
          },
        });

        totalSchedulesCreated += 1;
      }
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  console.log("==========================================");
  console.log("Dummy seed Bimbel Pribadi Unggul selesai!");
  console.log(`- Staff only      : ${STAFF_ONLY_SPECS.length} (St-001, St-002)`);
  console.log(`- Mata Pelajaran  : ${SUBJECT_NAMES.length}`);
  console.log(`- Tingkatan Kelas : ${GRADE_LEVEL_SPECS.length}`);
  console.log(`- Sekolah         : ${SCHOOL_SPECS.length}`);
  console.log(`- Slot Sesi       : ${SESSION_TIME_SPECS.length}`);
  console.log(`- Guru            : ${TEACHER_SPECS.length} (G-0001 s/d G-0015; G-0001 +Staff, G-0004 SD+SMP)`);
  console.log(`- Siswa           : ${studentSeq} (10 SD, 10 SMP, 10 SMA)`);
  console.log(`- Jadwal dibuat   : ${totalSchedulesCreated} sesi (${rangeStart.toISOString().slice(0, 10)} s/d ${rangeEnd.toISOString().slice(0, 10)})`);
  console.log(`- Password dummy  : ${DEFAULT_DUMMY_PASSWORD} (Admin A-001: ${ADMIN_PASSWORD})`);
  console.log("==========================================");
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan dummy seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
