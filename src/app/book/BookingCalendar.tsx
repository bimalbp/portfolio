"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Booking } from "@/lib/types";

type Slot = { start: string; end: string; status: "free" | "busy" };
type Data = { timezone: string; slotMinutes: number; slots: Slot[]; events?: Booking[] };

const DAYS_PER_PAGE = 7;

function startOfLocalDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};
const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const dayLabel = (d: Date) => d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

export function BookingCalendar({ owner }: { owner: boolean }) {
  const [weekStart, setWeekStart] = useState(() => startOfLocalDay(new Date()));
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Slot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<Slot | null>(null);

  const zone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const today = startOfLocalDay(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const from = weekStart.toISOString();
    const to = addDays(weekStart, DAYS_PER_PAGE).toISOString();
    const res = await fetch(`/api/slots?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, { cache: "no-store" });
    if (res.ok) setData(await res.json());
    else setError("Couldn't load availability.");
    setLoading(false);
  }, [weekStart]);

  useEffect(() => {
    load();
  }, [load]);

  const days = Array.from({ length: DAYS_PER_PAGE }, (_, i) => addDays(weekStart, i));
  const byDay = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of data?.slots ?? []) {
      const k = dayKey(s.start);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [data]);
  const eventAt = (s: Slot) =>
    data?.events?.find((e) => Date.parse(e.start) < Date.parse(s.end) && Date.parse(s.start) < Date.parse(e.end));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError("");
    const form = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, start: selected.start }),
    });
    setSubmitting(false);
    if (res.ok) {
      setConfirmed(selected);
      setSelected(null);
      load();
    } else {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Booking failed.");
      load();
    }
  }

  const hasAnySlots = (data?.slots.length ?? 0) > 0;

  return (
    <div>
      {confirmed && (
        <div className="notice" role="status" style={{ marginBottom: 16 }}>
          <strong>You&apos;re booked!</strong> {dayLabel(new Date(confirmed.start))}, {time(confirmed.start)}–{time(confirmed.end)}. I&apos;ll follow up by email.
        </div>
      )}

      <div className="week-nav">
        <button
          className="icon-btn"
          aria-label="Previous week"
          disabled={weekStart <= today}
          onClick={() => setWeekStart((w) => addDays(w, -DAYS_PER_PAGE))}
        >
          ‹
        </button>
        <strong>
          {dayLabel(days[0])} – {dayLabel(days[days.length - 1])}
        </strong>
        <button className="icon-btn" aria-label="Next week" onClick={() => setWeekStart((w) => addDays(w, DAYS_PER_PAGE))}>
          ›
        </button>
        <span className="spacer" />
        <span className="muted small">{zone.replace(/_/g, " ")}</span>
      </div>

      <div className="legend" style={{ marginBottom: 14 }}>
        <span>Available</span>
        <span className="l-busy">Blocked</span>
        {data?.slotMinutes && <span style={{ marginLeft: "auto" }}>{data.slotMinutes}-minute slots</span>}
      </div>

      {error && !selected && <p className="error">{error}</p>}
      {loading && !data ? (
        <p className="muted">Loading…</p>
      ) : !hasAnySlots ? (
        <p className="card">No open times this week. Try the next one, or <a href="/contact">send me a message</a>.</p>
      ) : (
        <div className="days" style={{ opacity: loading ? 0.6 : 1 }}>
          {days.map((d) => {
            const slots = byDay.get(dayKey(d.toISOString())) ?? [];
            if (slots.length === 0) return null;
            return (
              <section className="day" key={d.toISOString()}>
                <h3>{dayLabel(d)}</h3>
                <div className="slots">
                  {slots.map((s) => {
                    const ev = owner && s.status === "busy" ? eventAt(s) : undefined;
                    return (
                      <button
                        key={s.start}
                        className={`slot ${s.status} ${selected?.start === s.start ? "selected" : ""}`}
                        disabled={s.status === "busy" && !ev}
                        aria-pressed={selected?.start === s.start}
                        title={ev ? `${ev.kind === "block" ? "Blocked" : "Booked"}: ${ev.name}${ev.topic ? ` — ${ev.topic}` : ""}` : s.status === "busy" ? "Blocked" : "Available"}
                        onClick={() => {
                          if (s.status === "free") {
                            setConfirmed(null);
                            setError("");
                            setSelected(s);
                          }
                        }}
                        style={ev ? { textDecoration: "none", cursor: "help" } : undefined}
                      >
                        {time(s.start)}
                        {ev && <div className="small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ev.name}</div>}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {selected && (
        <form className="card sheet" onSubmit={submit}>
          <h3>
            {dayLabel(new Date(selected.start))}, {time(selected.start)}–{time(selected.end)}
          </h3>
          <div className="grid-2">
            <div>
              <label htmlFor="b-name">Your name *</label>
              <input id="b-name" name="name" required autoComplete="name" />
            </div>
            <div>
              <label htmlFor="b-email">Email *</label>
              <input id="b-email" name="email" type="email" required autoComplete="email" />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="b-topic">What should we talk about? *</label>
            <input id="b-topic" name="topic" required maxLength={200} />
          </div>
          <div className="field">
            <label htmlFor="b-notes">Anything else?</label>
            <textarea id="b-notes" name="notes" maxLength={2000} />
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999 }} />
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn" disabled={submitting}>
              {submitting ? "Booking…" : "Confirm booking"}
            </button>
            <button type="button" className="btn ghost" onClick={() => setSelected(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {owner && (data?.events?.length ?? 0) > 0 && (
        <section className="section">
          <h2>This week&apos;s events</h2>
          <div className="table-wrap card">
            <table>
              <thead>
                <tr><th>When</th><th>Who</th><th>Topic</th><th>Type</th></tr>
              </thead>
              <tbody>
                {data!.events!.map((e) => (
                  <tr key={e.id}>
                    <td>{dayLabel(new Date(e.start))} {time(e.start)}–{time(e.end)}</td>
                    <td>{e.name}{e.email && <div className="small"><a href={`mailto:${e.email}`}>{e.email}</a></div>}</td>
                    <td>{e.topic}{e.notes && <div className="small muted">{e.notes}</div>}</td>
                    <td><span className="pill">{e.kind}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
