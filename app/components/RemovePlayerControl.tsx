"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface RemovePlayerControlProps {
  playerId: string;
  playerName: string;
  active: boolean;
}

/**
 * Player card removal controls.
 * Active: Remove → choose Deactivate (kept, can be reactivated) or Delete permanently.
 * Inactive: Reactivate or Delete permanently.
 */
export function RemovePlayerControl({
  playerId,
  playerName,
  active,
}: RemovePlayerControlProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState<"active" | "deactivate" | "delete" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  async function run(
    action: "active" | "deactivate" | "delete",
    request: () => Promise<Response>,
  ) {
    setPending(action);
    setError(null);
    const response = await request();
    setPending(null);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not update player.");
      return;
    }
    setConfirming(false);
    router.refresh();
  }

  function setActive(nextActive: boolean) {
    return fetch(`/api/players/${playerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: nextActive }),
    });
  }

  function deleteForever() {
    return fetch(`/api/players/${playerId}`, { method: "DELETE" });
  }

  if (!active) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => run("active", () => setActive(true))}
            className="rounded-lg border-2 border-grass/40 px-2 py-1 text-xs font-bold text-grass-dark disabled:opacity-50"
          >
            {pending === "active" ? "Reactivating…" : "Reactivate"}
          </button>
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => {
              if (
                window.confirm(
                  `Permanently delete ${playerName}? This cannot be undone — they would need a new invitation to return.`,
                )
              ) {
                void run("delete", deleteForever);
              }
            }}
            className="rounded-lg border-2 border-red-300 px-2 py-1 text-xs font-bold text-red-700 disabled:opacity-50"
          >
            {pending === "delete" ? "Deleting…" : "Delete permanently"}
          </button>
        </div>
        {error && <p className="text-xs text-red-700">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-lg border-2 border-ink/20 px-2 py-1 text-xs font-bold"
        >
          Remove
        </button>
      ) : (
        <div className="flex flex-col gap-2 rounded-xl border-2 border-ink/15 bg-cream p-2">
          <p className="text-xs font-bold">Remove {playerName} from the team?</p>
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => run("deactivate", () => setActive(false))}
            className="rounded-lg bg-dirt px-2 py-1.5 text-xs font-bold text-white disabled:opacity-50"
          >
            {pending === "deactivate" ? "Deactivating…" : "Deactivate (keep info & history)"}
          </button>
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => {
              if (
                window.confirm(
                  `Permanently delete ${playerName}? This cannot be undone — they would need a new invitation to return.`,
                )
              ) {
                void run("delete", deleteForever);
              }
            }}
            className="rounded-lg border-2 border-red-300 bg-white px-2 py-1.5 text-xs font-bold text-red-700 disabled:opacity-50"
          >
            {pending === "delete" ? "Deleting…" : "Delete permanently"}
          </button>
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => setConfirming(false)}
            className="rounded-lg px-2 py-1 text-xs font-bold text-ink/60"
          >
            Cancel
          </button>
          {error && <p className="text-xs text-red-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
