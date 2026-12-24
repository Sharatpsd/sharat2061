import { useEffect, useRef } from "react";
import { journey } from "@/data/content";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

// ---- staircase geometry (SVG units) ----------------------------------------
const W = 920;
const FLOOR = 560;
const RISE = 18;
const TREAD = 28;
const LAND = 96; // landing length for the first three roles
const LAST = 150; // golden landing
const X0 = 110; // first riser
// ---- body ---------------------------------------------------------------------
const THIGH = 52;
const SHIN = 52;
const HIPH = 97; // hip height above the planted feet
const SH = 70; // hip -> shoulder
const T = 0.44; // seconds per footstep

const ROLES = [
  { role: "Backend Developer", sub: "Python, Django" },
  { role: "Full Stack Developer", sub: "Django + React" },
  { role: "ERP Developer", sub: "Odoo" },
  { role: "Junior Software Engineer", sub: "ERP, whole company" },
];

const SKYLINE = [
  [16, 40, 150], [60, 28, 214], [92, 50, 132], [150, 34, 246], [190, 46, 186], [244, 30, 276], [280, 54, 168],
  [342, 40, 226], [390, 26, 298], [422, 60, 198], [490, 36, 258], [532, 48, 178], [588, 30, 238], [626, 56, 208],
  [690, 40, 286], [736, 34, 168], [778, 60, 228], [846, 44, 198],
];

type P = { x: number; y: number };

function buildScene() {
  const outline: P[] = [{ x: 0, y: FLOOR }, { x: X0, y: FLOOR }];
  const risers: P[] = [];
  const landings: { x0: number; x1: number; y: number }[] = [];
  const holds: P[] = [];
  for (let x = 8; x <= X0 - 30; x += 36) holds.push({ x, y: FLOOR });
  let x = X0;
  let y = FLOOR;
  for (let s = 0; s < 4; s++) {
    for (let j = 0; j < 4; j++) {
      risers.push({ x, y });
      y -= RISE;
      outline.push({ x, y });
      const len = j < 3 ? TREAD : s < 3 ? LAND : LAST;
      if (j < 3) holds.push({ x: x + 3, y });
      else {
        landings.push({ x0: x, x1: x + len, y });
        const stop = s < 3 ? x + len - 30 : x + len * 0.5;
        for (let fx = x + 3; fx <= stop; fx += 36) holds.push({ x: fx, y });
      }
      x += len;
      outline.push({ x, y });
    }
  }
  outline.push({ x, y: FLOOR });
  const last = holds[holds.length - 1];
  holds.push({ x: last.x + 10, y: last.y }); // feet together at the end
  return { outline, risers, landings, holds };
}

const SCENE = buildScene();

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mid = (a: P, b: P) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const rad = (d: number) => (d * Math.PI) / 180;
const f1 = (n: number) => n.toFixed(1);

/** Tapered limb outline through a chain of points. */
function limb(pts: P[], ws: number[]) {
  const left: P[] = [];
  const right: P[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / d;
    const ny = (b.x - a.x) / d;
    const w = ws[i] / 2;
    left.push({ x: p.x + nx * w, y: p.y + ny * w });
    right.push({ x: p.x - nx * w, y: p.y - ny * w });
  });
  return "M" + [...left, ...right.reverse()].map((p) => `${f1(p.x)} ${f1(p.y)}`).join("L") + "Z";
}

/** Two-bone IK; the knee points forward. */
function knee(hip: P, ankle: P) {
  let dx = ankle.x - hip.x;
  let dy = ankle.y - hip.y;
  let d = Math.hypot(dx, dy) || 0.001;
  const max = THIGH + SHIN - 0.5;
  let end = ankle;
  if (d > max) {
    end = { x: hip.x + (dx / d) * max, y: hip.y + (dy / d) * max };
    dx = end.x - hip.x;
    dy = end.y - hip.y;
    d = max;
  }
  const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a));
  const mx = hip.x + (dx / d) * a;
  const my = hip.y + (dy / d) * a;
  const k1 = { x: mx - (dy / d) * h, y: my + (dx / d) * h };
  const k2 = { x: mx + (dy / d) * h, y: my - (dx / d) * h };
  return { k: k1.x > k2.x ? k1 : k2, end };
}

