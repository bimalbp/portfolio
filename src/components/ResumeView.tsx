import type { Resume } from "@/lib/types";

export function ResumeView({ resume }: { resume: Resume }) {
  return (
    <div className="resume">
      <h1 style={{ marginBottom: 4 }}>{resume.name}</h1>
      <p style={{ fontSize: "1.15rem", margin: 0 }}>{resume.headline}</p>
      <p className="muted small">
        {[resume.location, resume.email].filter(Boolean).join(" · ")}
      </p>
      <p>{resume.summary}</p>

      {resume.experience.length > 0 && (
        <>
          <h2>Experience</h2>
          {resume.experience.map((j, i) => (
            <div className="job" key={i}>
              <div className="job-head">
                <strong>
                  {j.role} · {j.org}
                </strong>
                <span className="muted small">
                  {j.start}
                  {j.end ? ` – ${j.end}` : ""}
                  {j.location ? ` · ${j.location}` : ""}
                </span>
              </div>
              {j.bullets.length > 0 && (
                <ul>
                  {j.bullets.map((b, k) => (
                    <li key={k}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </>
      )}

      {resume.skills.length > 0 && (
        <>
          <h2>Skills</h2>
          {resume.skills.map((g) => (
            <div key={g.group} style={{ marginBottom: 10 }}>
              <div className="small muted" style={{ fontWeight: 700, marginBottom: 4 }}>
                {g.group}
              </div>
              <div className="chips">
                {g.items.map((s) => (
                  <span className="chip" key={s}>
                    {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      {(resume.extras ?? []).map((x) => (
        <div key={x.title}>
          <h2>{x.title}</h2>
          <ul style={{ paddingLeft: "1.2rem", margin: 0 }}>
            {x.items.map((it, k) => (
              <li key={k}>{it}</li>
            ))}
          </ul>
        </div>
      ))}

      {resume.education.length > 0 && (
        <>
          <h2>Education</h2>
          {resume.education.map((e, i) => (
            <div className="job-head" key={i} style={{ marginBottom: 6 }}>
              <span>
                <strong>{e.degree}</strong> · {e.school}
              </span>
              {e.year && <span className="muted small">{e.year}</span>}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
