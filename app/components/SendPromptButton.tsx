"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Manager control: send an RSVP prompt to GroupMe now. */
export function SendPromptButton({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function send() {
    setPending(true);
    setError(null);
    setMessage(null);
    const response = await fetch(`/api/games/${gameId}/prompt`, {
      method: "POST",
    });
    setPending(false);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error ?? "Could not send prompt.");
      return;
    }
    if (!body.sent) {
      setError(body.skippedReason ?? "Prompt was not sent.");
      return;
    }
    setMessage("RSVP prompt sent to GroupMe.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={send}
        disabled={pending}
        className="self-start rounded-xl border-2 border-ink/20 bg-white px-3 py-2 text-sm font-bold disabled:opacity-50"
      >
        {pending ? "Sending…" : "Send RSVP prompt"}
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
