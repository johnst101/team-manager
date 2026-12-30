"use client";

import {
  POSITION_LABELS,
  POSITIONS,
  type Position,
} from "@/shared/domain";

interface PositionPickerProps {
  value: Position[];
  onChange: (next: Position[]) => void;
}

/** Ranked single positions picker; each position selectable once, order = rank. */
export function PositionPicker({ value, onChange }: PositionPickerProps) {
  const remaining = POSITIONS.filter((p) => !value.includes(p));

  function add(position: Position) {
    onChange([...value, position]);
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function move(index: number, delta: -1 | 1) {
    const next = [...value];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length === 0 ? (
        <p className="text-sm text-ink/60">
          No positions selected yet. Add at least 2 in order of preference.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {value.map((position, index) => (
            <li
              key={position}
              className="flex items-center gap-2 rounded-xl border-2 border-ink/15 bg-white p-2"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-dirt text-sm font-bold text-white">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {POSITION_LABELS[position]}
              </span>
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label={`Move ${position} up`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/20 text-base disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === value.length - 1}
                aria-label={`Move ${position} down`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/20 text-base disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`Remove ${position}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-300 text-base text-red-600"
              >
                ×
              </button>
            </li>
          ))}
        </ol>
      )}

      <select
        value=""
        disabled={remaining.length === 0}
        onChange={(event) => {
          if (event.target.value) add(event.target.value as Position);
        }}
        aria-label="Add a position to the ranked list"
        className="w-full rounded-xl border-2 border-ink/20 bg-white p-3 text-base disabled:opacity-50"
      >
        <option value="">
          {remaining.length === 0 ? "All positions selected" : "Add a position…"}
        </option>
        {remaining.map((position) => (
          <option key={position} value={position}>
            {POSITION_LABELS[position]}
          </option>
        ))}
      </select>
    </div>
  );
}
