import { NextResponse } from "next/server";
import {
  loginRequestService,
  requestLinkRateLimiter,
} from "@/server/container";
import { readJsonObject } from "@/server/http/errorResponse";

const WINDOW_MS = 60 * 60 * 1000;
const EMAIL_LIMIT = 5;
const IP_LIMIT = 10;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  const body = await readJsonObject(request);
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const ip = clientIp(request);

  const ipCheck = requestLinkRateLimiter.consume(
    `ip:${ip}`,
    IP_LIMIT,
    WINDOW_MS,
  );
  const emailCheck = email
    ? requestLinkRateLimiter.consume(`email:${email}`, EMAIL_LIMIT, WINDOW_MS)
    : { allowed: true };

  if (!ipCheck.allowed || !emailCheck.allowed) {
    const retryAfter = Math.max(
      ipCheck.retryAfterSeconds ?? 0,
      emailCheck.retryAfterSeconds ?? 0,
    );
    return NextResponse.json(
      {
        ok: false,
        error: "Too many login link requests. Please try again later.",
      },
      {
        status: 429,
        headers: retryAfter > 0 ? { "Retry-After": String(retryAfter) } : undefined,
      },
    );
  }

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
