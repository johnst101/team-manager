import { NextResponse } from "next/server";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { scheduleService } from "@/server/container";
import { errorResponse } from "@/server/http/errorResponse";

export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }
  if (!canManageRoster(session.role)) {
    return NextResponse.json(
      { error: "Manager access required." },
      { status: 403 },
    );
  }

  try {
    const result = await scheduleService.syncFeed();
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
