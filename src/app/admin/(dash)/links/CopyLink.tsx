"use client";

import { useEffect, useState } from "react";

/** Shows the full share URL for this site's origin, with a copy button. */
export function CopyLink({ path, label }: { path: string; label: string }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = origin + path;
  return (
    <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
      <input readOnly value={url} aria-label={`Share link for ${label}`} onFocus={(e) => e.currentTarget.select()} style={{ minWidth: 0 }} />
      <button
        type="button"
        className="btn ghost sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {}
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
