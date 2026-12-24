import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { Monogram } from "./Monogram";

// Intro words: each one gets its own backdrop (bg / ink / accent colour).
type Word = { text: string; bg: string; ink: string; accent: string; size?: string };
const WORDS: readonly Word[] = [
  { text: "ANY PROBLEM.", bg: "#0a100e", ink: "#ebe7da", accent: "#d6b36a" },
  { text: "ANY STACK.", bg: "#d6b36a", ink: "#0a100e", accent: "#0a100e" },
  { text: "GIVE ME YOUR REQUIREMENT.", bg: "#17221d", ink: "#ebe7da", accent: "#d6b36a", size: "clamp(1.6rem, 6.4vw, 6rem)" },
  { text: "I WILL DO IT.", bg: "#ebe7da", ink: "#0a100e", accent: "#d6b36a" },
  { text: "HIRE ME.", bg: "#0a100e", ink: "#ebe7da", accent: "#d6b36a" },
];

/**
 * Intro sequence: the monogram draws itself while real page assets load
 * (fonts + window load, capped so it never blocks), then the curtain lifts.
 * Skipped for reduced motion and shortened on repeat visits in the same session.
 */
export function Loader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const countEl = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const quick = prefersReducedMotion();
    const finish = () => {
      setGone(true);
      onDone();
    };

    if (quick) {
      gsap.set(".loader-big-wrap", { display: "none" });
      gsap.to(el, { autoAlpha: 0, duration: 0.45, ease: "power2.out", delay: 0.1, onComplete: finish });
      return;
    }

    const setCountText = (n: number) => {
      if (countEl.current) countEl.current.textContent = String(n).padStart(3, "0");
    };
    const progress = { v: 0 };
    const ready = Promise.race([
      Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        document.readyState === "complete"
          ? Promise.resolve()
          : new Promise((r) => window.addEventListener("load", r, { once: true })),
      ]),
      new Promise((r) => setTimeout(r, 2200)),
    ]);

    const ctx = gsap.context(() => {
      gsap.set(".mono-s, .mono-m", { strokeDasharray: 1, strokeDashoffset: 1 });
      setCountText(1);
      const tl = gsap.timeline();
      // Words: ANY PROBLEM. -> ANY STACK. -> I WILL DO IT. -> HIRE ME. (last one stays until the curtain lifts)
      const words = gsap.utils.toArray<HTMLElement>(".loader-big");
      gsap.set(words, { yPercent: 110, autoAlpha: 0 });
      words.forEach((w, i) => {
        const at = 0.2 + i * 1.05;
        const c = WORDS[i];
        tl.call(() => {
          el.style.setProperty("--l-bg", c.bg);
          el.style.setProperty("--l-ink", c.ink);
          el.style.setProperty("--l-accent", c.accent);
        }, undefined, at);
        // Only one word is ever visible: it is shown right before it rises and hidden once it has left.
        tl.set(w, { autoAlpha: 1 }, at);
        tl.to(w, { yPercent: 0, duration: 0.6, ease: "expo.out" }, at);
        if (i < words.length - 1) {
          tl.to(w, { yPercent: -110, duration: 0.4, ease: "expo.in" }, at + 0.8);
          tl.set(w, { autoAlpha: 0 }, at + 1.2);
        }
      });

      tl.to(".mono-s", { strokeDashoffset: 0, duration: 1.1, ease: "power3.inOut" }, 0)
        .to(".mono-m", { strokeDashoffset: 0, duration: 1.1, ease: "power3.inOut" }, "-=0.75")
        .from(".loader-word", { yPercent: 110, duration: 0.9, stagger: 0.06 }, 0.2)
        .to(progress, {
          v: 99,
          duration: 4.7,
          ease: "none",
          onUpdate: () => setCountText(Math.round(progress.v)),
        }, 0.2);

      ready.then(() => {
        tl.then(() => {
          gsap
            .timeline({ onComplete: finish })
            .to(progress, { v: 100, duration: 0.35, ease: "power1.out", onUpdate: () => setCountText(Math.round(progress.v)) })
            // Netflix-style handover: the final word zooms toward the viewer and the page shows through it.
            .to(".loader-word, .loader-count, .loader-mark", { autoAlpha: 0, duration: 0.25, ease: "power1.in" })
            .to(".loader-big-wrap", { scale: 22, duration: 1.05, ease: "expo.in", transformOrigin: "50% 52%" }, "<0.05")
            .to(el, { backgroundColor: "rgba(10, 16, 14, 0)", duration: 0.5, ease: "power1.in" }, "-=0.55")
            .to(".loader-big-wrap", { autoAlpha: 0, duration: 0.3, ease: "power1.out" }, "-=0.3");
        });
      });
    }, el);
    return () => ctx.revert();
  }, [onDone]);

  if (gone) return null;

  return (
    <div ref={root} className="loader" role="status" aria-live="polite" aria-label="Loading portfolio">
      <div className="loader-inner">
        <Monogram className="loader-mark" />
        <div className="loader-big-wrap" aria-hidden="true">
          {WORDS.map((w) => (
            <span key={w.text} className="mask loader-big-mask">
              <span className="loader-big" style={w.size ? { fontSize: w.size } : undefined}>
                {w.text}
              </span>
            </span>
          ))}
        </div>
        <div className="loader-line">
          <span className="mask">
            <span className="loader-word">Sharat Acharja Mugdho</span>
          </span>
          <span className="mask">
            <span className="loader-word loader-sub">Software Engineer · Portfolio 2026</span>
          </span>
        </div>
      </div>
      <span className="mask loader-count-wrap" aria-hidden="true">
        <span ref={countEl} className="loader-count">000</span>
      </span>
    </div>
  );
}
