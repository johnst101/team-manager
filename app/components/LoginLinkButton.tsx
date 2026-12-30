"use client";

import { useState } from "react";
import { CopyLink } from "./CopyLink";

/** Manager control: generate a fresh one-time login link for an existing player. */
export function LoginLinkButton({ playerId, playerName }: { playerId: string; playerName: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function createLink() {
    setPending(true);
    setError(null);
    const response = await fetch(`/api/players/${playerId}/login-link`, {
      method: "POST",
    });
    setPending(false);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not create login link.");
      return;
    }
    const body = await response.json();
    setUrl(`${window.location.origin}${body.path}`);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={createLink}
        disabled={pending}
        className="rounded-lg border-2 border-ink/20 px-2 py-1 text-xs font-bold disabled:opacity-50"
      >
        {pending ? "Creating…" : "Login link"}
      </button>
      {error && <p className="text-xs text-red-700">{error}</p>}
      {url && (
        <div className="rounded-xl bg-cream p-2">
          <p className="mb-1 text-xs font-bold">
            Send this one-time link to {playerName} (expires in 7 days):
          </p>
          <CopyLink url={url} />
        </div>
      )}
    </div>
  );
}
