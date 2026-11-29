import { DateTime } from "luxon";
import { overlaps } from "./db/types";
import type { Availability, BusyRange, Weekday } from "./types";

export type Slot = { start: string; end: string; status: "free" | "busy" };

const WEEKDAYS: Weekday[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/**
 * Bookable slots between `from` and `to` (ISO), generated from the owner's weekly
 * hours in their own time zone and marked busy where any booking/block overlaps.
 */
export function buildSlots(av: Availability, busy: BusyRange[], fromISO: string, toISO: string, now = new Date()): Slot[] {
  const zone = av.timezone;
  const earliest = now.getTime() + av.minNoticeHours * 3_600_000;
  const latest = now.getTime() + av.bookingWindowDays * 86_400_000;
  const from = DateTime.fromISO(fromISO, { zone }).startOf("day");
  const to = DateTime.fromISO(toISO, { zone });
  const slots: Slot[] = [];

  for (let day = from; day < to; day = day.plus({ days: 1 })) {
    const ranges = av.weekly[WEEKDAYS[day.weekday - 1]] ?? [];
    for (const r of ranges) {
      const [sh, sm] = r.start.split(":").map(Number);
      const [eh, em] = r.end.split(":").map(Number);
      let t = day.set({ hour: sh, minute: sm, second: 0, millisecond: 0 });
      const end = day.set({ hour: eh, minute: em, second: 0, millisecond: 0 });
      while (t.plus({ minutes: av.slotMinutes }) <= end) {
        const s = t.toUTC();
        const e = t.plus({ minutes: av.slotMinutes }).toUTC();
        const ms = s.toMillis();
        if (ms >= earliest && ms <= latest && ms >= Date.parse(fromISO) && ms < Date.parse(toISO)) {
          const slot = { start: s.toISO()!, end: e.toISO()! };
          slots.push({ ...slot, status: busy.some((b) => overlaps(b, slot)) ? "busy" : "free" });
        }
        t = t.plus({ minutes: av.slotMinutes });
      }
    }
  }
  return slots;
}

export const isValidZone = (zone: string) => DateTime.local().setZone(zone).isValid;
