import { cookies } from "next/headers";
import type { SessionUser } from "../../shared/domain";
import {
  signSessionToken,
  verifySessionToken,
} from "./sessionToken";

export const SESSION_COOKIE = "tm_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/** Reads and verifies the session cookie. Returns null when signed out. */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/** Issues a signed session cookie (server action / route handler only). */
export async function createSession(user: SessionUser): Promise<void> {
  const token = await signSessionToken(user);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
