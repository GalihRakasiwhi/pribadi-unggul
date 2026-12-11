import { Prisma, type Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export interface IdentifierRule {
  role: Role;
  prefix: string;
  padLength: number;
}

// Urutan prioritas multi-role: ADMIN > TEACHER > STAFF > STUDENT
const ROLE_PRIORITY: readonly Role[] = [
  "ADMIN",
  "TEACHER",
  "STAFF",
  "STUDENT",
];

const IDENTIFIER_RULES: Record<Role, IdentifierRule> = {
  ADMIN: { role: "ADMIN", prefix: "A-", padLength: 3 },
  TEACHER: { role: "TEACHER", prefix: "G-", padLength: 4 },
  STAFF: { role: "STAFF", prefix: "St-", padLength: 4 },
  STUDENT: { role: "STUDENT", prefix: "S-", padLength: 4 },
};

export function resolveIdentifierRule(roles: Role[]): IdentifierRule {
  if (roles.length === 0) {
    throw new Error(
      "Minimal satu role wajib diberikan untuk membuat identifier."
    );
  }

  for (const priorityRole of ROLE_PRIORITY) {
    if (roles.includes(priorityRole)) {
      return IDENTIFIER_RULES[priorityRole];
    }
  }

  throw new Error("Role tidak dikenali untuk pembuatan identifier.");
}

export function extractMaxSequence(
  identifiers: string[],
  prefix: string
): number {
  let maxSequence = 0;

  for (const identifier of identifiers) {
    if (!identifier.startsWith(prefix)) {
      continue;
    }

    const suffix = identifier.slice(prefix.length);
    if (!/^\d+$/.test(suffix)) {
      continue;
    }

    const parsed = Number.parseInt(suffix, 10);
    if (Number.isSafeInteger(parsed) && parsed > maxSequence) {
      maxSequence = parsed;
    }
  }

  return maxSequence;
}

export function formatIdentifier(
  prefix: string,
  sequence: number,
  padLength: number
): string {
  return `${prefix}${String(sequence).padStart(padLength, "0")}`;
}

type PrismaClientOrTx = typeof prisma | Prisma.TransactionClient;

/**
 * Menghasilkan identifier unik berikutnya berdasarkan prioritas role
 * (ADMIN > TEACHER > STAFF > STUDENT) dari nomor urut terbesar yang sudah ada.
 */
export async function generateNextIdentifier(
  roles: Role[],
  db: PrismaClientOrTx = prisma
): Promise<string> {
  const rule = resolveIdentifierRule(roles);

  const existingUsers = await db.user.findMany({
    where: {
      identifier: {
        startsWith: rule.prefix,
      },
    },
    select: {
      identifier: true,
    },
  });

  const maxSequence = extractMaxSequence(
    existingUsers.map((u) => u.identifier),
    rule.prefix
  );

  return formatIdentifier(rule.prefix, maxSequence + 1, rule.padLength);
}

export function isIdentifierUniqueConstraintError(error: unknown): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2002"
  ) {
    return false;
  }

  const meta = error.meta as Record<string, unknown> | undefined;
  if (!meta) {
    return false;
  }

  const target = meta.target;
  if (Array.isArray(target) && target.includes("identifier")) {
    return true;
  }
  if (typeof target === "string" && target.includes("identifier")) {
    return true;
  }

  // Fallback untuk format error driver adapter PostgreSQL (@prisma/adapter-pg)
  const serializedMeta = JSON.stringify(meta).toLowerCase();
  return serializedMeta.includes("identifier");
}

/**
 * Membungkus generateNextIdentifier + pembuatan User dalam transaksi Prisma
 * dengan retry otomatis bila terjadi race condition (P2002 pada kolom identifier).
 */
export async function createWithGeneratedIdentifier<T>(
  roles: Role[],
  operation: (tx: Prisma.TransactionClient, identifier: string) => Promise<T>,
  maxAttempts = 5
): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const identifier = await generateNextIdentifier(roles, tx);
        return operation(tx, identifier);
      });
    } catch (error) {
      const shouldRetry =
        attempt < maxAttempts && isIdentifierUniqueConstraintError(error);
      if (!shouldRetry) {
        throw error;
      }
    }
  }

  throw new Error(
    "Gagal menghasilkan identifier unik secara otomatis. Silakan coba lagi."
  );
}
