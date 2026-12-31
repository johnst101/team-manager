import Link from "next/link";
import { redirect } from "next/navigation";
import { PlayerForm } from "@/app/components/PlayerForm";
import { LogoutButton } from "@/app/LogoutButton";
import { canManageRoster } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { rosterService } from "@/server/container";

export const dynamic = "force-dynamic";

export default async function MyProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const player = await rosterService.getPlayer(session.id);
  const incomplete =
    player.positions.length < 2 || !player.phone || !player.bats || !player.throws;

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-black">My profile</h1>
        <LogoutButton />
      </div>

      {incomplete && (
        <p className="mb-4 rounded-xl border-2 border-dirt/40 bg-white p-3 text-sm">
          Your profile is missing some info — add a phone number, bats/throws,
          and at least 2 position preferences.
        </p>
      )}

      <PlayerForm
        mode="self"
        endpoint="/api/me"
        method="PATCH"
        initial={player}
        submitLabel="Save profile"
      />

      <nav className="mt-6 flex items-center justify-between text-sm">
        <Link href="/" className="font-bold text-grass-dark hover:underline">
          ← Home
        </Link>
        <span className="flex gap-3">
          <Link href="/schedule" className="font-bold text-grass-dark hover:underline">
            Schedule
          </Link>
          <Link href="/roster" className="font-bold text-grass-dark hover:underline">
            Roster →
          </Link>
        </span>
      </nav>
      {canManageRoster(session.role) && (
        <p className="mt-2 text-xs text-ink/60">Signed in with manager access.</p>
      )}
    </main>
  );
}
