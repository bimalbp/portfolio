"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { uploadImage } from "@/components/admin/upload";
import { addPic } from "../../actions";

export function PicUploader() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [caption, setCaption] = useState("");

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    for (let i = 0; i < list.length; i++) {
      setStatus(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const url = await uploadImage(list[i]);
        await addPic(url, caption);
      } catch (err) {
        setStatus(`Failed on ${list[i].name}: ${(err as Error).message}`);
        return;
      }
    }
    setStatus(`Added ${list.length} picture${list.length > 1 ? "s" : ""}.`);
    setCaption("");
    router.refresh();
  }

  return (
    <div className="card">
      <h2>Add pictures</h2>
      <div className="field">
        <label htmlFor="cap">Caption (optional, applies to this upload)</label>
        <input id="cap" value={caption} onChange={(e) => setCaption(e.target.value)} />
      </div>
      <label className="btn" style={{ marginTop: 14, display: "inline-flex" }}>
        Choose images
        <input type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      </label>
      {status && <p className="muted">{status}</p>}
    </div>
  );
}
