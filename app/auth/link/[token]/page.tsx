import Link from "next/link";
import { ConsumeLinkForm } from "@/app/components/ConsumeLinkForm";
import { loginLinkService } from "@/server/container";

export const dynamic = "force-dynamic";

export default async function LoginLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const user = await loginLinkService.inspect(token);

  return (
    <main className="mx-auto max-w-sm p-4">
      <h1 className="mb-3 text-2xl font-black">Team Manager ⚾</h1>
      {user ? (
        <div className="flex flex-col gap-4">
          <p className="text-base">
            Hi <strong>{user.name}</strong>! Tap below to sign in on this device.
            This link will stop working after you use it.
          </p>
          <ConsumeLinkForm token={token} name={user.name} />
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-ink/15 bg-white p-4 text-sm">
          <p className="font-bold">This login link is invalid or expired.</p>
          <p className="mt-2 text-ink/70">
            Links expire after 7 days and work once. Ask a manager or co-manager
            for a fresh one.
          </p>
          <p className="mt-4">
            <Link href="/" className="font-bold text-grass-dark hover:underline">
              ← Home
            </Link>
          </p>
        </div>
      )}
    </main>
  );
}
