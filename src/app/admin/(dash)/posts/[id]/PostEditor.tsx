"use client";

import { useState } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { ImageField } from "@/components/admin/ImageField";
import { uploadImage } from "@/components/admin/upload";
import { md } from "@/lib/markdown";
import type { Post } from "@/lib/types";
import { savePost } from "../../../actions";

export function PostEditor({ post }: { post: Post | null }) {
  const [body, setBody] = useState(post?.body ?? "");
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);

  return (
    <ActionForm action={savePost} submitLabel="Save post">
      <input type="hidden" name="id" value={post?.id ?? ""} />
      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" name="title" defaultValue={post?.title} required />
      </div>
      <div className="grid-2" style={{ marginTop: 14 }}>
        <div>
          <label htmlFor="slug">URL slug (optional)</label>
          <input id="slug" name="slug" defaultValue={post?.slug} placeholder="auto from title" />
        </div>
        <div>
          <label htmlFor="tags">Tags (comma separated)</label>
          <input id="tags" name="tags" defaultValue={post?.tags.join(", ")} />
        </div>
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="excerpt">Excerpt (optional)</label>
        <input id="excerpt" name="excerpt" defaultValue={post?.excerpt} maxLength={300} />
      </div>
      <ImageField name="coverImage" label="Cover image" defaultValue={post?.coverImage} />
      <div className="field">
        <div className="row" style={{ marginBottom: 6 }}>
          <label htmlFor="body" style={{ margin: 0 }}>
            Body (Markdown)
          </label>
          <span className="spacer" />
          <label className="btn ghost sm" style={{ margin: 0 }}>
            {uploading ? "Uploading…" : "Insert image"}
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploading(true);
                try {
                  const url = await uploadImage(f);
                  setBody((b) => `${b}\n\n![](${url})\n`);
                } finally {
                  setUploading(false);
                }
              }}
            />
          </label>
          <button type="button" className="btn ghost sm" onClick={() => setPreview((p) => !p)}>
            {preview ? "Edit" : "Preview"}
          </button>
        </div>
        <input type="hidden" name="body" value={body} />
        {preview ? (
          <div className="prose card" dangerouslySetInnerHTML={{ __html: md(body) }} />
        ) : (
          <textarea id="body" rows={18} value={body} onChange={(e) => setBody(e.target.value)} />
        )}
      </div>
      <label className="row" style={{ marginTop: 14, gap: 8 }}>
        <input type="checkbox" name="published" defaultChecked={post?.published ?? false} />
        Published (visible on Ramblings)
      </label>
    </ActionForm>
  );
}
