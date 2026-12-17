import { ActionForm } from "@/components/admin/ActionForm";
import { db, getResume } from "@/lib/db";
import type { KbEntry, Visibility } from "@/lib/types";
import { deleteKbEntry, saveKbEntry } from "../../actions";

const VIS: { id: Visibility; label: string }[] = [
  { id: "public", label: "Public: any link" },
  { id: "trusted", label: "Trusted: trusted links only" },
  { id: "private", label: "Private: note to self, never sent to the assistant" },
];

function EntryFields({ entry }: { entry?: KbEntry }) {
  const k = entry?.id ?? "new";
  return (
    <>
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <div className="grid-2">
        <div>
          <label htmlFor={`topic-${k}`}>Topic</label>
          <input id={`topic-${k}`} name="topic" required maxLength={200} defaultValue={entry?.topic} placeholder="Work authorization" />
        </div>
        <div>
          <label htmlFor={`role-${k}`}>Role (optional)</label>
          <input id={`role-${k}`} name="role" list="kb-roles" maxLength={200} defaultValue={entry?.role} placeholder="General" />
        </div>
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor={`vis-${k}`}>Who can see it</label>
        <select id={`vis-${k}`} name="visibility" defaultValue={entry?.visibility ?? "public"}>
          {VIS.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor={`body-${k}`}>Answer (Markdown)</label>
        <textarea
          id={`body-${k}`}
          name="body"
          required
          rows={entry ? 8 : 6}
          maxLength={20000}
          defaultValue={entry?.body}
          placeholder="Authorized to work in the US; no sponsorship needed."
        />
      </div>
    </>
  );
}

export default async function KnowledgeAdmin() {
  const [entries, resume] = await Promise.all([db.listKb(), getResume()]);
  const roles = resume.experience.map((j) => [j.role, j.org].filter(Boolean).join(" · "));
  const sorted = [...entries].sort((a, b) => (a.role || "").localeCompare(b.role || "") || a.topic.localeCompare(b.topic));

  return (
    <div className="stack">
      <datalist id="kb-roles">
        {roles.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
      <section className="card">
        <h2 style={{ marginTop: 0 }}>Knowledge base</h2>
        <p className="muted small" style={{ marginBottom: 0 }}>
          The assistant on your private resume page (<code>/view</code>, opened through a share link) answers <strong>only</strong> from your
          resume and these entries. One entry per role, strength, weakness, or fact that doesn&apos;t fit on a resume (work authorization,
          location, notice period…). A <em>public</em> link sees public entries; a <em>trusted</em> link also sees trusted ones. Private
          entries never reach the assistant.
        </p>
      </section>

      <ActionForm action={saveKbEntry} submitLabel="Add entry">
        <h2>New entry</h2>
        <EntryFields />
      </ActionForm>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Entries ({entries.length})</h2>
        {sorted.length === 0 ? (
          <p className="muted">No entries yet. Until you add some, the assistant can only use the resume itself.</p>
        ) : (
          <div className="stack">
            {sorted.map((e) => (
              <details key={e.id} className="kb-entry">
                <summary>
                  <strong>{e.topic}</strong> <span className="muted small">· {e.role || "General"}</span>{" "}
                  <span className="pill">{e.visibility}</span>
                </summary>
                <ActionForm action={saveKbEntry} submitLabel="Save entry" className="">
                  <EntryFields entry={e} />
                </ActionForm>
                <form action={deleteKbEntry} style={{ marginTop: 10 }}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="btn danger sm">Delete entry</button>
                </form>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
