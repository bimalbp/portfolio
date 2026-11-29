"use client";

import { useState } from "react";
import { uploadImage } from "./upload";

/** A form field holding an image URL, with upload + preview. */
export function ImageField({ name, label, defaultValue }: { name: string; label: string; defaultValue?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <div className="field">
      <label>{label}</label>
      <input type="hidden" name={name} value={url} />
      {url && <img src={url} alt="" style={{ maxHeight: 160, borderRadius: "var(--radius)", marginBottom: 8 }} />}
      <div className="row">
        <label className="btn ghost sm" style={{ margin: 0, fontWeight: 600 }}>
          {busy ? "Uploading…" : url ? "Replace image" : "Upload image"}
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              setError("");
              try {
                setUrl(await uploadImage(f));
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {url && (
          <button type="button" className="btn ghost sm" onClick={() => setUrl("")}>
            Remove
          </button>
        )}
      </div>
      {error && <p className="error small">{error}</p>}
    </div>
  );
}
