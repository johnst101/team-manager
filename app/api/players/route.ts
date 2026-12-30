import { NextResponse } from "next/server";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { PrismaPlayerRepository } from "@/server/repositories/playerRepository";
import { RosterService } from "@/server/services/rosterService";

const service = new RosterService(new PrismaPlayerRepository());

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }
  const players = await service.listPlayers();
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
    const body = await request.json();
    // Role is intentionally not accepted from the client: new players always
    // default to PLAYER. Role changes are a manager-only flow (future).
    const player = await service.addPlayer({
      name: typeof body.name === "string" ? body.name : "",
      email: body.email,
      phone: body.phone,
      positions: body.positions,
    });
    return NextResponse.json(player, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid request." },
      { status: 400 },
    );
  }
}
