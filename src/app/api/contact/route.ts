import { sendMail } from "@/lib/mail";
import { clientIp, isEmail, rateLimit } from "@/lib/util";

export async function POST(req: Request) {
  if (!rateLimit(`contact:${clientIp(req)}`, 5, 60 * 60_000)) {
    return Response.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body) return Response.json({ error: "Invalid request" }, { status: 400 });

  // Honeypot: real people never fill this hidden field.
  if (body.website) return Response.json({ ok: true });

  const name = (body.name ?? "").trim().slice(0, 120);
  const email = (body.email ?? "").trim().slice(0, 200);
  const company = (body.company ?? "").trim().slice(0, 200);
  const phone = (body.phone ?? "").trim().slice(0, 60);
  const reason = (body.reason ?? "").trim().slice(0, 60);
  const message = (body.message ?? "").trim().slice(0, 5000);

  if (!name || !isEmail(email) || message.length < 5) {
    return Response.json({ error: "Please give your name, a valid email and a message." }, { status: 400 });
  }

  const details = [
    `Name: ${name}`,
    `Email: ${email}`,
    company && `Company: ${company}`,
    phone && `Phone: ${phone}`,
    reason && `Reason: ${reason}`,
  ].filter(Boolean);

  try {
    await sendMail({
      subject: `[Website] ${reason || "Message"} from ${name}`,
      text: `${details.join("\n")}\n\n${message}`,
      replyTo: email,
    });
  } catch (err) {
    console.error("contact mail failed", err);
    return Response.json({ error: "Couldn't send right now. Please try again later." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
