import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ROLE_LABELS,
  type BattingSide,
  type Role,
  type ThrowingHand,
} from "@/shared/domain";
import { InvitePlayerForm } from "@/app/components/InvitePlayerForm";
import { LoginLinkButton } from "@/app/components/LoginLinkButton";
import { PlayerForm } from "@/app/components/PlayerForm";
import { LogoutButton } from "@/app/LogoutButton";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { rosterService } from "@/server/container";

export const dynamic = "force-dynamic";

export default async function RosterPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const players = await rosterService.listPlayers();
  const canManage = canManageRoster(session.role);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black">Roster</h1>
        <div className="flex items-center gap-2 text-sm">
          <Link href="/me" className="font-bold text-grass-dark hover:underline">
            My profile
          </Link>
          <LogoutButton />
        </div>
      </div>

      {players.length === 0 ? (
        <p className="mb-6 text-ink/60">No players yet.</p>
      ) : (
        <ul className="mb-6 flex flex-col gap-3">
          {players.map((player) => {
            const role = player.role as Role;
            const bats = player.bats as BattingSide | null;
            const throws = player.throws as ThrowingHand | null;
            const complete = player.positions.length >= 2 && !!player.phone;
            return (
              <li
                key={player.id}
                className="rounded-2xl border-2 border-ink/15 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {player.jerseyNumber !== null && (
                      <span className="rounded-lg bg-dirt px-2 py-0.5 text-sm font-black text-white">
                        #{player.jerseyNumber}
                      </span>
                    )}
                    <span className="text-lg font-bold">{player.name}</span>
                  </div>
                  <span className="rounded-full border border-ink/20 px-2 py-0.5 text-xs">
                    {ROLE_LABELS[role]}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink/70">
                  {player.positions.length > 0 ? (
                    <span>Prefers: {player.positions.join(" › ")}</span>
                  ) : (
                    <span className="font-medium text-dirt-dark">
                      Position preferences not set
                    </span>
                  )}
                  {(bats || throws) && (
                    <span>
                      {bats ? `Bats ${bats}` : ""}
                      {bats && throws ? " · " : ""}
                      {throws ? `Throws ${throws}` : ""}
                    </span>
                  )}
                </div>

                <div className="mt-1 text-sm text-ink/70">
                  {[player.phone, player.email].filter(Boolean).join(" · ") ||
                    "No contact info yet"}
                </div>
                {!complete && canManage && (
                  <p className="mt-1 text-xs text-dirt-dark">
                    Incomplete profile — has this player been invited yet?
                  </p>
                )}

                {canManage && (
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    <Link
                      href={`/roster/${player.id}/edit`}
                      className="rounded-lg border-2 border-ink/20 px-2 py-1 text-xs font-bold"
                    >
                      Edit
                    </Link>
                    <LoginLinkButton
                      playerId={player.id}
                      playerName={player.name}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canManage ? (
        <div className="flex flex-col gap-6">
          <section>
            <h2 className="mb-2 text-xl font-black">Add a player</h2>
            <PlayerForm
              mode="create"
              endpoint="/api/players"
              method="POST"
              submitLabel="Add player"
            />
          </section>
          <section>
            <h2 className="mb-2 text-xl font-black">Invite a new player</h2>
            <p className="mb-3 text-sm text-ink/70">
              Creates a roster spot with just a name and phone, plus a one-time
              link they can use to fill in the rest of their info.
            </p>
            <InvitePlayerForm />
          </section>
        </div>
      ) : (
        <p className="text-sm text-ink/60">
          Only managers and co-managers can edit the roster.
        </p>
      )}

      <p className="mt-6 text-sm">
        <Link href="/" className="font-bold text-grass-dark hover:underline">
          ← Home
        </Link>
      </p>
    </main>
  );
}
