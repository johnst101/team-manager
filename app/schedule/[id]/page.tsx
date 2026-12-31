import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeleteGameButton } from "@/app/components/DeleteGameButton";
import { RsvpButtons } from "@/app/components/RsvpButtons";
import { SendPromptButton } from "@/app/components/SendPromptButton";
import { formatGameDateTime } from "@/shared/format";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import {
  rosterService,
  rsvpService,
  scheduleService,
} from "@/server/container";
import { NotFoundError } from "@/server/domain/errors";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  let game;
  try {
    game = await scheduleService.getGame(id);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  const canManage = canManageRoster(session.role);
  const rsvps = await rsvpService.listForGame(game.id);
  const myRsvp = rsvps.find((rsvp) => rsvp.playerId === session.id);
  const going = rsvps.filter((rsvp) => rsvp.status === "GOING");
  const notGoing = rsvps.filter((rsvp) => rsvp.status === "NOT_GOING");

  let noResponse: { id: string; name: string }[] = [];
  if (canManage) {
    const activePlayers = await rosterService.listPlayers();
    noResponse = activePlayers
      .filter((player) => !rsvps.some((rsvp) => rsvp.playerId === player.id))
      .map((player) => ({ id: player.id, name: player.name }));
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4">
        <Link href="/schedule" className="text-sm font-bold text-grass-dark hover:underline">
          ← Schedule
        </Link>
      </div>

      <section className="rounded-2xl border-2 border-ink/15 bg-white p-4">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-2xl font-black">
            {game.isHome ? `vs ${game.opponent}` : `@ ${game.opponent}`}
          </h1>
          {game.status === "CANCELLED" && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
              Cancelled
            </span>
          )}
        </div>
        <p className="mt-2 text-base font-medium">
          {formatGameDateTime(game.startsAt)}
        </p>
        {game.location && <p className="text-sm text-ink/70">{game.location}</p>}
        {game.league && <p className="text-sm text-ink/70">{game.league}</p>}
        {game.notes && <p className="mt-2 text-sm">{game.notes}</p>}
        <p className="mt-2 text-xs text-ink/50">
          {game.source === "LEAGUE_FEED" ? "From league calendar" : "Manually added"}
        </p>

        {game.status === "CANCELLED" && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
            This game has been cancelled.
          </p>
        )}

        <div className="mt-4">
          <h2 className="mb-2 text-lg font-black">Are you coming?</h2>
          <RsvpButtons
            gameId={game.id}
            current={myRsvp?.status ?? null}
            disabled={game.status === "CANCELLED"}
          />
        </div>
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border-2 border-ink/15 bg-white p-4">
          <h2 className="font-black text-grass-dark">Going ({going.length})</h2>
          <ul className="mt-2 text-sm">
            {going.length === 0 ? (
              <li className="text-ink/60">Nobody yet.</li>
            ) : (
              going.map((rsvp) => <li key={rsvp.id}>{rsvp.playerName}</li>)
            )}
          </ul>
        </div>
        <div className="rounded-2xl border-2 border-ink/15 bg-white p-4">
          <h2 className="font-black text-dirt-dark">Not going ({notGoing.length})</h2>
          <ul className="mt-2 text-sm">
            {notGoing.length === 0 ? (
              <li className="text-ink/60">Nobody yet.</li>
            ) : (
              notGoing.map((rsvp) => <li key={rsvp.id}>{rsvp.playerName}</li>)
            )}
          </ul>
        </div>
      </section>

      {canManage && (
        <section className="mt-4 rounded-2xl border-2 border-ink/15 bg-cream-dark/50 p-4">
          <h2 className="mb-3 font-black">Manager actions</h2>
          <div className="flex flex-col gap-4">
            {game.status !== "CANCELLED" && <SendPromptButton gameId={game.id} />}
            {game.rsvpPromptSentAt && (
              <p className="text-xs text-ink/60">
                Last RSVP prompt sent: {formatGameDateTime(game.rsvpPromptSentAt)}
              </p>
            )}
            {game.source === "MANUAL" && <DeleteGameButton gameId={game.id} />}
          </div>

          <div className="mt-4">
            <h3 className="font-bold">No response yet ({noResponse.length})</h3>
            <ul className="mt-1 text-sm text-ink/70">
              {noResponse.length === 0 ? (
                <li>Everyone has responded.</li>
              ) : (
                noResponse.map((player) => <li key={player.id}>{player.name}</li>)
              )}
            </ul>
          </div>
        </section>
      )}
    </main>
  );
}
