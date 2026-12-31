"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RSVP_STATUS_LABELS, type RsvpStatus } from "@/shared/domain";

interface RsvpButtonsProps {
  gameId: string;
  current: RsvpStatus | null;
  disabled?: boolean;
}

/** One-tap RSVP for the signed-in player. */
export function RsvpButtons({ gameId, current, disabled }: RsvpButtonsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<RsvpStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function choose(status: RsvpStatus) {
    setPending(status);
    setError(null);
    const response = await fetch(`/api/games/${gameId}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setPending(null);
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not save your RSVP.");
      return;
    }
    router.refresh();
  }

  const options: RsvpStatus[] = ["GOING", "NOT_GOING"];

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3">
        {options.map((status) => {
          const selected = current === status;
          return (
            <button
              key={status}
              type="button"
              disabled={disabled || pending !== null}
              onClick={() => choose(status)}
              className={`rounded-xl border-2 px-4 py-3 text-base font-bold disabled:opacity-50 ${
                selected
                  ? status === "GOING"
                    ? "border-grass bg-grass text-white"
                    : "border-dirt bg-dirt text-white"
                  : "border-ink/20 bg-white"
              }`}
            >
              {pending === status
                ? "Saving…"
                : status === "GOING"
                  ? "I'm in"
                  : "Can't make it"}
            </button>
          );
        })}
      </div>
      {current && (
        <p className="text-sm text-ink/70">
          Your response: {RSVP_STATUS_LABELS[current]}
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
