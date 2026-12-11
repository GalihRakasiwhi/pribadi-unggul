import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "../src/generated/prisma/client";

const ADMIN_USER = {
  identifier: "A-001",
  email: "admin@pribadiunggul.id",
  username: "admin",
  password: "Admin12345!",
  fullName: "Administrator Pribadi Unggul",
  phone: "081234567890",
  address: "Jl. Ranggamalela No. 11, Tamansari, Bandung",
};

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash(ADMIN_USER.password, 10);

  const admin = await prisma.user.upsert({
    where: { identifier: ADMIN_USER.identifier },
    update: {
      email: ADMIN_USER.email,
      username: ADMIN_USER.username,
      passwordHash,
      fullName: ADMIN_USER.fullName,
      phone: ADMIN_USER.phone,
      address: ADMIN_USER.address,
      roles: [Role.ADMIN],
      isActive: true,
    },
    create: {
      identifier: ADMIN_USER.identifier,
      email: ADMIN_USER.email,
      username: ADMIN_USER.username,
      passwordHash,
      fullName: ADMIN_USER.fullName,
      phone: ADMIN_USER.phone,
      address: ADMIN_USER.address,
      roles: [Role.ADMIN],
      isActive: true,
    },
  });

  console.log(`Seed selesai: akun ADMIN (${admin.identifier} / ${admin.email}) siap digunakan.`);
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan Prisma seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
