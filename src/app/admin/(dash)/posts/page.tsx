import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/util";

export default async function PostsAdmin() {
  const posts = (await db.listPosts()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="card">
      <div className="row">
        <h2 style={{ margin: 0 }}>Ramblings</h2>
        <span className="spacer" />
        <Link className="btn sm" href="/admin/posts/new">
          + New post
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="muted">No posts yet. (Visitors see a starter post until you write one.)</p>
      ) : (
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/admin/posts/${p.id}`}>{p.title}</Link>
                  </td>
                  <td>
                    <span className="pill">{p.published ? "Published" : "Draft"}</span>
                  </td>
                  <td className="muted">{fmtDate(p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
