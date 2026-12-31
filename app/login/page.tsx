import Link from "next/link";
import { redirect } from "next/navigation";
import { RequestLoginLinkForm } from "@/app/components/RequestLoginLinkForm";
import { getSession } from "@/server/auth/session";

export default async function LoginPage() {
  if (await getSession()) {
    redirect("/roster");
  }

  return (
    <main className="mx-auto max-w-sm p-4">
      <h1 className="mb-3 text-2xl font-black">Sign in</h1>
      <div className="flex flex-col gap-4 rounded-2xl border-2 border-ink/15 bg-white p-4 text-sm leading-relaxed">
        <p>
          No password needed. Enter the email address on your profile and
          we&apos;ll send you a one-time login link.
        </p>
        <RequestLoginLinkForm />
        <p className="text-ink/70">
          No email on file? Ask a manager or co-manager for a login link. Links
          expire after 7 days and work once.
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
