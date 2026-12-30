import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";

export default async function LoginPage() {
  if (await getSession()) {
    redirect("/roster");
  }

  return (
    <main className="mx-auto max-w-sm p-4">
      <h1 className="mb-3 text-2xl font-black">Sign in</h1>
      <div className="rounded-2xl border-2 border-ink/15 bg-white p-4 text-sm leading-relaxed">
        <p>
          No password needed — ask a manager or co-manager for a one-time login
          link. Open the link on this device and tap{" "}
          <strong>Continue</strong>.
        </p>
        <p className="mt-3 text-ink/70">
          Links expire after 7 days and work once. If yours has expired, ask for
          a fresh one.
        </p>
      </div>
      <p className="mt-4 text-sm">
        <Link href="/" className="font-bold text-grass-dark hover:underline">
          ← Home
        </Link>
      </p>
    </main>
  );
}
