import { NextResponse } from "next/server";
import { getSession } from "@/server/auth/session";
import { rsvpService } from "@/server/container";
import { errorResponse, readJsonObject } from "@/server/http/errorResponse";

export async function POST(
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

  try {
    const { id } = await params;
    const body = await readJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    const rsvp = await rsvpService.setRsvp(id, session.id, body.status);
    return NextResponse.json(rsvp);
  } catch (error) {
    return errorResponse(error);
  }
}
