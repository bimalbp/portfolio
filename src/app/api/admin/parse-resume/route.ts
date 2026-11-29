import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import mammoth from "mammoth";
import { z } from "zod";
import { isOwner } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const client = new Anthropic();
const MAX_BYTES = 5 * 1024 * 1024;

// Mirrors the Resume type (minus the private agent notes, which the owner keeps).
const ResumeSchema = z.object({
  name: z.string(),
  headline: z.string().describe("One-line professional headline, e.g. 'Senior Backend Engineer · Payments & Distributed Systems'"),
  email: z.string().describe("Empty string if not present"),
  location: z.string().describe("City, region/country. Empty string if not present"),
  summary: z.string().describe("2-4 sentence professional summary"),
  experience: z.array(
    z.object({
      role: z.string(),
      org: z.string(),
      location: z.string().describe("Empty string if not present"),
      start: z.string().describe("'Mon YYYY' or 'YYYY'"),
      end: z.string().describe("'Mon YYYY', 'YYYY' or 'Present'"),
      bullets: z.array(z.string()),
    }),
  ),
  education: z.array(z.object({ school: z.string(), degree: z.string(), year: z.string() })),
  skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
  extras: z
    .array(z.object({ title: z.string(), items: z.array(z.string()) }))
    .describe("Everything else worth keeping: Projects, Certifications, Awards, Publications, Volunteering, Languages, etc."),
});

const INSTRUCTIONS = `Convert the attached resume into the structured format.

Rules:
- Keep every fact: employers, titles, dates, numbers, technologies, degrees. Never invent or embellish anything.
- Format neatly and consistently:
  - Bullets: one accomplishment each, starting with a strong action verb, no trailing periods, concise (ideally under 30 words). Keep the metrics. Use past tense for completed work, even in the current role; never turn something finished ("built") into present tense ("build").
  - Dates: "Mon YYYY" when the month is known, otherwise "YYYY"; use "Present" for current roles.
  - Fix obvious typos, casing and spacing (e.g. "javascript" -> "JavaScript", "aws" -> "AWS").
- Order experience newest first. Several roles at one company stay as separate entries.
- Skills: group sensibly (e.g. Languages, Frameworks, Cloud & DevOps, Data, Tools), deduplicated.
- Write the summary and headline in standard resume style, with no pronouns at all (no "he", "she", "they" or "I"): e.g. "Backend engineer with 8 years of experience…".
- If there is no summary, write a short factual one from the content. If there is no headline, derive one from the most recent role.
- Put anything that doesn't fit the main sections into extras, using a clear section title.`;

export async function POST(req: Request) {
  if (!(await isOwner())) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file uploaded." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "File is too large (max 5 MB)." }, { status: 400 });

  const name = file.name.toLowerCase();
  const bytes = Buffer.from(await file.arrayBuffer());
  let content: Anthropic.Beta.BetaContentBlockParam[];

  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    content = [
      { type: "document", source: { type: "base64", media_type: "application/pdf", data: bytes.toString("base64") } },
      { type: "text", text: INSTRUCTIONS },
    ];
  } else if (name.endsWith(".docx")) {
    const { value } = await mammoth.extractRawText({ buffer: bytes });
    content = [{ type: "text", text: `<resume>\n${value}\n</resume>\n\n${INSTRUCTIONS}` }];
  } else if (name.endsWith(".txt") || name.endsWith(".md") || file.type.startsWith("text/")) {
    content = [{ type: "text", text: `<resume>\n${bytes.toString("utf8")}\n</resume>\n\n${INSTRUCTIONS}` }];
  } else {
    return Response.json({ error: "Upload a PDF, Word (.docx), or text file." }, { status: 400 });
  }

  try {
    const res = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "medium", format: betaZodOutputFormat(ResumeSchema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content }],
    });
    if (res.stop_reason === "refusal") return Response.json({ error: "Claude declined to process this file." }, { status: 422 });
    if (res.stop_reason === "max_tokens" || !res.parsed_output) {
      return Response.json({ error: "Couldn't read the whole resume. Try a shorter file." }, { status: 422 });
    }
    return Response.json({ resume: res.parsed_output });
  } catch (err) {
    console.error("parse-resume failed", err);
    const msg = err instanceof Anthropic.APIError ? err.message : "Parsing failed.";
    return Response.json({ error: msg }, { status: 502 });
  }
}
