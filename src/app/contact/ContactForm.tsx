"use client";

import { useState } from "react";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      setState("sent");
    } else {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="card notice" role="status">
        <strong>Thanks, message sent!</strong> I&apos;ll reply to the email you gave.
      </div>
    );
  }

  return (
    <form className="card" onSubmit={onSubmit} style={{ marginTop: 20 }}>
      <div className="grid-2">
        <div>
          <label htmlFor="name">Name *</label>
          <input id="name" name="name" required autoComplete="name" />
        </div>
        <div>
          <label htmlFor="email">Email *</label>
          <input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label htmlFor="company">Company</label>
          <input id="company" name="company" autoComplete="organization" />
        </div>
        <div>
          <label htmlFor="phone">Phone</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" />
        </div>
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="reason">What&apos;s this about?</label>
        <select id="reason" name="reason" defaultValue="General question">
          <option>General question</option>
          <option>Job opportunity</option>
          <option>Collaboration</option>
          <option>Just saying hi</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="message">Message *</label>
        <textarea id="message" name="message" required minLength={5} maxLength={5000} />
      </div>
      {/* Honeypot, hidden from people */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: -9999 }} />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn" style={{ marginTop: 16 }} disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
