import { getPics } from "@/lib/db";
import { PicsView } from "./PicsView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pics" };

export default async function Pics() {
  const pics = await getPics();
  return (
    <div className="container">
      <h1>Cute pics</h1>
      <p className="muted">Things that made me smile.</p>
      {pics.length === 0 ? <p>No pictures yet.</p> : <PicsView pics={pics} />}
    </div>
  );
}
