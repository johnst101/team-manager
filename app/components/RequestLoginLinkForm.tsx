"use client";

import { useState } from "react";

/** Self-service login link request (link is emailed to the address on file). */
export function RequestLoginLinkForm() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);

    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/request-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email") }),
    });
    setPending(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(
        body.error ?? "Could not request a login link. Please try again.",
      );
      return;
    }
    const body = await response.json().catch(() => ({}));
    setMessage(body.message ?? "Check your email for a login link.");
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="Email on file"
        className="w-full rounded-xl border-2 border-ink/20 bg-white p-3 text-base"
      />
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm font-medium text-grass-dark">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-grass px-4 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {pending ? "Sending…" : "Email me a login link"}
      </button>
    </form>
  );
}
