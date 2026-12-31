"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { formatPhoneNumber } from "@/shared/phone";
import {
  BATTING_SIDE_LABELS,
  BATTING_SIDES,
  MIN_POSITION_PREFERENCES,
  ROLE_LABELS,
  ROLES,
  THROWING_HAND_LABELS,
  THROWING_HANDS,
  type BattingSide,
  type Position,
  type Role,
  type ThrowingHand,
} from "@/shared/domain";
import { PositionPicker } from "./PositionPicker";

export interface PlayerFormValues {
  name: string;
  phone: string;
  email: string | null;
  jerseyNumber: number | null;
  bats: BattingSide | null;
  throws: ThrowingHand | null;
  positions: string[];
  role: Role;
  active: boolean;
}

interface PlayerFormProps {
  mode: "create" | "self" | "manage";
  endpoint: string;
  method: "POST" | "PATCH";
  initial?: Partial<PlayerFormValues>;
  redirectTo?: string;
  submitLabel: string;
}

const fieldClass =
  "w-full rounded-xl border-2 border-ink/20 bg-white p-3 text-base focus:border-grass focus:outline-none";
const labelClass = "text-sm font-bold";

/** Shared form for manager add, manager edit, and player self-service profile. */
export function PlayerForm({
  mode,
  endpoint,
  method,
  initial,
  redirectTo,
  submitLabel,
}: PlayerFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [positions, setPositions] = useState<Position[]>(
    (initial?.positions ?? []) as Position[],
  );
  const [phone, setPhone] = useState(formatPhoneNumber(initial?.phone ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const values: PlayerFormValues = {
    name: initial?.name ?? "",
    phone: initial?.phone ?? "",
    email: initial?.email ?? null,
    jerseyNumber: initial?.jerseyNumber ?? null,
    bats: initial?.bats ?? null,
    throws: initial?.throws ?? null,
    positions: initial?.positions ?? [],
    role: initial?.role ?? "PLAYER",
    active: initial?.active ?? true,
  };

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (positions.length < MIN_POSITION_PREFERENCES) {
      setError(`Select at least ${MIN_POSITION_PREFERENCES} positions.`);
      return;
    }

    const form = new FormData(event.currentTarget);
    const jerseyRaw = String(form.get("jerseyNumber") ?? "").trim();
    const payload: Record<string, unknown> = {
      name: form.get("name"),
      phone: form.get("phone"),
      email: form.get("email"),
      jerseyNumber: jerseyRaw === "" ? null : Number(jerseyRaw),
      bats: form.get("bats") || null,
      throws: form.get("throws") || null,
      positions,
    };
    if (mode === "manage") {
      payload.role = form.get("role");
      payload.active = form.get("active") === "on";
    }

    setSubmitting(true);
    const response = await fetch(endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setError(body.error ?? "Could not save player.");
      return;
    }

    if (redirectTo) {
      router.push(redirectTo);
      router.refresh();
      return;
    }

    if (mode === "create") {
      formRef.current?.reset();
      setPositions([]);
      setPhone("");
    }
    setSuccess(mode === "self" ? "Profile saved." : "Player added.");
    router.refresh();
  }

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="flex flex-col gap-4 rounded-2xl border-2 border-ink/15 bg-cream-dark/60 p-4"
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="player-name" className={labelClass}>
          Name
        </label>
        <input
          id="player-name"
          name="name"
          required
          defaultValue={values.name}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="player-phone" className={labelClass}>
          Phone
        </label>
        <input
          id="player-phone"
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          inputMode="tel"
          placeholder="(555) 123-4567"
          value={phone}
          onChange={(event) => setPhone(formatPhoneNumber(event.target.value))}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="player-email" className={labelClass}>
          Email <span className="font-normal text-ink/60">(optional)</span>
        </label>
        <input
          id="player-email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={values.email ?? ""}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="player-jersey" className={labelClass}>
          Jersey number <span className="font-normal text-ink/60">(optional)</span>
        </label>
        <input
          id="player-jersey"
          name="jerseyNumber"
          type="number"
          min={0}
          max={99}
          inputMode="numeric"
          defaultValue={values.jerseyNumber ?? ""}
          className={fieldClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="player-bats" className={labelClass}>
            Bats
          </label>
          <select
            id="player-bats"
            name="bats"
            defaultValue={values.bats ?? ""}
            className={fieldClass}
          >
            <option value="">—</option>
            {BATTING_SIDES.map((side) => (
              <option key={side} value={side}>
                {BATTING_SIDE_LABELS[side]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="player-throws" className={labelClass}>
            Throws
          </label>
          <select
            id="player-throws"
            name="throws"
            defaultValue={values.throws ?? ""}
            className={fieldClass}
          >
            <option value="">—</option>
            {THROWING_HANDS.map((hand) => (
              <option key={hand} value={hand}>
                {THROWING_HAND_LABELS[hand]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === "manage" && (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="player-role" className={labelClass}>
              Role
            </label>
            <select
              id="player-role"
              name="role"
              defaultValue={values.role}
              className={fieldClass}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 self-end pb-3 text-sm font-bold">
            <input
              name="active"
              type="checkbox"
              defaultChecked={values.active}
              className="h-5 w-5"
            />
            Active
          </label>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className={labelClass}>
          Position preferences <span className="font-normal text-ink/60">(ranked, minimum 2)</span>
        </span>
        <PositionPicker value={positions} onChange={setPositions} />
      </div>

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
        disabled={submitting}
        className="rounded-xl bg-grass px-4 py-3 text-base font-bold text-white shadow-sm active:translate-y-px disabled:opacity-50"
      >
        {submitting ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
