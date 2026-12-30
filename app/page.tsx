import Link from "next/link";
import { LogoutButton } from "./LogoutButton";
import { getSession } from "@/server/auth/session";

export default async function Home() {
  const session = await getSession();

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h1 className="text-3xl font-bold">Team Manager</h1>
        {session && <LogoutButton />}
      </div>
      {session ? (
        <p className="mb-6 text-sm text-gray-600">
          Signed in as {session.name} ({session.role})
        </p>
      ) : (
        <p className="mb-6 text-gray-600">
          Roster, schedule, RSVPs, and live stats for our softball team.
        </p>
      )}
      <nav className="flex flex-col gap-2">
        <Link href="/roster" className="rounded-lg border p-4 font-medium hover:bg-gray-50">
          Roster →
        </Link>
        {!session && (
          <Link href="/login" className="rounded-lg border p-4 font-medium hover:bg-gray-50">
            Sign in →
          </Link>
        )}
      </nav>
    </main>
  );
}
