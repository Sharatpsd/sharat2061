import { useEffect, useRef } from "react";
import { journey } from "@/data/content";
import { gsap, prefersReducedMotion, PLAY_ONCE } from "@/lib/motion";

/** Career path as a rising step chart: every step is taller than the last. Rendered inside About. */
export function Journey() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.set(".path-bar", { scaleY: 0, transformOrigin: "50% 100%" });
      gsap.set(".path-info", { autoAlpha: 0, y: 14 });
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".path-chart", start: "top 80%", toggleActions: PLAY_ONCE } });
      tl.to(".path-bar", { scaleY: 1, duration: 1.1, stagger: 0.28, ease: "expo.out" })
        .to(".path-info", { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.28, ease: "power3.out" }, 0.25);
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="journey" aria-labelledby="journey-title">
      <h3 className="journey-title" id="journey-title">
        One year. Four steps up.
      </h3>
      <ol className="path-chart">
        {journey.map((j) => (
          <li key={j.when} className={`path-step${"now" in j && j.now ? " is-now" : ""}`} style={{ ["--lv" as string]: j.level }}>
            <div className="path-info">
              {"now" in j && j.now ? <span className="path-now">Now</span> : null}
              <span className="path-when">{j.when}</span>
              <strong className="path-role">{j.role}</strong>
              <span className="path-where">{j.where}</span>
            </div>
            <div className="path-bar" aria-hidden="true" />
          </li>
        ))}
      </ol>
    </div>
  );
}
