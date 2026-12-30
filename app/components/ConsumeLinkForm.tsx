"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Redeems a one-time login link on an explicit button click (never on GET). */
export function ConsumeLinkForm({ token, name }: { token: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function continueToApp() {
    setPending(true);
    setError(null);
    const response = await fetch("/api/auth/link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    setPending(false);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "This login link is invalid or expired.");
      return;
    }
    router.replace("/me");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={continueToApp}
        disabled={pending}
        className="rounded-xl bg-grass px-4 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {pending ? "Signing in…" : `Continue as ${name}`}
      </button>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
