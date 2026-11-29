"use client";

import { useState } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { blockTime } from "../../actions";

/** datetime-local values are in the browser's zone; convert to UTC ISO before submitting. */
export function BlockTimeForm() {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const toIso = (v: string) => (v ? new Date(v).toISOString() : "");

  return (
    <ActionForm action={blockTime} submitLabel="Block time">
      <h2>Block time</h2>
      <p className="muted small">Mark yourself busy (vacation, appointments). Visitors just see these slots as blocked.</p>
      <div className="grid-2">
        <div>
          <label htmlFor="bs">From</label>
          <input id="bs" type="datetime-local" step={900} required value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label htmlFor="be">To</label>
          <input id="be" type="datetime-local" step={900} required value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      <input type="hidden" name="start" value={toIso(start)} />
      <input type="hidden" name="end" value={toIso(end)} />
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="bl">Label (only you see this)</label>
        <input id="bl" name="label" placeholder="Dentist" />
      </div>
    </ActionForm>
  );
}
