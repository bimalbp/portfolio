import { DateTime } from "luxon";
import { buildSlots } from "@/lib/availability";
import { SlotTakenError, db, getAvailability } from "@/lib/db";
import { sendMail } from "@/lib/mail";
import type { Booking } from "@/lib/types";
import { clientIp, isEmail, rateLimit } from "@/lib/util";

export async function POST(req: Request) {
  if (!rateLimit(`book:${clientIp(req)}`, 5, 60 * 60_000)) {
    return Response.json({ error: "Too many bookings from you. Please try later." }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!body) return Response.json({ error: "Invalid request" }, { status: 400 });
  if (body.website) return Response.json({ ok: true }); // honeypot

  const name = (body.name ?? "").trim().slice(0, 120);
  const email = (body.email ?? "").trim().slice(0, 200);
  const topic = (body.topic ?? "").trim().slice(0, 200);
  const notes = (body.notes ?? "").trim().slice(0, 2000);
  const start = body.start ?? "";
  if (!name || !isEmail(email) || !topic) {
    return Response.json({ error: "Name, a valid email and a topic are required." }, { status: 400 });
  }

  // Only allow starts that the schedule actually offers as free.
  const av = await getAvailability();
  const t = Date.parse(start);
  if (isNaN(t)) return Response.json({ error: "Invalid time" }, { status: 400 });
  const dayStart = new Date(t - 86_400_000).toISOString();
  const dayEnd = new Date(t + 86_400_000).toISOString();
  const existing = await db.listBookings(new Date(t - 2 * 86_400_000).toISOString(), dayEnd);
  const slot = buildSlots(av, existing, dayStart, dayEnd).find((s) => Date.parse(s.start) === t);
  if (!slot) return Response.json({ error: "That time isn't available." }, { status: 400 });
  if (slot.status === "busy") return Response.json({ error: new SlotTakenError().message }, { status: 409 });

  const booking: Booking = {
    id: crypto.randomUUID(),
    start: slot.start,
    end: slot.end,
    kind: "booking",
    name,
    email,
    topic,
    notes,
    createdAt: new Date().toISOString(),
  };
  try {
    await db.createBooking(booking, true);
  } catch (err) {
    if (err instanceof SlotTakenError) return Response.json({ error: err.message }, { status: 409 });
    throw err;
  }

  const when = DateTime.fromISO(booking.start).setZone(av.timezone).toFormat("cccc, LLL d yyyy 'at' h:mm a ZZZZ");
  try {
    await sendMail({
      subject: `[Website] New booking: ${topic} — ${name}`,
      text: `${name} <${email}> booked ${av.slotMinutes} minutes.\n\nWhen: ${when}\nTopic: ${topic}\n\n${notes}`,
      replyTo: email,
    });
    // SES sandbox can only send to verified addresses, so guest confirmations are opt-in.
    if (process.env.SEND_GUEST_EMAILS === "true") {
      await sendMail({
        to: email,
        subject: `Booked: ${topic}`,
        text: `Hi ${name},\n\nYou're booked for ${when} (${av.slotMinutes} minutes).\nTopic: ${topic}\n\nI'll reach out at this address with details. Reply to this email if you need to change anything.`,
      });
    }
  } catch (err) {
    console.error("booking mail failed", err); // the booking itself succeeded
  }

  return Response.json({ ok: true, start: booking.start, end: booking.end });
}
