import Link from "next/link";
import { isOwner } from "@/lib/auth";
import { BookingCalendar } from "./BookingCalendar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book time" };

export default async function Book() {
  const owner = await isOwner();
  return (
    <div className="container">
      <h1>Book time with me</h1>
      <p className="muted">
        Pick an open slot. Times are shown in your time zone.
        {owner && (
          <>
            {" "}
            You&apos;re signed in, so you can see who booked what. <Link href="/admin/calendar">Manage calendar →</Link>
          </>
        )}
      </p>
      <BookingCalendar owner={owner} />
    </div>
  );
}
