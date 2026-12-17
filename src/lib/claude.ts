import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Shared streaming for the visitor-facing chats (/api/chat and /api/view/chat).

const client = new Anthropic();
export const MAX_TURNS = 20;
export const MAX_CHARS = 1500;
/** Prefix that tells the browser a reply is an error (kept out of history and exports). */
export const ERROR_MARKER = "\u0000ERR:";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** Cleans a client-sent conversation. Returns null unless it ends with a user question. */
export function parseMessages(body: unknown): ChatMessage[] | null {
  const raw = (body as { messages?: unknown } | null)?.messages;
  const messages = (Array.isArray(raw) ? (raw as ChatMessage[]) : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_TURNS)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  // The API needs the conversation to start with a user turn.
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (messages.length === 0 || messages[messages.length - 1].role !== "user") return null;
  return messages;
}

/**
 * Streams Claude's answer as plain text. Errors arrive as ERROR_MARKER + message.
 * `onDone` gets the full answer after a successful (non-error) reply.
 */
export function streamAnswer(opts: {
  system: string;
  messages: ChatMessage[];
  refusalText: string;
  unavailableText: string;
  headers?: Record<string, string>;
  onDone?: (answer: string) => Promise<void> | void;
}): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      let ok = false;
      try {
        const s = client.beta.messages.stream({
          model: "claude-opus-5-5",
          max_tokens: 4000,
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
          messages: opts.messages,
        });
        s.on("text", (t) => {
          answer += t;
          controller.enqueue(encoder.encode(t));
        });
        const final = await s.finalMessage();
        if (final.stop_reason === "max_tokens") {
          const extra = "\n\n(Answer cut short. Please ask a narrower question.)";
          answer += extra;
          controller.enqueue(encoder.encode(extra));
        } else if (final.stop_reason === "refusal") {
          const extra = `\n\n${opts.refusalText}`;
          answer += extra;
          controller.enqueue(encoder.encode(extra));
        }
        ok = true;
      } catch (err) {
        console.error("chat failed", err);
        const notConfigured =
          err instanceof Anthropic.AuthenticationError ||
          (err instanceof Anthropic.AnthropicError && /authentication method/i.test(err.message));
        const msg = notConfigured
          ? "The assistant isn't configured yet (missing API key)."
          : err instanceof Anthropic.RateLimitError
            ? "The assistant is busy right now. Please try again in a minute."
            : err instanceof Anthropic.BadRequestError && /credit balance/i.test(err.message)
              ? opts.unavailableText
              : "Sorry, something went wrong. Please try again.";
        controller.enqueue(encoder.encode(ERROR_MARKER + msg));
      } finally {
        // Run before closing: on Lambda, work after the response ends may never finish.
        if (ok && opts.onDone) {
          try {
            await opts.onDone(answer);
          } catch (err) {
            console.error("chat onDone failed", err);
          }
        }
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...opts.headers },
  });
}
