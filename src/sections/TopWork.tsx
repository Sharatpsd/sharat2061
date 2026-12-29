import { useCallback, useEffect, useRef, useState } from "react";
import type { TopWork as Work } from "@/data/content";
import { odooIcons } from "@/data/odooIcons";
import { gsap, prefersReducedMotion, setScrollLocked } from "@/lib/motion";
import { Icon } from "@/components/Icon";

export type Tab = "deck" | "details";

const base = (w: Work) => `/work/${w.id}`;
const slideSrc = (w: Work, n: number) => `${base(w)}/slide-${n}.webp`;
const pdfSrc = (w: Work) => `${base(w)}/${w.id}.pdf`;

export function WorkCard({ w, onOpen }: { w: Work; onOpen: (w: Work, tab: Tab) => void }) {
  return (
    <article className="tw-card" aria-labelledby={`tw-${w.id}`}>
      <span className="tw-glow" aria-hidden="true" />
      <button type="button" className="tw-cover" onClick={() => onOpen(w, "deck")} data-cursor="Open">
        <img src={`${base(w)}/cover.webp`} alt="" width={800} height={600} loading="lazy" decoding="async" />
        <span className="tw-shine" aria-hidden="true" />
        <span className="tw-cover-cta">
          <Icon name="file" size={16} /> View full deck · {w.slides} slides
        </span>
        <span className="sr-only">Open the {w.title} deck</span>
      </button>
      <div className="tw-body">
        <p className="tw-meta">
          <span className="tw-index">{w.index}</span>
          <img src={odooIcons[w.icon]} alt="" width={18} height={18} />
          {w.area}
        </p>
        <h4 className="tw-name" id={`tw-${w.id}`}>
          {w.title}
        </h4>
        <p className="tw-line">{w.line}</p>
        <div className="tw-actions">
          <button type="button" className="btn btn-primary btn-small" onClick={() => onOpen(w, "deck")}>
            View deck <Icon name="arrow" size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => onOpen(w, "details")}>
            Details
          </button>
        </div>
      </div>
    </article>
  );
}

