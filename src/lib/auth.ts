import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "./prisma";
import {
  SESSION_COOKIE,
  createSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./session";

export type { SessionPayload };
export { createSessionToken, verifySessionToken };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireUser() {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Unauthorized");
  }

  const prisma = await db();
  const existing = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  if (existing) {
    return existing;
  }

  // On Netlify the SQLite file lives in /tmp and is wiped between functions.
  // Recreate the user from the signed session so API calls keep working.
  const byEmail = await prisma.user.findUnique({
    where: { email: session.email },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  if (byEmail) {
    return byEmail;
  }

  const placeholder = await hashPassword(`session-restore:${session.userId}`);
  try {
    return await prisma.user.create({
      data: {
        id: session.userId,
        name: session.name,
        email: session.email,
        password: placeholder,
      },
      select: { id: true, name: true, email: true, createdAt: true },
    });
  } catch {
    const retry = await prisma.user.findFirst({
      where: { OR: [{ id: session.userId }, { email: session.email }] },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    if (!retry) {
      throw new AuthError("Unauthorized");
    }
    return retry;
  }
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}
