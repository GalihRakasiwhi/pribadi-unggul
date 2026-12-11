import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "pu_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 hari
const BCRYPT_SALT_ROUNDS = 10;

export class UnauthorizedError extends Error {
  constructor(message = "Autentikasi diperlukan.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Anda tidak memiliki izin untuk mengakses resource ini.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export interface SessionPayload {
  userId: string;
  activeRole: Role;
}

export interface AuthUser {
  id: string;
  identifier: string;
  email: string | null;
  username: string | null;
  fullName: string;
  image: string | null;
  phone: string | null;
  address: string | null;
  roles: Role[];
  activeRole: Role;
  isActive: boolean;
}

const VALID_ROLES = new Set<string>(Object.values(Role));

function isValidRole(value: unknown): value is Role {
  return typeof value === "string" && VALID_ROLES.has(value);
}

function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error(
      "Environment variable AUTH_SECRET belum dikonfigurasi. Tambahkan AUTH_SECRET di file .env."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    activeRole: payload.activeRole,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getAuthSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      algorithms: ["HS256"],
    });

    if (typeof payload.userId !== "string" || !isValidRole(payload.activeRole)) {
      return null;
    }

    return {
      userId: payload.userId,
      activeRole: payload.activeRole,
    };
  } catch {
    return null;
  }
}

export async function createSession(
  userId: string,
  activeRole: Role
): Promise<void> {
  const token = await signSessionToken({ userId, activeRole });
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Autentikasi kredensial menggunakan email, username, atau identifier
 * agar akun tanpa email (misalnya siswa SD) tetap dapat login.
 */
export async function authenticateUser(
  login: string,
  password: string
): Promise<Omit<AuthUser, "activeRole"> | null> {
  const trimmedLogin = login.trim();
  if (!trimmedLogin || !password) {
    return null;
  }

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: trimmedLogin, mode: "insensitive" } },
        { username: { equals: trimmedLogin, mode: "insensitive" } },
        { identifier: { equals: trimmedLogin, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      identifier: true,
      email: true,
      username: true,
      passwordHash: true,
      fullName: true,
      image: true,
      phone: true,
      address: true,
      roles: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive || user.roles.length === 0) {
    return null;
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    return null;
  }

  const { passwordHash: _passwordHash, ...safeUser } = user;
  void _passwordHash;
  return safeUser;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const session = await getSession();
  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      identifier: true,
      email: true,
      username: true,
      fullName: true,
      image: true,
      phone: true,
      address: true,
      roles: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive || user.roles.length === 0) {
    return null;
  }

  // Fallback ke role pertama jika activeRole di cookie tidak lagi dimiliki user
  const activeRole = user.roles.includes(session.activeRole)
    ? session.activeRole
    : user.roles[0];

  return {
    ...user,
    activeRole,
  };
}

export async function requireRole(allowedRoles: Role[]): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new UnauthorizedError("Sesi tidak valid atau sudah berakhir.");
  }

  const hasAllowedRole = allowedRoles.some((role) => user.roles.includes(role));
  if (!hasAllowedRole) {
    throw new ForbiddenError(
      "Anda tidak memiliki izin untuk mengakses fitur ini."
    );
  }

  return user;
}

/**
 * Mengganti role aktif pada cookie sesi untuk akun multi-role tanpa logout.
 */
export async function switchActiveRole(targetRole: Role): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new UnauthorizedError("Sesi tidak valid atau sudah berakhir.");
  }

  if (!user.roles.includes(targetRole)) {
    throw new ForbiddenError("Role tujuan tidak dimiliki oleh akun ini.");
  }

  await createSession(user.id, targetRole);

  return {
    ...user,
    activeRole: targetRole,
  };
}
