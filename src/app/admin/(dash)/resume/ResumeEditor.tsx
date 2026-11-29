"use client";

import { useState, useTransition } from "react";
import type { Resume, ResumeEntry } from "@/lib/types";
import { type ActionState, saveResume } from "../../actions";

const blankJob: ResumeEntry = { role: "", org: "", location: "", start: "", end: "", bullets: [] };

export function ResumeEditor({ initial }: { initial: Resume }) {
  const [r, setR] = useState<Resume>(initial);
  const [state, setState] = useState<ActionState>();
  const [pending, start] = useTransition();

  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<{ text: string; error?: boolean } | null>(null);

  async function importFile(file: File) {
    setImporting(true);
    setImportMsg(null);
    setState(undefined);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/parse-resume", { method: "POST", body });
      const data = (await res.json()) as { resume?: Omit<Resume, "agentNotes">; error?: string };
      if (!res.ok || !data.resume) throw new Error(data.error ?? "Import failed.");
      setR((cur) => ({ ...data.resume!, agentNotes: cur.agentNotes }));
      setImportMsg({ text: `Imported “${file.name}”. Review the sections below, then click Save resume.` });
    } catch (err) {
      setImportMsg({ text: (err as Error).message, error: true });
    } finally {
      setImporting(false);
    }
  }

  const extras = r.extras ?? [];
  const set = <K extends keyof Resume>(k: K, v: Resume[K]) => setR((x) => ({ ...x, [k]: v }));
  const setJob = (i: number, patch: Partial<ResumeEntry>) =>
    set("experience", r.experience.map((j, k) => (k === i ? { ...j, ...patch } : j)));
  const move = <T,>(arr: T[], i: number, d: number) => {
    const a = [...arr];
    const j = i + d;
    if (j < 0 || j >= a.length) return a;
    [a[i], a[j]] = [a[j], a[i]];
    return a;
  };

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setState(await saveResume(r)));
      }}
    >
      <section className="card">
        <h2>Import from your resume file</h2>
        <p className="muted small" style={{ marginTop: 0 }}>
          Upload a PDF, Word (.docx) or text file. Claude reads it, fills in every section below and tidies the formatting. Nothing is
          saved until you review it and click Save. Your private assistant notes are kept.
        </p>
        <div className="row">
          <label className="btn" style={{ margin: 0 }} aria-disabled={importing}>
            {importing ? "Reading your resume…" : "Upload resume"}
            <input
              type="file"
              hidden
              disabled={importing}
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) importFile(f);
              }}
            />
          </label>
          {importing && <span className="muted small">This usually takes 20–60 seconds.</span>}
        </div>
        {importMsg && (
          <p className={importMsg.error ? "error" : "notice"} role="status" style={{ marginBottom: 0 }}>
            {importMsg.text}
          </p>
        )}
      </section>

      <section className="card">
        <h2>Basics</h2>
        <div className="grid-2">
          <div>
            <label>Name
            <input value={r.name} onChange={(e) => set("name", e.target.value)} required /></label>
          </div>
          <div>
            <label>Headline
            <input value={r.headline} onChange={(e) => set("headline", e.target.value)} /></label>
          </div>
          <div>
            <label>Email shown on resume
            <input value={r.email ?? ""} onChange={(e) => set("email", e.target.value)} /></label>
          </div>
          <div>
            <label>Location
            <input value={r.location ?? ""} onChange={(e) => set("location", e.target.value)} /></label>
          </div>
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <label>Summary
          <textarea value={r.summary} onChange={(e) => set("summary", e.target.value)} /></label>
        </div>
      </section>

      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Experience</h2>
          <span className="spacer" />
          <button type="button" className="btn ghost sm" onClick={() => set("experience", [{ ...blankJob }, ...r.experience])}>
            + Add role
          </button>
        </div>
        {r.experience.map((j, i) => (
          <div key={i} style={{ borderTop: "1px solid var(--border)", marginTop: 16, paddingTop: 16 }}>
            <div className="grid-2">
              <div>
                <label>Role
                <input value={j.role} onChange={(e) => setJob(i, { role: e.target.value })} /></label>
              </div>
              <div>
                <label>Company
                <input value={j.org} onChange={(e) => setJob(i, { org: e.target.value })} /></label>
              </div>
              <div>
                <label>Start
                <input value={j.start} placeholder="2021" onChange={(e) => setJob(i, { start: e.target.value })} /></label>
              </div>
              <div>
                <label>End
                <input value={j.end ?? ""} placeholder="Present" onChange={(e) => setJob(i, { end: e.target.value })} /></label>
              </div>
              <div>
                <label>Location
                <input value={j.location ?? ""} onChange={(e) => setJob(i, { location: e.target.value })} /></label>
              </div>
            </div>
            <div className="field" style={{ marginTop: 14 }}>
              <label>Highlights (one per line)
              <textarea value={j.bullets.join("\n")} onChange={(e) => setJob(i, { bullets: e.target.value.split("\n") })} /></label>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <button type="button" className="btn ghost sm" onClick={() => set("experience", move(r.experience, i, -1))}>
                ↑
              </button>
              <button type="button" className="btn ghost sm" onClick={() => set("experience", move(r.experience, i, 1))}>
                ↓
              </button>
              <button type="button" className="btn danger sm" onClick={() => set("experience", r.experience.filter((_, k) => k !== i))}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Skills</h2>
          <span className="spacer" />
          <button type="button" className="btn ghost sm" onClick={() => set("skills", [...r.skills, { group: "", items: [] }])}>
            + Add group
          </button>
        </div>
        {r.skills.map((g, i) => (
          <div className="grid-2" key={i} style={{ marginTop: 12, alignItems: "end" }}>
            <div>
              <label>Group
              <input
                value={g.group}
                onChange={(e) => set("skills", r.skills.map((x, k) => (k === i ? { ...x, group: e.target.value } : x)))}
              /></label>
            </div>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <div style={{ flex: 1 }}>
                <label>Skills (comma separated)
                <input
                  value={g.items.join(", ")}
                  onChange={(e) => set("skills", r.skills.map((x, k) => (k === i ? { ...x, items: e.target.value.split(",") } : x)))}
                /></label>
              </div>
              <button type="button" className="btn danger sm" aria-label="Remove group" onClick={() => set("skills", r.skills.filter((_, k) => k !== i))}>
                ✕
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Education</h2>
          <span className="spacer" />
          <button type="button" className="btn ghost sm" onClick={() => set("education", [...r.education, { school: "", degree: "", year: "" }])}>
            + Add
          </button>
        </div>
        {r.education.map((ed, i) => (
          <div key={i} className="grid-2" style={{ marginTop: 12 }}>
            <div>
              <label>Degree
              <input value={ed.degree} onChange={(e) => set("education", r.education.map((x, k) => (k === i ? { ...x, degree: e.target.value } : x)))} /></label>
            </div>
            <div>
              <label>School
              <input value={ed.school} onChange={(e) => set("education", r.education.map((x, k) => (k === i ? { ...x, school: e.target.value } : x)))} /></label>
            </div>
            <div>
              <label>Year
              <input value={ed.year ?? ""} onChange={(e) => set("education", r.education.map((x, k) => (k === i ? { ...x, year: e.target.value } : x)))} /></label>
            </div>
            <div style={{ alignSelf: "end" }}>
              <button type="button" className="btn danger sm" onClick={() => set("education", r.education.filter((_, k) => k !== i))}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Other sections</h2>
          <span className="spacer" />
          <button type="button" className="btn ghost sm" onClick={() => set("extras", [...extras, { title: "", items: [] }])}>
            + Add section
          </button>
        </div>
        <p className="muted small">Projects, certifications, awards, languages…</p>
        {extras.map((x, i) => (
          <div key={i} style={{ borderTop: "1px solid var(--border)", marginTop: 12, paddingTop: 12 }}>
            <div className="row" style={{ flexWrap: "nowrap", alignItems: "end" }}>
              <div style={{ flex: 1 }}>
                <label>Section title
                <input value={x.title} onChange={(e) => set("extras", extras.map((s, k) => (k === i ? { ...s, title: e.target.value } : s)))} /></label>
              </div>
              <button type="button" className="btn danger sm" onClick={() => set("extras", extras.filter((_, k) => k !== i))}>
                Remove
              </button>
            </div>
            <div className="field" style={{ marginTop: 10 }}>
              <label>Items (one per line)
              <textarea
                value={x.items.join("\n")}
                onChange={(e) => set("extras", extras.map((s, k) => (k === i ? { ...s, items: e.target.value.split("\n") } : s)))}
              /></label>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Notes for the chat assistant</h2>
        <p className="muted small">
          Private. Never shown on the page, but the Hire me assistant can use them to answer questions (e.g. work authorization, notice period,
          remote preferences, stories behind projects).
        </p>
        <textarea rows={8} value={r.agentNotes} onChange={(e) => set("agentNotes", e.target.value)} />
      </section>

      <div className="row" style={{ position: "sticky", bottom: 0, background: "var(--bg)", padding: "12px 0" }}>
        <button className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save resume"}
        </button>
        {state?.error && <span className="error">{state.error}</span>}
        {state?.ok && <span className="muted">✓ {state.message}</span>}
        <span className="spacer" />
        <a href="/hire-me" target="_blank">
          View page ↗
        </a>
      </div>
    </form>
  );
}
