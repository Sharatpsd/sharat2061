import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { profile, projects, topWork, type Project, type TopWork } from "@/data/content";
import { gsap, isFinePointer, prefersReducedMotion, PLAY_ONCE } from "@/lib/motion";
import { SectionHead } from "@/components/SectionHead";
import { Icon } from "@/components/Icon";
import { Viewer, WorkCard, type Tab } from "./TopWork";
import bite from "@/assets/img/bite-960.webp";
import dairy from "@/assets/img/dairy-960.webp";
import researchCover from "@/assets/img/research-800.webp";

const covers: Record<string, string> = { bite, dairy, research: researchCover };

function ProjectCard({ p }: { p: Project }) {
  const [main, ...rest] = p.links;
  return (
    <article className={`tw-card tw-card-${p.id}`} aria-labelledby={`tw-${p.id}`}>
      <span className="tw-glow" aria-hidden="true" />
      <a className="tw-cover" href={main.href} target="_blank" rel="noopener noreferrer" data-cursor="Explore">
        <img src={covers[p.id]} alt="" loading="lazy" decoding="async" />
        <span className="tw-shine" aria-hidden="true" />
        <span className="tw-cover-cta">
          {main.label} <Icon name="external" size={15} />
        </span>
        <span className="sr-only">
          {main.label} for {p.title} (opens in a new tab)
        </span>
      </a>
      <div className="tw-body">
        <p className="tw-meta">
          <span className="tw-index">{p.index}</span>
          {p.kind}
        </p>
        <h4 className="tw-name" id={`tw-${p.id}`}>
          {p.title}
        </h4>
        <p className="tw-line">{p.description}</p>
        <ul className="tw-tags" aria-label="Technology stack">
          {p.stack.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <div className="tw-actions">
          <a className="btn btn-primary btn-small" href={main.href} target="_blank" rel="noopener noreferrer">
            {main.label} <Icon name="external" size={15} />
          </a>
          {rest.map((l) => (
            <a key={l.href} className="btn btn-ghost btn-small" href={l.href} target="_blank" rel="noopener noreferrer">
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

export function Projects() {
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<{ w: TopWork; tab: Tab } | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const onOpen = useCallback((w: TopWork, tab: Tab) => setOpen({ w, tab }), []);

  useEffect(() => {
    if (prefersReducedMotion() || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".tw-row").forEach((row) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: "top 80%", toggleActions: PLAY_ONCE } });
        // Cards drop in one after another and land with a small bounce.
        tl.from(row.querySelectorAll(".tw-rowhead"), { autoAlpha: 0, y: -30, duration: 0.7, ease: "power3.out" })
          .from(
            row.querySelectorAll(".tw-card"),
            { autoAlpha: 0, y: -120, rotate: -2, duration: 1.15, stagger: 0.18, ease: "back.out(1.5)" },
            0.1,
          )
          .from(row.querySelectorAll(".tw-more"), { autoAlpha: 0, y: -30, duration: 0.8, ease: "back.out(2)" }, 0.7)
          .fromTo(
          row.querySelectorAll(".tw-cover img"),
          { clipPath: "inset(0 0 100% 0)", scale: 1.12 },
          { clipPath: "inset(0 0 0% 0)", scale: 1, duration: 1.2, stagger: 0.18, ease: "expo.inOut" },
          0.25,
        );
      });
    }, root);

    const cleanups: (() => void)[] = [];
    if (isFinePointer()) {
      root.current.querySelectorAll<HTMLElement>(".tw-card").forEach((card) => {
        const rx = gsap.quickTo(card, "rotationX", { duration: 0.7, ease: "power3.out" });
        const ry = gsap.quickTo(card, "rotationY", { duration: 0.7, ease: "power3.out" });
        const move = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          ry((px - 0.5) * 6);
          rx((py - 0.5) * -6);
          card.style.setProperty("--mx", `${px * 100}%`);
          card.style.setProperty("--my", `${py * 100}%`);
        };
        const leave = () => {
          rx(0);
          ry(0);
        };
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerleave", leave);
        cleanups.push(() => {
          card.removeEventListener("pointermove", move);
          card.removeEventListener("pointerleave", leave);
        });
      });
    }
    return () => {
      cleanups.forEach((c) => c());
      ctx.revert();
    };
  }, []);

  return (
    <section ref={root} className="section work" id="work" aria-labelledby="work-title">
      <div className="container">
        <SectionHead index="04" label="Work" id="work-title" title="Production work list." align="center" />

        <div className="tw-row">
          <h3 className="tw-rowhead">
            <span className="tw-dot" aria-hidden="true" /> Automation
          </h3>
          <div className="tw-grid">
            {topWork.map((w) => (
              <WorkCard key={w.id} w={w} onOpen={onOpen} />
            ))}
          </div>
          <div className="tw-more">
            <a className="btn btn-primary" href={profile.links.workList} target="_blank" rel="noopener noreferrer">
              See the full work list <Icon name="external" size={16} />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </div>

        <div className="tw-row">
          <h3 className="tw-rowhead">Full-stack projects</h3>
          <div className="tw-grid">
            {projects.map((p) => (
              <ProjectCard key={p.id} p={p} />
            ))}
          </div>
        </div>
      </div>
      {open ? createPortal(<Viewer key={open.w.id} w={open.w} tab={open.tab} onClose={close} />, document.body) : null}
    </section>
  );
}
