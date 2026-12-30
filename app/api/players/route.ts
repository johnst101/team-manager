import { NextResponse } from "next/server";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { rosterService } from "@/server/container";
import { errorResponse, readJsonObject } from "@/server/http/errorResponse";
import type { PlayerInput } from "@/server/services/rosterService";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }
  const players = await rosterService.listPlayers();
  return NextResponse.json(players);
}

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
    const player = await rosterService.addPlayer(body as PlayerInput);
    return NextResponse.json(player, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
