import { NextResponse } from "next/server";
import { loginRequestService } from "@/server/container";
import { readJsonObject } from "@/server/http/errorResponse";

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  const email = typeof body?.email === "string" ? body.email : "";

  try {
    const baseUrl = process.env.APP_URL ?? new URL(request.url).origin;
    await loginRequestService.requestLink(email, baseUrl);
  } catch (error) {
    console.error("[request-link] failed to send login link", error);
  }

  // Always the same response, whether or not the email is on file.
  return NextResponse.json({
    ok: true,
    message:
      "If that email is on file, a login link is on its way. Check your inbox.",
  });
}
