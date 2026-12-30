import { PrismaPlayerRepository } from "@/server/repositories/playerRepository";
import { RosterService } from "@/server/services/rosterService";
import { AddPlayerForm } from "./AddPlayerForm";

export const dynamic = "force-dynamic";

const service = new RosterService(new PrismaPlayerRepository());

export default async function RosterPage() {
  const players = await service.listPlayers();

  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="mb-4 text-2xl font-bold">Roster</h1>

      {players.length === 0 ? (
        <p className="mb-6 text-gray-500">No players yet. Add the first one below.</p>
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

      <AddPlayerForm />
    </main>
  );
}
