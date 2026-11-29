import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug } from "@/lib/db";
import { md } from "@/lib/markdown";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPostBySlug((await params).slug);
  return { title: post?.title ?? "Not found", description: post?.excerpt };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPostBySlug((await params).slug);
  if (!post) notFound();
  return (
    <article className="container narrow">
      <Link href="/ramblings" className="small">
        ← Ramblings
      </Link>
      <h1 style={{ marginTop: 12 }}>{post.title}</h1>
      <p className="muted small">
        {fmtDate(post.createdAt)}
        {post.tags.length > 0 && ` · ${post.tags.join(", ")}`}
      </p>
      {post.coverImage && <img src={post.coverImage} alt="" style={{ borderRadius: "var(--radius)", margin: "16px 0" }} />}
      <div className="prose" dangerouslySetInnerHTML={{ __html: md(post.body) }} />
    </article>
  );
}
