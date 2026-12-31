import { NextResponse } from "next/server";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { rosterService } from "@/server/container";
import { errorResponse, readJsonObject } from "@/server/http/errorResponse";
import type { PlayerInput } from "@/server/services/rosterService";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
    const { id } = await params;
    const body = await readJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const player = await rosterService.updatePlayer(
      id,
      body as PlayerInput,
      session.id,
    );
    return NextResponse.json(player);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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
    const { id } = await params;
    await rosterService.deletePlayer(id, session.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
