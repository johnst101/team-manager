"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AddPlayerForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/players", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        phone: form.get("phone"),
        positions: String(form.get("positions") ?? "")
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
      }),
    });

    setSubmitting(false);
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "Failed to add player.");
      return;
    }

    event.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-lg border p-4">
      <h2 className="font-semibold">Add player</h2>
      <input name="name" required placeholder="Name" className="rounded border p-3 text-base" />
      <input name="email" type="email" placeholder="Email (optional)" className="rounded border p-3 text-base" />
      <input name="phone" type="tel" placeholder="Phone (optional)" className="rounded border p-3 text-base" />
      <input
        name="positions"
        placeholder="Preferred positions, e.g. P, SS, CF"
        className="rounded border p-3 text-base"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-blue-600 p-3 text-base font-medium text-white disabled:opacity-50"
      >
        {submitting ? "Adding…" : "Add player"}
      </button>
    </form>
  );
}
