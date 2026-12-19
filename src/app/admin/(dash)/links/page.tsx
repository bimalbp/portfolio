import { ActionForm } from "@/components/admin/ActionForm";
import { db } from "@/lib/db";
import { DEFAULT_LINK_DAYS, isLinkActive, signLink } from "@/lib/links";
import type { ShareLink } from "@/lib/types";
import { createLink, revokeLink } from "../../actions";
import { CopyLink } from "./CopyLink";

const when = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC" : "never";

function status(l: ShareLink) {
  if (l.revokedAt) return "revoked";
  return isLinkActive(l) ? "active" : "expired";
}

export default async function LinksAdmin() {
  const links = (await db.listLinks()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const logs = await Promise.all(links.map((l) => db.listChatLogs(l.id)));

  return (
    <div className="stack">
      <ActionForm action={createLink} submitLabel="Create link">
        <h2>New share link</h2>
        <p className="muted small">
          Your private resume page and its assistant are reachable only through these links. Each one expires, can be revoked, and logs
          what was asked. Send a <em>trusted</em> link only to people who may see your trusted entries (e.g. compensation). Open counts
          include email scanners and chat link previews, which fetch links before a person clicks them.
        </p>
        <div className="grid-2">
          <div>
            <label htmlFor="link-label">Who it&apos;s for (only you see this)</label>
            <input id="link-label" name="label" required maxLength={100} placeholder="Jane at Initech" />
          </div>
          <div>
            <label htmlFor="link-tier">Tier</label>
            <select id="link-tier" name="tier" defaultValue="public">
              <option value="public">Public entries only</option>
              <option value="trusted">Public + trusted entries</option>
            </select>
          </div>
          <div>
            <label htmlFor="link-days">Expires after (days)</label>
            <input id="link-days" name="days" type="number" min={1} max={90} defaultValue={DEFAULT_LINK_DAYS} />
          </div>
        </div>
      </ActionForm>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Links ({links.length})</h2>
        {links.length === 0 ? (
          <p className="muted">No links yet.</p>
        ) : (
          <div className="stack">
            {links.map((l, i) => {
              const st = status(l);
              return (
                <div key={l.id} className="link-item" data-testid="share-link">
                  <div className="row">
                    <strong>{l.label}</strong>
                    <span className="pill">{l.tier}</span>
                    <span className="pill">{st}</span>
                    <span className="spacer" />
                    {!l.revokedAt && (
                      <form action={revokeLink}>
                        <input type="hidden" name="id" value={l.id} />
                        <button className="btn danger sm">Revoke</button>
                      </form>
                    )}
                  </div>
                  <p className="muted small" style={{ margin: "6px 0" }}>
                    Expires {when(l.expiresAt)} · opened {l.openCount} time{l.openCount === 1 ? "" : "s"} · first {when(l.firstOpenedAt)} · last{" "}
                    {when(l.lastOpenedAt)}
                    {l.revokedAt && <> · revoked {when(l.revokedAt)}</>}
                  </p>
                  {st === "active" && <CopyLink path={`/r/${signLink(l)}`} label={l.label} />}
                  <details style={{ marginTop: 8 }}>
                    <summary className="small">Questions asked ({logs[i].length})</summary>
                    {logs[i].length === 0 ? (
                      <p className="muted small">None yet.</p>
                    ) : (
                      <ul className="small">
                        {logs[i].map((c) => (
                          <li key={c.id} style={{ marginBottom: 8 }}>
                            <span className="muted">{when(c.at)}</span>
                            <div>
                              <strong>Q:</strong> {c.question}
                            </div>
                            <div>
                              <strong>A:</strong> {c.answer}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </details>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