/** Arm from shoulder by angles (0 = hanging down, 90 = straight forward, 180 = up). */
function arm(sh: P, a1: number, a2: number) {
  const el = { x: sh.x + Math.sin(rad(a1)) * 36, y: sh.y + Math.cos(rad(a1)) * 36 };
  const hd = { x: el.x + Math.sin(rad(a1 + a2)) * 33, y: el.y + Math.cos(rad(a1 + a2)) * 33 };
  return { el, hd };
}

/** Gait at time t: hip, both feet (heel points) and the swing foot's toe angle. */
function gait(t: number) {
  const h = SCENE.holds;
  const n = h.length;
  const u = Math.max(0, t / T);
  let k = 1 + Math.floor(u);
  let f = u - Math.floor(u);
  if (k > n - 2) {
    k = n - 2;
    f = 1;
  }
  const a = h[k - 1];
  const b = h[k];
  const c = h[k + 1];
  const m0 = mid(a, b);
  const m1 = mid(b, c);
  const s = 0.5 - 0.5 * Math.cos(Math.PI * f);
  const lift = 11 + Math.max(0, a.y - c.y) * 0.28;
  const swing = { x: lerp(a.x, c.x, s), y: lerp(a.y, c.y, s) - lift * Math.sin(Math.PI * f) };
  const swingRot = 12 * Math.sin(Math.PI * f) * (1 - 0.6 * f);
  const swingIsNear = (k - 1) % 2 === 1; // odd holds belong to the near leg
  return {
    hip: { x: lerp(m0.x, m1.x, f) + 6, y: lerp(m0.y, m1.y, f) - HIPH - 2.2 * Math.sin(Math.PI * f) },
    near: swingIsNear ? swing : b,
    far: swingIsNear ? b : swing,
    nearRot: swingIsNear ? swingRot : 0,
    farRot: swingIsNear ? 0 : swingRot,
    phase: Math.PI * (k + f),
    climbing: c.y < b.y || b.y < a.y,
  };
}

const END = (SCENE.holds.length - 2) * T;

/**
 * Career journey: a businessman with a briefcase walks up a staircase, one landing per role, and
 * ends on the golden landing. Procedural gait on real steps (constant rhythm, IK legs), so the
 * motion is continuous and smooth at any size.
 */
