import { isOwner } from "@/lib/auth";
import { buildSlots } from "@/lib/availability";
import { db, getAvailability } from "@/lib/db";

export const dynamic = "force-dynamic";

// Public: slots marked free/busy, no details. Owner (signed in): also full event details.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (!from || !to || isNaN(Date.parse(from)) || isNaN(Date.parse(to))) {
    return Response.json({ error: "from and to are required ISO dates" }, { status: 400 });
  }
  if (Date.parse(to) - Date.parse(from) > 15 * 86_400_000) {
    return Response.json({ error: "Range too large" }, { status: 400 });
  }
  const av = await getAvailability();
  // Include bookings that started the day before so long blocks still mark slots busy.
  const bookings = await db.listBookings(new Date(Date.parse(from) - 86_400_000).toISOString(), to);
  const busy = bookings.map(({ start, end }) => ({ start, end }));
  const slots = buildSlots(av, busy, from, to);
  const owner = await isOwner();
  return Response.json({
    timezone: av.timezone,
    slotMinutes: av.slotMinutes,
    slots,
    events: owner ? bookings.filter((b) => Date.parse(b.end) > Date.parse(from)) : undefined,
  });
}
