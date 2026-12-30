import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PlayerForm } from "@/app/components/PlayerForm";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { rosterService } from "@/server/container";
import { NotFoundError } from "@/server/domain/errors";

export const dynamic = "force-dynamic";

export default async function EditPlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (!canManageRoster(session.role)) {
    redirect("/roster");
  }

  const { id } = await params;
  let player;
  try {
    player = await rosterService.getPlayer(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-black">Edit {player.name}</h1>
      <PlayerForm
        mode="manage"
        endpoint={`/api/players/${player.id}`}
        method="PATCH"
        initial={player}
        redirectTo="/roster"
        submitLabel="Save player"
      />
      <p className="mt-6 text-sm">
        <Link href="/roster" className="font-bold text-grass-dark hover:underline">
          ← Back to roster
        </Link>
      </p>
    </main>
  );
}
