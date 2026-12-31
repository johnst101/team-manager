"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Manager control: trigger league calendar sync now. */
export function SyncScheduleButton() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function sync() {
    setPending(true);
    setError(null);
    setMessage(null);
    const response = await fetch("/api/schedule/sync", { method: "POST" });
    setPending(false);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error ?? "Calendar sync failed.");
      return;
    }
    setMessage(
      `Synced: ${body.matched} matched (${body.created} new, ${body.updated} updated, ${body.unchanged} unchanged).`,
    );
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={sync}
        disabled={pending}
        className="self-start rounded-xl border-2 border-ink/20 bg-white px-3 py-2 text-sm font-bold disabled:opacity-50"
      >
        {pending ? "Syncing calendar…" : "Sync league calendar"}
      </button>
      {message && (
        <p role="status" className="text-sm font-medium text-grass-dark">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
