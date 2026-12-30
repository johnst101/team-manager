import { NextResponse } from "next/server";
import { BcryptPasswordHasher } from "@/server/auth/passwordHasher";
import { createSession } from "@/server/auth/session";
import { PrismaPlayerRepository } from "@/server/repositories/playerRepository";
import { AuthService } from "@/server/services/authService";

const authService = new AuthService(
  new PrismaPlayerRepository(),
  new BcryptPasswordHasher(),
);

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { email, password } = (body ?? {}) as {
    email?: unknown;
    password?: unknown;
  };
  if (typeof email !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const user = await authService.login(email, password);
  if (!user) {
    // Same message for unknown email / wrong password / inactive: no enumeration.
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  await createSession({ id: user.id, name: user.name, role: user.role });
  return NextResponse.json({ user });
}
