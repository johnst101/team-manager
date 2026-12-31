"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPhoneNumber } from "@/shared/phone";
import { CopyLink } from "./CopyLink";

/** Manager flow: add a minimal player (name + phone) and get an invite link. */
export function InvitePlayerForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [invite, setInvite] = useState<{
    name: string;
    url: string;
    expiresAt: string;
  } | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Capture before await: React clears currentTarget after the async boundary.
    const formElement = event.currentTarget;
    setPending(true);
    setError(null);
    setInvite(null);

    const form = new FormData(formElement);
    const response = await fetch("/api/players/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: form.get("name"), phone: form.get("phone") }),
    });
    setPending(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not create invitation.");
      return;
    }

    const body = await response.json();
    formElement.reset();
    setPhone("");
    setInvite({
      name: body.player.name,
      url: `${window.location.origin}${body.path}`,
      expiresAt: body.expiresAt,
    });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <input
          name="name"
          required
          placeholder="Player name"
          className="w-full rounded-xl border-2 border-ink/20 bg-white p-3 text-base"
        />
        <input
          name="phone"
          type="tel"
          required
          inputMode="tel"
          placeholder="(555) 123-4567"
          value={phone}
          onChange={(event) => setPhone(formatPhoneNumber(event.target.value))}
          className="w-full rounded-xl border-2 border-ink/20 bg-white p-3 text-base"
        />
        {error && <p className="text-sm font-medium text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl border-2 border-ink/20 bg-white px-4 py-3 text-base font-bold disabled:opacity-50"
        >
          {pending ? "Creating invite…" : "Create invite link"}
        </button>
      </form>

      {invite && (
        <div className="rounded-xl border-2 border-grass/30 bg-white p-3">
          <p className="mb-2 text-sm font-bold">
            Invite for {invite.name} — send this one-time link (expires in 7 days):
          </p>
          <CopyLink url={invite.url} />
        </div>
      )}
    </div>
  );
}
