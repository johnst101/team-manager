"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Manager form: add a game manually (feed sync fallback). */
export function ManualGameForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setPending(true);
    setError(null);
    setSuccess(null);

    const form = new FormData(formElement);
    const startsAtRaw = String(form.get("startsAt") ?? "");
    const endsAtRaw = String(form.get("endsAt") ?? "");
    const payload = {
      opponent: form.get("opponent"),
      isHome: form.get("isHome") === "home",
      startsAt: startsAtRaw ? new Date(startsAtRaw).toISOString() : "",
      endsAt: endsAtRaw ? new Date(endsAtRaw).toISOString() : null,
      location: form.get("location"),
      league: form.get("league"),
      notes: form.get("notes"),
    };

    const response = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setPending(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not add game.");
      return;
    }
    formElement.reset();
    setSuccess("Game added.");
    router.refresh();
  }

  const fieldClass =
    "w-full rounded-xl border-2 border-ink/20 bg-white p-3 text-base";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm font-bold">
          Opponent
          <input name="opponent" required className={fieldClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          Home / Away
          <select name="isHome" defaultValue="home" className={fieldClass}>
            <option value="home">Home (vs.)</option>
            <option value="away">Away (@)</option>
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Start
        <input name="startsAt" type="datetime-local" required className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        End <span className="font-normal text-ink/60">(optional)</span>
        <input name="endsAt" type="datetime-local" className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Location <span className="font-normal text-ink/60">(optional)</span>
        <input name="location" className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        League <span className="font-normal text-ink/60">(optional)</span>
        <input name="league" className={fieldClass} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-bold">
        Notes <span className="font-normal text-ink/60">(optional)</span>
        <textarea name="notes" rows={2} className={fieldClass} />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="text-sm font-medium text-grass-dark">
          {success}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-grass px-4 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {pending ? "Adding…" : "Add game"}
      </button>
    </form>
  );
}
