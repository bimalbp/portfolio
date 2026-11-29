import Link from "next/link";
import { getPosts } from "@/lib/db";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ramblings" };

export default async function Ramblings() {
  const posts = await getPosts();
  return (
    <div className="container narrow">
      <h1>Ramblings</h1>
      <p className="muted">Thoughts, notes and the occasional tangent.</p>
      {posts.length === 0 && <p>Nothing here yet. Check back soon.</p>}
      <div className="post-list" style={{ marginTop: 24 }}>
        {posts.map((p) => (
          <Link key={p.id} href={`/ramblings/${p.slug}`} className="card post-card">
            {p.coverImage && (
              <img
                src={p.coverImage}
                alt=""
                style={{ aspectRatio: "16/7", objectFit: "cover", width: "100%", borderRadius: "var(--radius)", marginBottom: 12 }}
              />
            )}
            <h3>{p.title}</h3>
            <p className="muted small" style={{ margin: 0 }}>
              {fmtDate(p.createdAt)}
              {p.tags.length > 0 && ` · ${p.tags.join(", ")}`}
            </p>
            <p style={{ marginBottom: 0 }}>{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
