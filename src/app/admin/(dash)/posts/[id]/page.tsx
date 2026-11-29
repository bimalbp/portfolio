import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { deletePost } from "../../../actions";
import { PostEditor } from "./PostEditor";

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = id === "new" ? null : await db.getPost(id);
  if (id !== "new" && !post) notFound();
  return (
    <div className="stack">
      <div className="row">
        <Link href="/admin/posts">← All posts</Link>
        <span className="spacer" />
        {post?.published && (
          <a href={`/ramblings/${post.slug}`} target="_blank">
            View ↗
          </a>
        )}
      </div>
      <PostEditor post={post} />
      {post && (
        <form action={deletePost}>
          <input type="hidden" name="id" value={post.id} />
          <button className="btn danger sm">Delete post</button>
        </form>
      )}
    </div>
  );
}
