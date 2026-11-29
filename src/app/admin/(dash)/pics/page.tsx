import { getPics } from "@/lib/db";
import { deletePic, updatePicCaption } from "../../actions";
import { PicUploader } from "./PicUploader";

export default async function PicsAdmin() {
  const pics = await getPics();
  return (
    <div className="stack">
      <PicUploader />
      <div className="card">
        <h2>Gallery ({pics.length})</h2>
        <div className="admin-pics">
          {pics.map((p) => (
            <div key={p.id}>
              <img src={p.url} alt={p.caption} />
              <form action={updatePicCaption} className="row" style={{ marginTop: 6, flexWrap: "nowrap", gap: 4 }}>
                <input type="hidden" name="id" value={p.id} />
                <input name="caption" defaultValue={p.caption} placeholder="Caption" style={{ padding: "6px 8px" }} />
                <button className="btn ghost sm" aria-label="Save caption">
                  ✓
                </button>
              </form>
              <form action={deletePic} style={{ marginTop: 4 }}>
                <input type="hidden" name="id" value={p.id} />
                <button className="btn danger sm" style={{ width: "100%" }}>
                  Delete
                </button>
              </form>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
