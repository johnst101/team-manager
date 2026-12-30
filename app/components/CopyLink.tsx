"use client";

import { useState } from "react";

/** Read-only link with a copy-to-clipboard button. */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard may be unavailable (http/non-secure context); user can select text
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <code className="block break-all rounded-xl border-2 border-ink/15 bg-white p-3 text-xs">
        {url}
      </code>
      <button
        type="button"
        onClick={copy}
        className="self-start rounded-xl bg-dirt px-3 py-2 text-sm font-bold text-white active:translate-y-px"
      >
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
