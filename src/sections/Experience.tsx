import { useEffect, useRef } from "react";
import { journey } from "@/data/content";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

// ---- geometry (SVG units) ------------------------------------------------
const GROUND = 430;
const TOPS = [366, 312, 258, 204]; // top surface of each step
const XS = [50, 230, 410, 590]; // left edge of each step
const SW = 180; // step width
const HIP = 72; // hip height above the surface when standing
const L = 38; // thigh / shin length
const A = 30; // upper arm / forearm length
const SH = 58; // hip -> shoulder

const STEP_LABELS = [
  { role: "Backend Developer", sub: "Python, Django" },
  { role: "Full Stack Developer", sub: "Django + React" },
  { role: "ERP Developer", sub: "Odoo" },
  { role: "Junior Software Engineer", sub: "ERP, whole company" },
];

type Pose = {
  hx: number; hy: number; lean: number; tilt: number;
  fLx: number; fLy: number; fRx: number; fRy: number; // back / front foot
  bhx: number; bhy: number; fhx: number; fhy: number; // hands relative to the shoulder
  lap: number; breath: number; walk: number;
};

/** Two-bone IK. Returns the joint (knee / elbow) and the (possibly clamped) end point. */
function ik(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, pick: "right" | "down") {
  let dx = bx - ax;
  let dy = by - ay;
  let d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.5;
  if (d > max) {
    bx = ax + (dx / d) * max;
    by = ay + (dy / d) * max;
    dx = bx - ax;
    dy = by - ay;
    d = max;
  }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = ax + (dx / d) * a;
  const my = ay + (dy / d) * a;
  const px = -dy / d;
  const py = dx / d;
  const k1 = { x: mx + px * h, y: my + py * h };
  const k2 = { x: mx - px * h, y: my - py * h };
  const k = pick === "right" ? (k1.x > k2.x ? k1 : k2) : k1.y > k2.y ? k1 : k2;
  return { kx: k.x, ky: k.y, ex: bx, ey: by };
}

const rest = (i: number) => XS[i] - 34; // where he stands before climbing onto step i

/**
 * Career journey: a developer in a navy suit climbs four steps (Backend -> Full Stack -> ERP -> Junior
 * Software Engineer), smiling and composed all the way, and stands proud on the golden one.
 * Pure SVG + GSAP (two-bone IK for legs and arms), so it stays smooth and crisp at any size.
 */
