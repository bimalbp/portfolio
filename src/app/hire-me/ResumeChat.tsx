"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type ChatMsg = { role: "user" | "assistant"; content: string; error?: boolean };
export const CHAT_STORAGE_KEY = "resume-chat";
const ERROR_MARKER = "\u0000ERR:";

/** Successful question/answer pairs only (errored attempts are skipped). */
export function answeredPairs(msgs: ChatMsg[]) {
  const pairs: { q: string; a: string }[] = [];
  for (let i = 0; i < msgs.length - 1; i++) {
    const a = msgs[i + 1];
    if (msgs[i].role === "user" && a.role === "assistant" && a.content && !a.error) pairs.push({ q: msgs[i].content, a: a.content });
  }
  return pairs;
}

export function loadChat(key = CHAT_STORAGE_KEY): ChatMsg[] {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? "[]") as ChatMsg[];
  } catch {
    return [];
  }
}

export function ResumeChat({
  firstName,
  endpoint = "/api/chat",
  storageKey = CHAT_STORAGE_KEY,
  subtitle = "An AI assistant (Claude) that answers from my resume",
  notice,
  showExport = true,
}: {
  firstName: string;
  endpoint?: string;
  storageKey?: string;
  subtitle?: string;
  /** Extra line under the intro, e.g. that questions are logged. */
  notice?: string;
  showExport?: boolean;
}) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMessages(loadChat(storageKey)), [storageKey]);
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {}
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, storageKey]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setInput("");
    setBusy(true);
    const history: ChatMsg[] = [...messages, { role: "user", content: q }];
    setMessages([...history, { role: "assistant", content: "" }]);
    const fail = (content: string) => setMessages([...history, { role: "assistant", content, error: true }]);
    try {
      // Send only exchanges that succeeded, so failed attempts don't confuse the model.
      const sendable = [...answeredPairs(messages).flatMap((p) => [
        { role: "user", content: p.q },
        { role: "assistant", content: p.a },
      ]), { role: "user", content: q }];
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: sendable }),
      });
      if (!res.ok || !res.body) return fail((await res.text().catch(() => "")) || "Something went wrong.");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        if (text.includes(ERROR_MARKER)) continue;
        setMessages([...history, { role: "assistant", content: text }]);
      }
      if (text.includes(ERROR_MARKER)) fail(text.slice(text.indexOf(ERROR_MARKER) + ERROR_MARKER.length));
      else if (!text) fail("Sorry, I didn't get a response. Please try again.");
    } catch {
      fail("Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const suggestions = [
    `What is ${firstName}'s strongest area?`,
    `Tell me about ${firstName}'s most recent role.`,
    `Is ${firstName} open to remote work?`,
  ];
  const answered = showExport && answeredPairs(messages).length > 0 && !busy;

  return (
    <div className="card chat">
      <div className="chat-head row">
        <div>
          <strong>Ask about my resume</strong>
          <div className="small muted">{subtitle}</div>
        </div>
        <span className="spacer" />
        {messages.length > 0 && (
          <button className="btn ghost sm" onClick={() => setMessages([])} disabled={busy}>
            Clear
          </button>
        )}
      </div>
      <div className="chat-log" ref={logRef} aria-live="polite">
        {messages.length === 0 ? (
          <div className="stack">
            <p className="muted small" style={{ margin: 0 }}>
              {showExport
                ? "Have a question the resume doesn't answer? Ask here. When you're done, export the resume with these answers included."
                : "Have a question the resume doesn't answer? Ask here."}
            </p>
            {notice && (
              <p className="muted small" style={{ margin: 0 }}>
                {notice}
              </p>
            )}
            <div className="suggestions">
              {suggestions.map((s) => (
                <button key={s} onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`} style={m.error ? { color: "var(--muted)", fontStyle: "italic" } : undefined}>
              {m.content || <span className="muted">Thinking…</span>}
            </div>
          ))
        )}
      </div>
      {answered && (
        <div style={{ padding: "0 12px" }}>
          <Link className="btn ghost sm" href="/hire-me/export" style={{ width: "100%" }}>
            ⤓ Export resume with these answers
          </Link>
        </div>
      )}
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        <textarea
          aria-label="Your question"
          placeholder="Ask a question…"
          value={input}
          maxLength={1500}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(input);
            }
          }}
        />
        <button className="btn" disabled={busy || !input.trim()}>
          Ask
        </button>
      </form>
    </div>
  );
}
