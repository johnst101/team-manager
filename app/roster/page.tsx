import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "../LogoutButton";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { PrismaPlayerRepository } from "@/server/repositories/playerRepository";
import { RosterService } from "@/server/services/rosterService";
import { AddPlayerForm } from "./AddPlayerForm";

export const dynamic = "force-dynamic";

const service = new RosterService(new PrismaPlayerRepository());

export default async function RosterPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const players = await service.listPlayers();
  const canManage = canManageRoster(session.role);

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Roster</h1>
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <span>
            {session.name} · {session.role}
          </span>
          <LogoutButton />
        </div>
      </div>

      {players.length === 0 ? (
        <p className="mb-6 text-gray-500">No players yet.</p>
      ) : (
        <ul className="mb-6 divide-y divide-gray-200">
          {players.map((player) => (
            <li key={player.id} className="py-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{player.name}</span>
                <span className="text-xs text-gray-500">{player.role}</span>
              </div>
              <div className="text-sm text-gray-600">
                {[player.email, player.phone].filter(Boolean).join(" · ") || "No contact info"}
              </div>
              {player.positions.length > 0 && (
                <div className="text-sm text-gray-600">
                  Prefers: {player.positions.join(", ")}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {canManage ? (
        <AddPlayerForm />
      ) : (
        <p className="text-sm text-gray-500">
          Only managers and co-managers can edit the roster.
        </p>
      )}

      <p className="mt-6 text-sm">
        <Link href="/" className="text-blue-600 hover:underline">
          ← Home
        </Link>
      </p>
    </main>
  );
}
