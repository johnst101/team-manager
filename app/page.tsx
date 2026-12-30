import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl p-4">
      <h1 className="mb-2 text-3xl font-bold">Team Manager</h1>
      <p className="mb-6 text-gray-600">
        Roster, schedule, RSVPs, and live stats for our softball team.
      </p>
      <nav className="flex flex-col gap-2">
        <Link href="/roster" className="rounded-lg border p-4 font-medium hover:bg-gray-50">
          Roster →
        </Link>
      </nav>
    </main>
  );
}
