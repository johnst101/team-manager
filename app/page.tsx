import Link from "next/link";
import { LogoutButton } from "./LogoutButton";
import { getSession } from "@/server/auth/session";

export default async function Home() {
  const session = await getSession();

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-4">
      <div className="rounded-3xl border-2 border-ink/15 bg-grass p-6 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-white/70">
              Backyard league HQ
            </p>
            <h1 className="text-3xl font-black tracking-tight">Team Manager ⚾</h1>
          </div>
          {session && <LogoutButton />}
        </div>
        {session ? (
          <p className="mt-3 text-sm text-white/85">
            Signed in as {session.name}
          </p>
        ) : (
          <p className="mt-3 text-sm text-white/85">
            Roster, schedule, RSVPs, and live stats for our softball team.
          </p>
        )}
      </div>

      <nav className="flex flex-col gap-3">
        <Link
          href="/schedule"
          className="rounded-2xl border-2 border-ink/15 bg-white p-4 text-lg font-bold shadow-sm hover:border-grass"
        >
          Schedule &amp; RSVP →
        </Link>
        <Link
          href="/roster"
          className="rounded-2xl border-2 border-ink/15 bg-white p-4 text-lg font-bold shadow-sm hover:border-grass"
        >
          Roster →
        </Link>
        {session ? (
          <Link
            href="/me"
            className="rounded-2xl border-2 border-ink/15 bg-white p-4 text-lg font-bold shadow-sm hover:border-grass"
          >
            My profile →
          </Link>
        ) : (
          <Link
            href="/login"
            className="rounded-2xl border-2 border-ink/15 bg-white p-4 text-lg font-bold shadow-sm hover:border-grass"
          >
            How to sign in →
          </Link>
        )}
      </nav>
    </main>
  );
}
