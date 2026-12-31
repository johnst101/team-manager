import { NextResponse } from "next/server";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { scheduleService } from "@/server/container";
import { errorResponse, readJsonObject } from "@/server/http/errorResponse";
import type { ManualGameInput } from "@/server/services/scheduleService";

export async function POST(request: Request) {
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
    const body = await readJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const game = await scheduleService.createManualGame(
      body as ManualGameInput,
    );
    return NextResponse.json(game, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