export function Viewer({ w, tab: initialTab, onClose }: { w: Work; tab: Tab; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [idx, setIdx] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const ready = loaded >= w.slides;
  const pct = Math.round((loaded / w.slides) * 100);

  // Preload every slide so paging is instant; the loader counts them in.
  useEffect(() => {
    let alive = true;
    for (let n = 1; n <= w.slides; n++) {
      const img = new Image();
      img.onload = img.onerror = () => alive && setLoaded((c) => c + 1);
      img.src = slideSrc(w, n);
    }
    return () => {
      alive = false;
    };
  }, [w]);

  const go = useCallback((d: number) => setIdx((i) => (i + d + w.slides) % w.slides), [w.slides]);

  // Entrance, focus, scroll lock.
  useEffect(() => {
    setScrollLocked(true);
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    if (!prefersReducedMotion() && root.current) {
      gsap.fromTo(root.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, ease: "power2.out" });
      gsap.fromTo(
        root.current.querySelector(".tw-modal"),
        { y: 40, scale: 0.96, clipPath: "inset(8% 6% 8% 6% round 18px)" },
        { y: 0, scale: 1, clipPath: "inset(0% 0% 0% 0% round 18px)", duration: 0.8, ease: "expo.out" },
      );
    }
    return () => {
      setScrollLocked(false);
      prev?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (tab === "deck" && e.key === "ArrowRight") go(1);
      else if (tab === "deck" && e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, go, onClose]);

  // Slide change animation.
  useEffect(() => {
    if (!ready || tab !== "deck" || prefersReducedMotion()) return;
    const img = stage.current?.querySelector("img");
    if (img) gsap.fromTo(img, { autoAlpha: 0, scale: 1.03 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: "power3.out" });
  }, [idx, ready, tab]);

  // Details reveal.
  useEffect(() => {
    if (tab !== "details" || prefersReducedMotion() || !root.current) return;
    gsap.from(root.current.querySelectorAll(".tw-details > *, .tw-points li"), {
      autoAlpha: 0,
      y: 16,
      duration: 0.6,
      stagger: 0.04,
      ease: "power3.out",
    });
  }, [tab]);

  // Touch swipe.
  const touchX = useRef<number | null>(null);

  return (
    <div
      ref={root}
      className="tw-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tw-modal-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      data-lenis-prevent
    >
      <div className="tw-modal">
        <header className="tw-modal-head">
          <div className="tw-modal-title">
            <img src={odooIcons[w.icon]} alt="" width={26} height={26} />
            <div>
              <p className="tw-meta">
                <span className="tw-index">{w.index}</span>
                {w.area}
              </p>
              <h3 id="tw-modal-title">{w.title}</h3>
            </div>
          </div>
          <div className="tw-tabs" role="tablist" aria-label="View">
            {(["deck", "details"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={tab === t ? "is-on" : undefined}
                onClick={() => setTab(t)}
              >
                {t === "deck" ? "Slides" : "Details"}
              </button>
            ))}
          </div>
          <div className="tw-modal-tools">
            <a className="btn btn-ghost btn-small" href={pdfSrc(w)} target="_blank" rel="noopener noreferrer">
              Open PDF <Icon name="external" size={15} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a className="tw-iconbtn" href={pdfSrc(w)} download aria-label="Download PDF">
              <Icon name="download" size={18} />
            </a>
            <button ref={closeBtn} type="button" className="tw-iconbtn" onClick={onClose} aria-label="Close">
              <span className="tw-x" aria-hidden="true" />
            </button>
          </div>
        </header>

        {tab === "deck" ? (
          <div className="tw-deck">
            <div
              ref={stage}
              className="tw-stage"
              onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX.current === null) return;
                const dx = e.changedTouches[0].clientX - touchX.current;
                if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
                touchX.current = null;
              }}
            >
              {ready ? (
                <img
                  key={idx}
                  src={slideSrc(w, idx + 1)}
                  alt={`${w.title}, slide ${idx + 1} of ${w.slides}`}
                  width={1600}
                  height={1200}
                />
              ) : (
                <div className="tw-loader" role="status" aria-live="polite">
                  <svg viewBox="0 0 120 120" aria-hidden="true">
                    <circle className="tw-ring-bg" cx="60" cy="60" r="52" />
                    <circle
                      className="tw-ring"
                      cx="60"
                      cy="60"
                      r="52"
                      style={{ strokeDashoffset: 327 - (327 * pct) / 100 }}
                    />
                  </svg>
                  <strong>{pct}%</strong>
                  <span>
                    Loading deck · {Math.min(loaded + 1, w.slides)} of {w.slides}
                  </span>
                  <div className="tw-skel" aria-hidden="true">
                    {Array.from({ length: w.slides }, (_, i) => (
                      <i key={i} className={i < loaded ? "on" : undefined} />
                    ))}
                  </div>
                </div>
              )}
              {ready ? (
                <>
                  <button type="button" className="tw-nav tw-prev" onClick={() => go(-1)} aria-label="Previous slide">
                    <Icon name="arrow" size={20} />
                  </button>
                  <button type="button" className="tw-nav tw-next" onClick={() => go(1)} aria-label="Next slide">
                    <Icon name="arrow" size={20} />
                  </button>
                  <span className="tw-count">
                    {String(idx + 1).padStart(2, "0")} / {String(w.slides).padStart(2, "0")}
                  </span>
                </>
              ) : null}
            </div>
            <div className="tw-thumbs" aria-label="Slides">
              {Array.from({ length: w.slides }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  className={i === idx ? "is-on" : undefined}
                  onClick={() => setIdx(i)}
                  aria-label={`Slide ${i + 1}`}
                  aria-current={i === idx}
                  disabled={!ready}
                >
                  {ready ? <img src={slideSrc(w, i + 1)} alt="" loading="lazy" /> : null}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="tw-details">
            <p className="tw-lede">{w.line}</p>
            <p className="tw-stat tw-stat-lg">
              <strong>{w.stat.value}</strong>
              <span>{w.stat.label}</span>
            </p>
            <h4 className="project-sub">What it does</h4>
            <ul className="tw-points">
              {w.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <ul className="tags" aria-label="Technology stack">
              {w.stack.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <div className="tw-actions">
              <button type="button" className="btn btn-primary btn-small" onClick={() => setTab("deck")}>
                See the slides <Icon name="arrow" size={15} />
              </button>
              <a className="btn btn-ghost btn-small" href={pdfSrc(w)} target="_blank" rel="noopener noreferrer">
                Open PDF <Icon name="external" size={15} />
              </a>
            </div>
            <p className="tw-note">All screens use demo data. Names, companies and amounts are made up.</p>
          </div>
        )}
      </div>
    </div>
  );
}
