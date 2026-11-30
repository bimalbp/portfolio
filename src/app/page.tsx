import Link from "next/link";
import { getPics, getPosts, getSettings } from "@/lib/db";
import { md } from "@/lib/markdown";
import { fmtDate } from "@/lib/util";

export const dynamic = "force-dynamic";

/** Last word of the name gets the theme gradient ("Bimal <Paul>"). */
function HeroName({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return <span className="grad-text">{name}</span>;
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <span className="grad-text">{last}</span>
    </>
  );
}

export default async function Home() {
  const [settings, posts, pics] = await Promise.all([getSettings(), getPosts(), getPics()]);
  return (
    <div className="container">
      <section className="hero">
        <div>
          <span className="pill">{settings.location || "Hello there 👋"}</span>
          <h1>
            <HeroName name={settings.name} />
          </h1>
          <p className="hero-tagline">{settings.tagline}</p>
          <div className="prose" dangerouslySetInnerHTML={{ __html: md(settings.intro) }} />
          <div className="row" style={{ marginTop: 20 }}>
            <Link className="btn" href="/hire-me">
              Hire me
            </Link>
            <Link className="btn ghost" href="/book">
              Book a chat
            </Link>
          </div>
        </div>
        {settings.heroImage && (
          <div className="hero-art">
            <img className="hero-img" src={settings.heroImage} alt={settings.name} />
          </div>
        )}
      </section>

      {posts.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Latest ramblings</h2>
            <Link href="/ramblings">All posts →</Link>
          </div>
          <div className="post-list home-posts">
            {posts.slice(0, 3).map((p) => (
              <Link key={p.id} href={`/ramblings/${p.slug}`} className="card post-card">
                <h3>{p.title}</h3>
                <p className="muted small" style={{ margin: 0 }}>
                  {fmtDate(p.createdAt)}
                </p>
                <p style={{ marginBottom: 0 }}>{p.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {pics.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Cute pics</h2>
            <Link href="/pics">See all →</Link>
          </div>
          <div className="gallery">
            {pics.slice(0, 6).map((p) => (
              <figure key={p.id}>
                <img src={p.url} alt={p.caption || "Photo"} loading="lazy" />
                {p.caption && <figcaption>{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
