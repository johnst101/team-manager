import { NextResponse } from "next/server";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { inviteService } from "@/server/container";
import { errorResponse } from "@/server/http/errorResponse";

export async function POST(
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
    const link = await inviteService.createLoginLink(id);
    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
