import { DateTime } from "luxon";
import Link from "next/link";
import { ActionForm } from "@/components/admin/ActionForm";
import { db, getAvailability } from "@/lib/db";
import type { Weekday } from "@/lib/types";
import { cancelBooking, saveAvailability } from "../../actions";
import { BlockTimeForm } from "./BlockTimeForm";

const DAYS: { id: Weekday; label: string }[] = [
  { id: "mon", label: "Monday" },
  { id: "tue", label: "Tuesday" },
  { id: "wed", label: "Wednesday" },
  { id: "thu", label: "Thursday" },
  { id: "fri", label: "Friday" },
  { id: "sat", label: "Saturday" },
  { id: "sun", label: "Sunday" },
];

export default async function CalendarAdmin() {
  const av = await getAvailability();
  const now = new Date();
  const events = (
    await db.listBookings(new Date(now.getTime() - 86_400_000).toISOString(), new Date(now.getTime() + 90 * 86_400_000).toISOString())
  ).filter((e) => Date.parse(e.end) > now.getTime());
  const fmt = (iso: string) => DateTime.fromISO(iso).setZone(av.timezone).toFormat("ccc LLL d, h:mm a");

  return (
    <div className="stack">
      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>Upcoming ({events.length})</h2>
          <span className="spacer" />
          <Link href="/book" className="small">
            Week view →
          </Link>
        </div>
        <p className="muted small">Times in {av.timezone}. Visitors only see these as “blocked”.</p>
        {events.length === 0 ? (
          <p className="muted">Nothing booked.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Who / what</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id}>
                    <td>
                      {fmt(e.start)} – {DateTime.fromISO(e.end).setZone(av.timezone).toFormat("h:mm a")}
                      <div>
                        <span className="pill">{e.kind}</span>
                      </div>
                    </td>
                    <td>
                      <strong>{e.name}</strong>
                      {e.email && (
                        <div className="small">
                          <a href={`mailto:${e.email}`}>{e.email}</a>
                        </div>
                      )}
                      {e.topic && <div>{e.topic}</div>}
                      {e.notes && <div className="small muted">{e.notes}</div>}
                    </td>
                    <td>
                      <form action={cancelBooking}>
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="start" value={e.start} />
                        <button className="btn danger sm">{e.kind === "block" ? "Unblock" : "Cancel"}</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BlockTimeForm />

      <ActionForm action={saveAvailability} submitLabel="Save availability">
        <h2>Weekly availability</h2>
        <div className="grid-2">
          <div>
            <label htmlFor="timezone">Your time zone</label>
            <input id="timezone" name="timezone" defaultValue={av.timezone} placeholder="America/New_York" />
          </div>
          <div>
            <label htmlFor="slotMinutes">Meeting length</label>
            <select id="slotMinutes" name="slotMinutes" defaultValue={String(av.slotMinutes)}>
              {[15, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bookingWindowDays">How far ahead (days)</label>
            <input id="bookingWindowDays" name="bookingWindowDays" type="number" min={1} max={90} defaultValue={av.bookingWindowDays} />
          </div>
          <div>
            <label htmlFor="minNoticeHours">Minimum notice (hours)</label>
            <input id="minNoticeHours" name="minNoticeHours" type="number" min={0} max={168} defaultValue={av.minNoticeHours} />
          </div>
        </div>
        <p className="muted small" style={{ marginTop: 16 }}>
          Hours per day as <code>09:00-12:00, 13:00-17:00</code> (24h, quarter hours). Leave empty for a day off.
        </p>
        <div className="grid-2">
          {DAYS.map((d) => (
            <div key={d.id}>
              <label htmlFor={`day_${d.id}`}>{d.label}</label>
              <input
                id={`day_${d.id}`}
                name={`day_${d.id}`}
                defaultValue={av.weekly[d.id].map((r) => `${r.start}-${r.end}`).join(", ")}
                placeholder="Off"
              />
            </div>
          ))}
        </div>
      </ActionForm>
    </div>
  );
}
