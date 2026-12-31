"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Manager control: delete a manually added game. */
export function DeleteGameButton({ gameId }: { gameId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function remove() {
    if (
      !window.confirm(
        "Delete this manually added game? RSVPs for it will also be removed.",
      )
    ) {
      return;
    }
    setPending(true);
    setError(null);
    const response = await fetch(`/api/games/${gameId}`, { method: "DELETE" });
    setPending(false);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not delete game.");
      return;
    }
    router.push("/schedule");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className="self-start rounded-xl border-2 border-red-300 bg-white px-3 py-2 text-sm font-bold text-red-700 disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Delete game"}
      </button>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