export function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const el = root.current!;
    const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const legB = q<SVGPathElement>(".cl-legB");
    const legF = q<SVGPathElement>(".cl-legF");
    const armB = q<SVGPathElement>(".cl-armB");
    const armF = q<SVGPathElement>(".cl-armF");
    const shoeB = q<SVGElement>(".cl-shoeB");
    const shoeF = q<SVGElement>(".cl-shoeF");
    const handB = q<SVGElement>(".cl-handB");
    const handF = q<SVGElement>(".cl-handF");
    const torso = q<SVGGElement>(".cl-torso");
    const head = q<SVGGElement>(".cl-head");
    const laptop = q<SVGGElement>(".cl-laptop");

    const st: Pose = {
      hx: rest(0), hy: GROUND - HIP, lean: 4, tilt: 0,
      fLx: rest(0) - 9, fLy: GROUND, fRx: rest(0) + 11, fRy: GROUND,
      bhx: -4, bhy: 46, fhx: 16, fhy: 42,
      lap: 8, breath: 0.6, walk: 0,
    };

    const render = () => {
      const t = performance.now() / 1000;
      const br = Math.sin(t * (st.breath > 2 ? 11 : 6)) * st.breath;
      const lean = st.lean + br * 0.5;
      const bob = st.walk ? -Math.abs(Math.sin(st.hx * 0.14)) * 2.6 : 0;
      const hx = st.hx;
      const hy = st.hy + bob;
      const r = (lean * Math.PI) / 180;
      const shx = hx + Math.sin(r) * SH;
      const shy = hy - Math.cos(r) * SH + br * 0.35;

      torso.setAttribute("transform", `translate(${hx} ${hy}) rotate(${lean})`);
      head.setAttribute("transform", `translate(3 -62) rotate(${st.tilt})`);

      const lb = ik(hx - 2, hy, st.fLx, st.fLy, L, L, "right");
      legB.setAttribute("d", `M${hx - 2} ${hy}L${lb.kx} ${lb.ky}L${lb.ex} ${lb.ey}`);
      shoeB.setAttribute("transform", `translate(${lb.ex + 5} ${lb.ey - 2}) rotate(${(Math.atan2(lb.ey - lb.ky, lb.ex - lb.kx) * 180 / Math.PI - 90) * 0.7})`);
      const lf = ik(hx + 2, hy, st.fRx, st.fRy, L, L, "right");
      legF.setAttribute("d", `M${hx + 2} ${hy}L${lf.kx} ${lf.ky}L${lf.ex} ${lf.ey}`);
      shoeF.setAttribute("transform", `translate(${lf.ex + 5} ${lf.ey - 2}) rotate(${(Math.atan2(lf.ey - lf.ky, lf.ex - lf.kx) * 180 / Math.PI - 90) * 0.7})`);

      const ab = ik(shx - 3, shy, shx + st.bhx, shy + st.bhy, A, A, "down");
      armB.setAttribute("d", `M${shx - 3} ${shy}L${ab.kx} ${ab.ky}L${ab.ex} ${ab.ey}`);
      handB.setAttribute("transform", `translate(${ab.ex} ${ab.ey})`);
      const af = ik(shx + 3, shy, shx + st.fhx, shy + st.fhy, A, A, "down");
      armF.setAttribute("d", `M${shx + 3} ${shy}L${af.kx} ${af.ky}L${af.ex} ${af.ey}`);
      handF.setAttribute("transform", `translate(${af.ex} ${af.ey})`);
      laptop.setAttribute("transform", `translate(${af.ex + 3} ${af.ey - 6}) rotate(${st.lap})`);
    };

    // ---- timeline ---------------------------------------------------------
    const tl = gsap.timeline({ paused: true });
    tlRef.current = tl;

    const carry = { bhx: -4, bhy: 46, fhx: 16, fhy: 42, lap: 8 };

    const arc = (at: number, key: "fL" | "fR", x: number, y: number, dur: number, lift = 12, xEase = "sine.inOut") => {
      tl.to(st, { [`${key}x`]: x, duration: dur, ease: xEase }, at);
      tl.to(st, { [`${key}y`]: Math.min(y, GROUND) - lift, duration: dur * 0.5, ease: "sine.out" }, at);
      tl.to(st, { [`${key}y`]: y, duration: dur * 0.5, ease: "sine.in" }, at + dur * 0.5);
    };

    const walk = (at: number, surface: number, from: number, to: number) => {
      const stride = 26;
      const n = Math.max(2, Math.round((to - from) / stride));
      const dur = (to - from) / 105; // ~105 units per second, an easy stroll
      const per = dur / n;
      tl.set(st, { walk: 1 }, at);
      tl.to(st, { hx: to, lean: 5, duration: dur, ease: "none" }, at);
      for (let k = 0; k < n; k++) {
        const px = from + ((k + 1) / n) * (to - from);
        arc(at + k * per, k % 2 === 0 ? "fR" : "fL", px + (k % 2 === 0 ? 11 : -9), surface, per * 1.1, 9);
        tl.to(st, { bhx: k % 2 === 0 ? 12 : -8, duration: per, ease: "sine.inOut" }, at + k * per);
      }
      tl.set(st, { walk: 0 }, at + dur);
      return dur;
    };

    // One calm, confident stair: lead foot up, body rises smoothly, trailing foot follows.
    const climb = (at: number, i: number) => {
      const Tb = TOPS[i];
      const E = XS[i];
      tl.to(st, { lean: 9, tilt: -2, duration: 0.3, ease: "sine.inOut" }, at);
      tl.to(st, { bhx: 14, bhy: 44, duration: 0.5, ease: "sine.inOut" }, at + 0.1);
      arc(at + 0.1, "fR", E + 20, Tb, 0.55, 26);
      tl.to(st, { hx: E + 14, hy: Tb - HIP, lean: 7, duration: 0.85, ease: "sine.inOut" }, at + 0.4);
      arc(at + 0.4, "fL", E + 6, Tb, 0.7, 22, "power3.out");
      tl.to(st, { bhx: -6, bhy: 46, duration: 0.5, ease: "sine.inOut" }, at + 0.6);
      tl.to(st, { lean: 4, tilt: 0, ...carry, duration: 0.3, ease: "sine.out" }, at + 1.25);
      return 1.55;
    };

    // steps rise first, labels brighten as he reaches them
    tl.from(".cl-step", { scaleY: 0, transformOrigin: "50% 100%", duration: 0.7, stagger: 0.12, ease: "back.out(1.4)" }, 0);
    tl.from(".cl-fig", { autoAlpha: 0, duration: 0.4 }, 0.5);
    tl.set(".cl-label", { opacity: 0.55 }, 0);

    let t = 1.0;
    for (let i = 0; i < 4; i++) {
      t += climb(t, i);
      tl.to(`.cl-step-${i} .cl-label`, { opacity: 1, duration: 0.3 }, t - 1.4);
      if (i < 3) t += walk(t, TOPS[i], XS[i] + 16, rest(i + 1)) + 0.05;
    }

    // victory on the golden step
    const Tb = TOPS[3];
    const cx = XS[3] + 96;
    t += walk(t, Tb, XS[3] + 16, cx) + 0.1;
    tl.to(st, { hy: Tb - HIP + 9, lean: 6, duration: 0.25, ease: "power2.in" }, t);
    tl.to(st, { fLx: cx - 9, fRx: cx + 11, duration: 0.25 }, t);
    tl.to(st, { hx: cx, hy: Tb - HIP - 4, lean: -5, tilt: -6, bhx: -14, bhy: -52, fhx: 14, fhy: -54, lap: -18, breath: 0.4, duration: 0.32, ease: "power2.out" }, t + 0.25);
    tl.to(st, { fLy: Tb - 16, fRy: Tb - 16, duration: 0.28, ease: "power2.out" }, t + 0.25);
    tl.to(st, { fLy: Tb, fRy: Tb, hy: Tb - HIP, duration: 0.3, ease: "bounce.out" }, t + 0.6);
    tl.to(".cl-glow", { opacity: 1, duration: 0.6 }, t + 0.3);
    tl.add(() => {
      const layer = el.querySelector(".cl-confetti")!;
      const colors = ["#d6b36a", "#ebe7da", "#2f5445", "#1b2a4a"];
      for (let i = 0; i < 26; i++) {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        c.setAttribute("width", "6");
        c.setAttribute("height", "10");
        c.setAttribute("rx", "1");
        c.setAttribute("fill", colors[i % colors.length]);
        c.setAttribute("x", String(cx - 3));
        c.setAttribute("y", String(Tb - 150));
        layer.appendChild(c);
        gsap.to(c, {
          x: gsap.utils.random(-130, 130),
          y: gsap.utils.random(40, 190),
          rotation: gsap.utils.random(-360, 360),
          opacity: 0,
          duration: gsap.utils.random(1.2, 2),
          ease: "power2.out",
          onComplete: () => c.remove(),
        });
      }
    }, t + 0.3);
    tl.to(st, { lean: -3, breath: 0.8, duration: 0.5, ease: "sine.inOut" }, t + 1);

    render();

    if (prefersReducedMotion()) {
      gsap.ticker.remove(render);
      tl.progress(1);
      render();
      return () => {
        tl.kill();
      };
    }

    gsap.ticker.add(render);
    const trig = ScrollTrigger.create({ trigger: el.querySelector(".climb"), start: "top 75%", once: true, onEnter: () => tl.play() });
    return () => {
      trig.kill();
      gsap.ticker.remove(render);
      tl.kill();
    };
  }, []);

  return (
    <div ref={root} className="journey" aria-labelledby="journey-title">
      <h3 className="journey-title" id="journey-title">
        My career journey.
      </h3>
      <div className="journey-stage">
        <svg
          className="climb"
          viewBox="0 -70 800 540"
          role="img"
          aria-label="Animated illustration: a developer in a navy suit carrying a laptop climbs four steps, Backend Developer, Full Stack Developer, ERP Developer and Junior Software Engineer, smiling and composed, then stands proudly on the golden step."
        >
          <defs>
            <linearGradient id="cl-green" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2f5445" />
              <stop offset="1" stopColor="#12241c" />
            </linearGradient>
            <linearGradient id="cl-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e3c37c" />
              <stop offset="1" stopColor="#9a7a2c" />
            </linearGradient>
            <radialGradient id="cl-halo" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#d6b36a" stopOpacity="0.5" />
              <stop offset="1" stopColor="#d6b36a" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse className="cl-glow" cx={XS[3] + 96} cy={TOPS[3] - 70} rx="150" ry="130" fill="url(#cl-halo)" opacity="0" />

          {STEP_LABELS.map((s, i) => (
            <g key={s.role} className={`cl-step cl-step-${i}`}>
              <rect x={XS[i]} y={TOPS[i]} width={SW} height={GROUND - TOPS[i]} rx="10" fill={i === 3 ? "url(#cl-gold)" : "url(#cl-green)"} />
              <g className="cl-label" fill={i === 3 ? "#0a100e" : "#ebe7da"} textAnchor="middle">
                <text x={XS[i] + SW / 2} y={TOPS[i] + 28} className="cl-role">
                  {s.role}
                </text>
                <text x={XS[i] + SW / 2} y={TOPS[i] + 47} className="cl-sub">
                  {s.sub}
                </text>
              </g>
            </g>
          ))}
          <line x1="0" y1={GROUND} x2="800" y2={GROUND} stroke="rgba(10,16,14,0.35)" strokeWidth="2" />

          <g className="cl-fig">
            <path className="cl-armB" fill="none" stroke="#14213c" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <circle className="cl-handB" r="4.6" fill="#e0a67c" />
            <path className="cl-legB" fill="none" stroke="#14213c" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
            <g className="cl-shoeB">
              <ellipse cx="0" cy="0" rx="11" ry="4.6" fill="#0d1220" />
            </g>
            <path className="cl-legF" fill="none" stroke="#1b2a4a" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
            <g className="cl-shoeF">
              <ellipse cx="0" cy="0" rx="11" ry="4.6" fill="#0d1220" />
            </g>

            <g className="cl-torso">
              <path d="M-14 -57 Q-15 -62 -8 -62 L9 -62 Q15 -62 14 -56 L12 1 Q0 5 -12 1 Z" fill="#1b2a4a" />
              <polygon points="-3,-61 8,-61 2.5,-35" fill="#f6f3ec" />
              <polygon points="2,-58 6,-58 7,-39 4.5,-33 2,-39" fill="#d6b36a" />
              <path d="M-3 -61 L-8 -40 L-1 -28" stroke="#0f1a33" strokeWidth="1.5" fill="none" strokeLinecap="round" />
              <path d="M9 -61 L12 -40 L6 -30" stroke="#0f1a33" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.7" />
              <circle cx="-3" cy="-20" r="1.2" fill="#8d97ad" />
              <polygon points="-11,-47 -5,-48 -5,-44 -11,-43" fill="#f6f3ec" />
              <g className="cl-head">
                <rect x="-4" y="-6" width="9" height="10" rx="3" fill="#d49a70" />
                <ellipse cx="2" cy="-18" rx="13.5" ry="15.5" fill="#e6ac82" />
                <ellipse cx="-11" cy="-16" rx="2.6" ry="3.6" fill="#d49a70" />
                <path d="M-12.5 -22 C-15 -38 13 -41 16.5 -25 C12 -31 5 -31 -1 -28 C-6 -26 -10 -25 -12.5 -22Z" fill="#15110f" />
                <ellipse cx="9" cy="-19" rx="1.6" ry="2.1" fill="#15110f" />
                <circle cx="9.5" cy="-19.8" r="0.6" fill="#fff" />
                <path d="M5.5 -24 Q9.5 -26.5 13 -24" stroke="#15110f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                <path d="M13.5 -17 Q16.5 -13.5 13.5 -12.5" stroke="#c98b62" strokeWidth="1.2" fill="none" strokeLinecap="round" />
                <ellipse cx="6" cy="-11" rx="3.2" ry="2" fill="#ef9d8c" opacity="0.45" />
                <path d="M5.5 -9 Q10.5 -3 15.5 -9.5 Z" fill="#fff" stroke="#8a4b3a" strokeWidth="1.2" strokeLinejoin="round" />
              </g>
            </g>

            <path className="cl-armF" fill="none" stroke="#1b2a4a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <circle className="cl-handF" r="4.8" fill="#e0a67c" />
            <g className="cl-laptop">
              <rect x="-14" y="-17" width="28" height="19" rx="2.5" fill="#c9ccd2" stroke="#7d828c" strokeWidth="1.2" />
              <circle cx="0" cy="-7.5" r="2.4" fill="#7d828c" />
            </g>
            <g className="cl-confetti" />
          </g>
        </svg>
        <button type="button" className="journey-replay" onClick={() => tlRef.current?.restart()} aria-label="Replay the career climb animation">
          Replay
        </button>
      </div>
      <ol className="journey-dates">
        {journey.map((j) => (
          <li key={j.when}>
            <span className="path-when">{j.when}</span>
            <strong>{j.role}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
