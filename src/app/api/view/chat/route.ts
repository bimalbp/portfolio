import { getResume } from "@/lib/db";
import { db } from "@/lib/db";
import { parseMessages, streamAnswer } from "@/lib/claude";
import { entriesForTier, recruiterPrompt } from "@/lib/kb";
import { PRIVATE_HEADERS, currentViewerLink } from "@/lib/links";
import { clientIp, rateLimit } from "@/lib/util";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Recruiter agent for the gated /view page. Only visitors holding a valid share-link cookie
// may ask, and the prompt holds only the knowledge-base entries that link's tier allows.

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { ...PRIVATE_HEADERS, "Content-Type": "text/plain; charset=utf-8" } });

export async function POST(req: Request) {
  const link = await currentViewerLink();
  if (!link) return text("This link has expired or was revoked.", 401);

  if (!rateLimit(`viewchat:ip:${clientIp(req)}`, 40, 60 * 60_000) || !rateLimit(`viewchat:link:${link.id}`, 60, 60 * 60_000)) {
    return text("You've asked a lot of questions! Please try again in a bit, or email me directly.", 429);
  }
  const messages = parseMessages(await req.json().catch(() => null));
  if (!messages) return text("Ask a question about the resume.", 400);

  const [resume, allEntries] = await Promise.all([getResume(), db.listKb()]);
  const { agentNotes: _private, ...publicResume } = resume;
  const system = recruiterPrompt(publicResume, entriesForTier(allEntries, link.tier));
  const question = messages[messages.length - 1].content;

  return streamAnswer({
    system,
    messages,
    headers: PRIVATE_HEADERS,
    refusalText: "Sorry, I can't help with that one. Please email me directly.",
    unavailableText: "The assistant is unavailable right now. Please email me and I'll answer directly.",
    onDone: (answer) =>
      db.addChatLog({ id: crypto.randomUUID(), linkId: link.id, at: new Date().toISOString(), question, answer: answer.slice(0, 8000) }),
  });
}
