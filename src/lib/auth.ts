import { cookies } from "next/headers";
import { getDataAdapter } from "@/lib/storage";
import { Permission, PublicUser, User } from "@/types";
import { signSessionToken, verifySessionToken } from "@/lib/auth-crypto";

export const SESSION_COOKIE_NAME = "ak_session";

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _p, staffVisiblePassword: _s, ...rest } = user;
  void _p;
  void _s;
  return rest;
}

export async function createSessionCookie(user: User): Promise<{ name: string; value: string; maxAge: number }> {
  const maxAge = 60 * 60 * 24 * 14; // 14 days
  const token = signSessionToken({
    userId: user.id,
    role: user.role,
    exp: Date.now() + maxAge * 1000,
  });
  return { name: SESSION_COOKIE_NAME, value: token, maxAge };
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = await getDataAdapter().readAll();
  const user = db.users.find((u) => u.id === payload.userId && u.active);
  return user ? toPublicUser(user) : null;
}

export function hasPermission(user: PublicUser | null, permission: Permission): boolean {
  if (!user || !user.active) return false;
  if (user.role === "admin") return true;
  if (user.role === "moderator" || user.role === "editor") {
    return user.permissions.includes(permission);
  }
  return false;
}

export function isStaff(user: PublicUser | null): boolean {
  if (!user || !user.active) return false;
  return user.role === "admin" || user.role === "moderator" || user.role === "editor";
}
