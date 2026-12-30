import { createHash, randomBytes } from "node:crypto";

/** Opaque 256-bit random token for magic/invite links (URL-safe). */
export function generateLoginToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Only the SHA-256 hash of a token is stored in the database. */
export function hashLoginToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
