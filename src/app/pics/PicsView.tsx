"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Pic } from "@/lib/types";

type View = "grid" | "carousel";

const downloadHref = (p: Pic) => `/api/pics/${p.id}/download`;

export function PicsView({ pics }: { pics: Pic[] }) {
  const [view, setView] = useState<View>("grid");
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem("pics-view");
      if (v === "grid" || v === "carousel") setView(v);
    } catch {}
  }, []);
  // Stop the page behind the full-screen viewer from scrolling.
  useEffect(() => {
    if (lightbox === null) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightbox]);

  const choose = (v: View) => {
    setView(v);
    try {
      localStorage.setItem("pics-view", v);
    } catch {}
  };

  return (
    <>
      <div className="seg view-toggle" role="group" aria-label="View">
        <button aria-pressed={view === "grid"} onClick={() => choose("grid")}>
          ▦ Grid
        </button>
        <button aria-pressed={view === "carousel"} onClick={() => choose("carousel")}>
          ⇆ Slideshow
        </button>
      </div>

      {view === "grid" ? (
        <div className="pic-grid">
          {pics.map((p, i) => (
            <figure className="pic-card" key={p.id}>
              <button className="pic-open" onClick={() => setLightbox(i)} aria-label={`View ${p.caption || "photo"} larger`}>
                <img src={p.url} alt={p.caption || "Photo"} loading="lazy" />
              </button>
              <figcaption>
                <span>{p.caption}</span>
                <a className="icon-btn dl" href={downloadHref(p)} aria-label={`Download ${p.caption || "photo"}`} title="Download">
                  ⤓
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <Carousel pics={pics} />
      )}

      {lightbox !== null && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer">
          <button className="icon-btn lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">
            ✕
          </button>
          <Carousel pics={pics} start={lightbox} fullscreen onClose={() => setLightbox(null)} />
        </div>
      )}
    </>
  );
}

/** Swipe (touch/trackpad), arrow buttons and keyboard arrows; built on CSS scroll-snap. */
function Carousel({ pics, start = 0, fullscreen, onClose }: { pics: Pic[]; start?: number; fullscreen?: boolean; onClose?: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  const go = useCallback(
    (i: number, smooth = true) => {
      const el = track.current;
      if (!el) return;
      const n = Math.max(0, Math.min(pics.length - 1, i));
      el.scrollTo({ left: n * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
    },
    [pics.length],
  );

  useEffect(() => go(start, false), [go, start]);

  // Track which slide is in view.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Arrow keys (and Escape in the fullscreen viewer).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea");
      if (typing) return;
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, onClose]);

  const current = pics[index];

  return (
    <div className={`carousel ${fullscreen ? "fullscreen" : "card"}`}>
      <div className="carousel-stage">
        <div className="carousel-track" ref={track} tabIndex={0} aria-roledescription="carousel">
          {pics.map((p, i) => (
            <div className="carousel-slide" key={p.id} aria-roledescription="slide" aria-label={`${i + 1} of ${pics.length}`}>
              <img src={p.url} alt={p.caption || "Photo"} loading={Math.abs(i - start) < 2 ? "eager" : "lazy"} draggable={false} />
            </div>
          ))}
        </div>
        <button className="icon-btn nav prev" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous photo">
          ‹
        </button>
        <button className="icon-btn nav next" onClick={() => go(index + 1)} disabled={index >= pics.length - 1} aria-label="Next photo">
          ›
        </button>
      </div>
      <div className="carousel-bar">
        <span className="muted small">
          {index + 1} / {pics.length}
        </span>
        <span className="carousel-caption">{current?.caption}</span>
        {current && (
          <a className="btn ghost sm" href={downloadHref(current)}>
            ⤓ Download
          </a>
        )}
      </div>
      {!fullscreen && pics.length > 1 && (
        <div className="thumbs" aria-label="Thumbnails">
          {pics.map((p, i) => (
            <button key={p.id} aria-current={i === index} onClick={() => go(i)} aria-label={`Show photo ${i + 1}`}>
              <img src={p.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
