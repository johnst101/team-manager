import Link from "next/link";
import { redirect } from "next/navigation";
import { ManualGameForm } from "@/app/components/ManualGameForm";
import { SyncScheduleButton } from "@/app/components/SyncScheduleButton";
import { LogoutButton } from "@/app/LogoutButton";
import { formatGameDateTime } from "@/shared/format";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { rsvpService, scheduleService } from "@/server/container";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const canManage = canManageRoster(session.role);
  const games = await scheduleService.listUpcoming();
  const rsvps = await rsvpService.listForGames(games.map((game) => game.id));

  const counts = new Map<string, { going: number; notGoing: number }>();
  const myStatus = new Map<string, "GOING" | "NOT_GOING">();
  for (const game of games) counts.set(game.id, { going: 0, notGoing: 0 });
  for (const rsvp of rsvps) {
    const entry = counts.get(rsvp.gameId);
    if (entry) {
      if (rsvp.status === "GOING") entry.going++;
      else entry.notGoing++;
    }
    if (rsvp.playerId === session.id) myStatus.set(rsvp.gameId, rsvp.status);
  }

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black">Schedule</h1>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/roster" className="font-bold text-grass-dark hover:underline">
            Roster
          </Link>
          <Link href="/me" className="font-bold text-grass-dark hover:underline">
            My profile
          </Link>
          <LogoutButton />
        </div>
      </div>

      {games.length === 0 ? (
        <p className="mb-6 text-ink/60">
          No upcoming games yet.
          {canManage ? " Sync the league calendar or add a game below." : ""}
        </p>
      ) : (
        <ul className="mb-6 flex flex-col gap-3">
          {games.map((game) => {
            const count = counts.get(game.id) ?? { going: 0, notGoing: 0 };
            const mine = myStatus.get(game.id);
            return (
              <li key={game.id}>
                <Link
                  href={`/schedule/${game.id}`}
                  className="block rounded-2xl border-2 border-ink/15 bg-white p-4 shadow-sm hover:border-grass"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-lg font-bold">
                        {game.isHome ? `vs ${game.opponent}` : `@ ${game.opponent}`}
                      </div>
                      <div className="text-sm text-ink/70">
                        {formatGameDateTime(game.startsAt)}
                      </div>
                      {game.location && (
                        <div className="text-sm text-ink/70">{game.location}</div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {game.status === "CANCELLED" && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                          Cancelled
                        </span>
                      )}
                      <span className="rounded-full border border-ink/20 px-2 py-0.5 text-xs">
                        {game.source === "LEAGUE_FEED" ? "League" : "Manual"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-medium text-grass-dark">
                      {count.going} going
                    </span>
                    <span className="text-ink/60">{count.notGoing} not going</span>
                    {mine && (
                      <span className="rounded-full bg-cream-dark px-2 py-0.5 text-xs font-bold">
                        You: {mine === "GOING" ? "Going" : "Not going"}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {canManage && (
        <div className="flex flex-col gap-3">
          <details className="rounded-2xl border-2 border-ink/15 bg-cream-dark/50 p-4">
            <summary className="cursor-pointer font-black">
              + Add a game manually
            </summary>
            <div className="mt-4">
              <ManualGameForm />
            </div>
          </details>

          <details className="rounded-2xl border-2 border-ink/15 bg-cream-dark/50 p-4">
            <summary className="cursor-pointer font-black">
              Sync league calendar
            </summary>
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-sm text-ink/70">
                Pulls games for your team from the configured iCal feed
                (LEAGUE_ICS_URL + TEAM_NAME). Safe to re-run; existing games are
                updated by UID.
              </p>
              <SyncScheduleButton />
            </div>
          </details>
        </div>
      )}

      <p className="mt-6 text-sm">
        <Link href="/" className="font-bold text-grass-dark hover:underline">
          ← Home
        </Link>
      </p>
    </main>
  );
}
