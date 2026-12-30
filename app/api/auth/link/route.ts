import { NextResponse } from "next/server";
import { createSession } from "@/server/auth/session";
import { loginLinkService } from "@/server/container";
import { readJsonObject } from "@/server/http/errorResponse";

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  if (!body) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  const user = await loginLinkService.consume(token);
  if (!user) {
    return NextResponse.json(
      { error: "This login link is invalid, expired, or already used." },
      { status: 401 },
    );
  }

  await createSession(user);
  return NextResponse.json({ user });
}
