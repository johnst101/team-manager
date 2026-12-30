import { NextResponse } from "next/server";
import { PrismaPlayerRepository } from "@/server/repositories/playerRepository";
import { RosterService } from "@/server/services/rosterService";

const service = new RosterService(new PrismaPlayerRepository());

export async function GET() {
  const players = await service.listPlayers();
  return NextResponse.json(players);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    // Role is intentionally not accepted from the client: new players always
    // default to PLAYER. Role changes require manager auth (future milestone).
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
