"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Resume } from "@/lib/types";
import { answeredPairs, loadChat } from "../ResumeChat";

type QA = { q: string; a: string };

function toMarkdown(r: Omit<Resume, "agentNotes">, qa: QA[]) {
  const out: string[] = [`# ${r.name}`, r.headline, [r.location, r.email].filter(Boolean).join(" · "), "", r.summary, ""];
  if (r.experience.length) {
    out.push("## Experience", "");
    for (const j of r.experience) {
      out.push(`### ${j.role} · ${j.org}`, `${j.start}${j.end ? ` – ${j.end}` : ""}${j.location ? ` · ${j.location}` : ""}`, "");
      for (const b of j.bullets) out.push(`- ${b}`);
      out.push("");
    }
  }
  if (r.skills.length) {
    out.push("## Skills", "");
    for (const g of r.skills) out.push(`- **${g.group}:** ${g.items.join(", ")}`);
    out.push("");
  }
  for (const x of r.extras ?? []) {
    out.push(`## ${x.title}`, "");
    for (const it of x.items) out.push(`- ${it}`);
    out.push("");
  }
  if (r.education.length) {
    out.push("## Education", "");
    for (const e of r.education) out.push(`- ${e.degree}, ${e.school}${e.year ? ` (${e.year})` : ""}`);
    out.push("");
  }
  if (qa.length) {
    out.push("## Clarifications", "", "_Answers from the resume assistant on the website._", "");
    for (const x of qa) out.push(`**Q: ${x.q}**`, "", x.a, "");
  }
  return out.join("\n");
}

export function ExportTools({ resume }: { resume: Omit<Resume, "agentNotes"> }) {
  const [qa, setQa] = useState<QA[]>([]);
  const [included, setIncluded] = useState<boolean[]>([]);

  useEffect(() => {
    const pairs: QA[] = answeredPairs(loadChat());
    setQa(pairs);
    setIncluded(pairs.map(() => true));
  }, []);

  const chosen = useMemo(() => qa.filter((_, i) => included[i]), [qa, included]);

  function download() {
    const blob = new Blob([toMarkdown(resume, chosen)], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${resume.name.replace(/\s+/g, "-")}-resume.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      {qa.length > 0 && (
        <section>
          <h2>Clarifications</h2>
          <p className="muted small">Answers from the resume assistant on the website.</p>
          {qa.map((x, i) => (
            <div key={i} className={`qa ${included[i] ? "" : "no-print"}`} style={{ marginBottom: 14, opacity: included[i] ? 1 : 0.45 }}>
              <label className="no-print row small" style={{ fontWeight: 400, gap: 6 }}>
                <input
                  type="checkbox"
                  checked={included[i] ?? true}
                  onChange={(e) => setIncluded((arr) => arr.map((v, k) => (k === i ? e.target.checked : v)))}
                />
                Include in export
              </label>
              <strong>Q: {x.q}</strong>
              <p style={{ margin: "4px 0 0", whiteSpace: "pre-wrap" }}>{x.a}</p>
            </div>
          ))}
        </section>
      )}

      <div className="no-print row" style={{ marginTop: 24, borderTop: "1px solid var(--border)", paddingTop: 16 }}>
        <button className="btn" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
        <button className="btn ghost" onClick={download}>
          Download Markdown
        </button>
        <span className="spacer" />
        <Link href="/hire-me">← Back</Link>
      </div>
      {qa.length === 0 && (
        <p className="no-print muted small" style={{ marginTop: 12 }}>
          No questions asked yet. Ask the assistant on the Hire me page and they&apos;ll show up here.
        </p>
      )}
    </>
  );
}
