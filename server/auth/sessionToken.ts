import { SignJWT, jwtVerify } from "jose";
import type { Role } from "../repositories/playerRepository";

export interface SessionUser {
  id: string;
  name: string;
  role: Role;
}

const TOKEN_TTL = "7d";
const ROLES: readonly Role[] = ["MANAGER", "CO_MANAGER", "PLAYER"];

function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set.");
  }
  return new TextEncoder().encode(secret);
}

/** Signs a stateless session token. Payload holds only id, name, and role. */
export function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ name: user.name, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(TOKEN_TTL)
    .sign(secretKey());
}

/** Verifies a session token. Returns null for expired, tampered, or malformed tokens. */
export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.role !== "string" ||
      !ROLES.includes(payload.role as Role)
    ) {
      return null;
    }
    return {
      id: payload.sub,
      name: payload.name,
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}