export function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const replay = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current!;
    const q = <E extends Element>(s: string) => el.querySelector<E>(s)!;
    const legFar = q<SVGPathElement>(".bm-legFar");
    const legNear = q<SVGPathElement>(".bm-legNear");
    const shoeFar = q<SVGGElement>(".bm-shoeFar");
    const shoeNear = q<SVGGElement>(".bm-shoeNear");
    const armFar = q<SVGPathElement>(".bm-armFar");
    const armNear = q<SVGPathElement>(".bm-armNear");
    const handFar = q<SVGCircleElement>(".bm-handFar");
    const handNear = q<SVGCircleElement>(".bm-handNear");
    const torso = q<SVGGElement>(".bm-torso");
    const head = q<SVGGElement>(".bm-head");
    const bag = q<SVGGElement>(".bm-bag");
    const glow = q<SVGEllipseElement>(".bm-glow");
    const labels = Array.from(el.querySelectorAll<SVGGElement>(".bm-label"));
    const lit = labels.map(() => false);

    let start = 0;
    let playing = false;
    let lean = 3;
    let last = performance.now();
    let celebrated = false;

    const confetti = () => {
      const layer = q<SVGGElement>(".bm-confetti");
      const L = SCENE.landings[3];
      const cx = (L.x0 + L.x1) / 2;
      const colors = ["#d6b36a", "#ebe7da", "#2f5445", "#1c2742"];
      for (let i = 0; i < 28; i++) {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        c.setAttribute("width", "5");
        c.setAttribute("height", "9");
        c.setAttribute("rx", "1");
        c.setAttribute("fill", colors[i % colors.length]);
        c.setAttribute("x", String(cx));
        c.setAttribute("y", String(L.y - 230));
        layer.appendChild(c);
        gsap.to(c, {
          x: gsap.utils.random(-150, 150),
          y: gsap.utils.random(60, 220),
          rotation: gsap.utils.random(-360, 360),
          opacity: 0,
          duration: gsap.utils.random(1.3, 2.2),
          ease: "power2.out",
          onComplete: () => c.remove(),
        });
      }
    };

    const draw = (t: number, dt: number) => {
      const g = gait(t);
      const v = Math.min(1, Math.max(0, (t - END) / 0.7));
      const ve = v * v * (3 - 2 * v);
      const target = (g.climbing ? 8 : 3) * (1 - ve) - 2 * ve;
      lean += (target - lean) * Math.min(1, dt * 5);
      const hip = { x: g.hip.x, y: g.hip.y - 5 * ve };

      // legs
      const leg = (path: SVGPathElement, shoe: SVGGElement, heel: P, rot: number, dx: number) => {
        const ankle = { x: heel.x + 4 * Math.cos(rad(rot)) + 7 * Math.sin(rad(rot)), y: heel.y - 7 * Math.cos(rad(rot)) + 4 * Math.sin(rad(rot)) };
        const hp = { x: hip.x + dx, y: hip.y };
        const { k, end } = knee(hp, ankle);
        path.setAttribute("d", limb([hp, k, end], [17, 12.5, 9.5]));
        shoe.setAttribute("transform", `translate(${f1(end.x - (ankle.x - heel.x))} ${f1(end.y - (ankle.y - heel.y))}) rotate(${f1(rot)})`);
      };
      leg(legFar, shoeFar, g.far, g.farRot, -2);
      leg(legNear, shoeNear, g.near, g.nearRot, 1);

      // torso + head
      torso.setAttribute("transform", `translate(${f1(hip.x)} ${f1(hip.y)}) rotate(${f1(lean)})`);
      head.setAttribute("transform", `translate(3 -78) rotate(${f1(-4 * ve + Math.sin(g.phase * 2) * 0.6)})`);

      // arms: far arm swings opposite the near leg; near arm carries the briefcase
      const sh = { x: hip.x + Math.sin(rad(lean)) * SH, y: hip.y - Math.cos(rad(lean)) * SH };
      const swingFar = 18 * Math.cos(g.phase) * (1 - ve);
      const far = arm({ x: sh.x - 2, y: sh.y }, lerp(swingFar, 158, ve), lerp(28 + swingFar * 0.4, 12, ve));
      armFar.setAttribute("d", limb([{ x: sh.x - 2, y: sh.y }, far.el, far.hd], [12, 10, 8]));
      handFar.setAttribute("cx", f1(far.hd.x));
      handFar.setAttribute("cy", f1(far.hd.y));
      const swingNear = -5 * Math.cos(g.phase) * (1 - ve);
      const near = arm({ x: sh.x + 2, y: sh.y }, swingNear, 6);
      armNear.setAttribute("d", limb([{ x: sh.x + 2, y: sh.y }, near.el, near.hd], [12.5, 10.5, 8.5]));
      handNear.setAttribute("cx", f1(near.hd.x));
      handNear.setAttribute("cy", f1(near.hd.y));
      bag.setAttribute("transform", `translate(${f1(near.hd.x)} ${f1(near.hd.y)}) rotate(${f1(-swingNear * 0.5)})`);

      // labels light up as he reaches each landing
      SCENE.landings.forEach((L, i) => {
        const on = hip.x >= L.x0 + 8 && hip.y < L.y;
        if (on !== lit[i]) {
          lit[i] = on;
          labels[i].style.opacity = on ? "1" : "0.5";
        }
      });
      glow.style.opacity = String(ve);
      if (v > 0 && !celebrated) {
        celebrated = true;
        confetti();
      }
    };

    const tick = () => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      draw(playing ? (now - start) / 1000 : 0, dt);
    };

    replay.current = () => {
      start = performance.now();
      playing = true;
      celebrated = false;
    };

    if (prefersReducedMotion()) {
      lean = -2;
      draw(END + 1, 1);
      return;
    }

    draw(0, 1);
    gsap.ticker.add(tick);
    const trig = ScrollTrigger.create({ trigger: el.querySelector(".stairs"), start: "top 75%", once: true, onEnter: () => replay.current() });
    return () => {
      trig.kill();
      gsap.ticker.remove(tick);
    };
  }, []);

  const L3 = SCENE.landings[3];

  return (
    <div ref={root} className="journey" aria-labelledby="journey-title">
      <h3 className="journey-title" id="journey-title">
        My career journey.
      </h3>
      <div className="journey-stage">
        <svg
          className="stairs"
          viewBox={`0 -30 ${W} 630`}
          role="img"
          aria-label="Animated illustration: a businessman in a navy suit carrying a briefcase walks up a staircase past four landings, Backend Developer, Full Stack Developer, ERP Developer and Junior Software Engineer, and stands proudly on the golden landing."
        >
          <defs>
            <linearGradient id="bm-step" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fdfcf8" />
              <stop offset="1" stopColor="#e2ddcf" />
            </linearGradient>
            <linearGradient id="bm-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e6c886" />
              <stop offset="1" stopColor="#a5843a" />
            </linearGradient>
            <radialGradient id="bm-halo" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#d6b36a" stopOpacity="0.45" />
              <stop offset="1" stopColor="#d6b36a" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g className="bm-sky" fill="#0a100e" opacity="0.035">
            {SKYLINE.map(([x, w, h]) => (
              <rect key={x} x={x} y={FLOOR - h} width={w} height={h} />
            ))}
          </g>
          <ellipse className="bm-glow" cx={(L3.x0 + L3.x1) / 2} cy={L3.y - 110} rx="170" ry="150" fill="url(#bm-halo)" style={{ opacity: 0 }} />

          <polygon points={SCENE.outline.map((p) => `${p.x},${p.y}`).join(" ")} fill="url(#bm-step)" stroke="rgba(10,16,14,0.14)" strokeWidth="1" />
          <rect x={L3.x0} y={L3.y} width={L3.x1 - L3.x0} height={FLOOR - L3.y} fill="url(#bm-gold)" />
          {SCENE.risers.map((r) => (
            <g key={`${r.x}-${r.y}`}>
              <line x1={r.x} y1={r.y - RISE} x2={r.x} y2={r.y} stroke="rgba(10,16,14,0.12)" strokeWidth="1.2" />
              <line x1={r.x} y1={r.y - RISE + 0.8} x2={r.x + 20} y2={r.y - RISE + 0.8} stroke="#ffffff" strokeWidth="1.4" opacity="0.9" />
            </g>
          ))}
          <line x1="0" y1={FLOOR} x2={W} y2={FLOOR} stroke="rgba(10,16,14,0.22)" strokeWidth="1.5" />

          {SCENE.landings.map((L, i) => (
            <g key={ROLES[i].role} className="bm-label" style={{ opacity: 0.5 }} textAnchor="middle" fill={i === 3 ? "#0a100e" : "#24302a"}>
              <text x={(L.x0 + L.x1) / 2} y={L.y + 26} className="cl-role">
                {ROLES[i].role}
              </text>
              <text x={(L.x0 + L.x1) / 2} y={L.y + 43} className="cl-sub">
                {ROLES[i].sub}
              </text>
            </g>
          ))}

          <g className="bm-man">
            <path className="bm-armFar" fill="#141c31" />
            <circle className="bm-handFar" r="4.4" fill="#cf9670" />
            <path className="bm-legFar" fill="#141c31" stroke="#141c31" strokeWidth="1" strokeLinejoin="round" />
            <g className="bm-shoeFar">
              <path d="M-4 0 L23 0 Q27 0 26 -3 Q23 -7.5 13 -8.5 L-2 -8.5 Q-5 -6 -4 0Z" fill="#0b0c0f" />
            </g>
            <path className="bm-legNear" fill="#1c2742" stroke="#1c2742" strokeWidth="1" strokeLinejoin="round" />
            <g className="bm-shoeNear">
              <path d="M-4 0 L23 0 Q27 0 26 -3 Q23 -7.5 13 -8.5 L-2 -8.5 Q-5 -6 -4 0Z" fill="#0d0e11" />
              <path d="M6 -7.5 Q14 -8 21 -4.5" stroke="#3a3d45" strokeWidth="1" fill="none" />
            </g>

            <g className="bm-torso">
              <path d="M-11 -78 Q-15 -50 -13 -8 L-12 13 L13 13 Q15 -10 13 -40 Q14 -63 10 -74 Q6 -81 -2 -81 Z" fill="#1c2742" />
              <path d="M-11 -78 Q-15 -50 -13 -8 L-12 13 L-6 13 Q-9 -30 -6 -76 Z" fill="#141c31" opacity="0.6" />
              <polygon points="3,-80 10.5,-77 8,-67" fill="#f5f3ee" />
              <polygon points="8,-74 10.5,-73 10,-58 8.6,-55.5 7.4,-58" fill="#c9a55a" />
              <path d="M6 -78 Q10 -64 6.5 -50" stroke="#101729" strokeWidth="1.3" fill="none" />
              <circle cx="10.5" cy="-33" r="1.1" fill="#56607a" />
              <g className="bm-head">
                <rect x="-4" y="-9" width="9" height="11" rx="3" fill="#cf9670" />
                <path d="M-9 -14 C-12 -24 -8 -34 2 -35 C10 -35 14 -30 14 -24 L15 -21 Q18.5 -18 15 -17 L15 -13 Q15 -9 12 -8 Q8 -5 4 -6 C0 -6 -4 -8 -7 -10 Z" fill="#e2ab84" />
                <ellipse cx="-3" cy="-20" rx="2.6" ry="3.6" fill="#cf9670" />
                <path d="M-10 -16 C-14 -29 -6 -37.5 4 -36.5 C11 -36.5 15.5 -31 14.5 -27 C10 -30 4 -30.5 -1 -28.5 C-4 -26.5 -6 -22 -7 -17 Z" fill="#17120f" />
                <ellipse cx="9.6" cy="-23" rx="1.25" ry="1.05" fill="#17120f" />
                <path d="M7.5 -26 Q10 -27.2 12.5 -26.2" stroke="#17120f" strokeWidth="1.1" fill="none" strokeLinecap="round" />
                <path d="M9.6 -11.6 Q12.4 -9.6 14.3 -12.2" stroke="#8a4b3a" strokeWidth="1.1" fill="none" strokeLinecap="round" />
              </g>
            </g>

            <path className="bm-armNear" fill="#1c2742" />
            <circle className="bm-handNear" r="4.6" fill="#e2ab84" />
            <g className="bm-bag">
              <path d="M-7 5 Q-7 -2 0 -2 Q7 -2 7 5" stroke="#101114" strokeWidth="2.6" fill="none" />
              <rect x="-24" y="4" width="48" height="31" rx="3.5" fill="#17181c" />
              <path d="M-24 12 H24" stroke="#2b2d34" strokeWidth="1.2" />
              <rect x="-3" y="9.5" width="6" height="5" rx="1" fill="#c9a55a" />
            </g>
          </g>
          <g className="bm-confetti" />
        </svg>
        <button type="button" className="journey-replay" onClick={() => replay.current()} aria-label="Replay the career climb animation">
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
