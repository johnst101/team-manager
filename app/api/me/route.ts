import { NextResponse } from "next/server";
import { createSession, getSession } from "@/server/auth/session";
import { rosterService } from "@/server/container";
import { errorResponse, readJsonObject } from "@/server/http/errorResponse";
import type { PlayerInput } from "@/server/services/rosterService";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  try {
    const body = await readJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const player = await rosterService.updateOwnProfile(
      session.id,
      body as PlayerInput,
    );
    // Refresh the session token so the displayed name stays current.
    await createSession({ id: player.id, name: player.name, role: player.role });
    return NextResponse.json(player);
  } catch (error) {
    return errorResponse(error);
  }
}
