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
    const handFar = q<SVGEllipseElement>(".bm-handFar");
    const handNear = q<SVGEllipseElement>(".bm-handNear");
    const cuffFar = q<SVGPathElement>(".bm-cuffFar");
    const cuffNear = q<SVGPathElement>(".bm-cuffNear");
    const hand = (h: SVGEllipseElement, cuff: SVGPathElement, el: P, hd: P, ang: number) => {
      const d = { x: Math.sin(rad(ang)), y: Math.cos(rad(ang)) };
      const c = { x: el.x + (hd.x - el.x) * 0.88, y: el.y + (hd.y - el.y) * 0.88 };
      cuff.setAttribute("d", limb([c, hd], [8.6, 8.2]));
      h.setAttribute("transform", `translate(${f1(hd.x + d.x * 3.4)} ${f1(hd.y + d.y * 3.4)}) rotate(${f1(90 - ang)})`);
    };
    const torso = q<SVGGElement>(".bm-torso");
    const head = q<SVGGElement>(".bm-head");
    const bag = q<SVGGElement>(".bm-bag");
    const glow = q<SVGEllipseElement>(".bm-glow");
    const shadow = q<SVGEllipseElement>(".bm-shadow");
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

      const support = Math.max(g.near.y, g.far.y);
      shadow.setAttribute("cx", f1(hip.x + 4));
      shadow.setAttribute("cy", f1(support));
      // torso + head
      torso.setAttribute("transform", `translate(${f1(hip.x)} ${f1(hip.y)}) rotate(${f1(lean)})`);
      head.setAttribute("transform", `translate(3 -76.5) rotate(${f1(-4 * ve + Math.sin(g.phase * 2) * 0.6)})`);

      // arms: far arm swings opposite the near leg; near arm carries the briefcase
      const sh = { x: hip.x + Math.sin(rad(lean)) * SH, y: hip.y - Math.cos(rad(lean)) * SH };
      const swingFar = 18 * Math.cos(g.phase) * (1 - ve);
      const far = arm({ x: sh.x - 2, y: sh.y }, lerp(swingFar, 158, ve), lerp(28 + swingFar * 0.4, 12, ve));
      const farA1 = lerp(swingFar, 158, ve);
      const farA2 = lerp(28 + swingFar * 0.4, 12, ve);
      armFar.setAttribute("d", limb([{ x: sh.x - 2, y: sh.y }, far.el, far.hd], [12.5, 10.5, 8.2]));
      hand(handFar, cuffFar, far.el, far.hd, farA1 + farA2);
      const swingNear = -5 * Math.cos(g.phase) * (1 - ve);
      const near = arm({ x: sh.x + 2, y: sh.y }, swingNear, 6);
      armNear.setAttribute("d", limb([{ x: sh.x + 2, y: sh.y }, near.el, near.hd], [13, 11, 8.6]));
      hand(handNear, cuffNear, near.el, near.hd, swingNear + 6);
      bag.setAttribute("transform", `translate(${f1(near.hd.x)} ${f1(near.hd.y + 3)}) rotate(${f1(-swingNear * 0.5)})`);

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
            <linearGradient id="bm-suit" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#2a3658" />
              <stop offset="0.55" stopColor="#1e2946" />
              <stop offset="1" stopColor="#151d33" />
            </linearGradient>
            <linearGradient id="bm-skin" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#efc19e" />
              <stop offset="1" stopColor="#d9a07a" />
            </linearGradient>
            <linearGradient id="bm-tie" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#d9b86c" />
              <stop offset="1" stopColor="#a9883f" />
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

          <ellipse className="bm-shadow" rx="30" ry="4.2" fill="#0a100e" opacity="0.16" />
          <g className="bm-man">
            <path className="bm-armFar" fill="#131a2e" />
            <path className="bm-cuffFar" fill="#dcd8cf" />
            <ellipse className="bm-handFar" rx="4.8" ry="3.7" fill="#cf9670" />
            <path className="bm-legFar" fill="#141c31" stroke="#141c31" strokeWidth="1" strokeLinejoin="round" />
            <g className="bm-shoeFar">
              <path d="M-4 0 L23 0 Q27 0 26 -3 Q23 -7.5 13 -8.5 L-2 -8.5 Q-5 -6 -4 0Z" fill="#0b0c0f" />
            </g>
            <path className="bm-legNear" fill="url(#bm-suit)" stroke="#1c2742" strokeWidth="1" strokeLinejoin="round" />
            <g className="bm-shoeNear">
              <path d="M-4 0 L23 0 Q27 0 26 -3 Q23 -7.5 13 -8.5 L-2 -8.5 Q-5 -6 -4 0Z" fill="#0d0e11" />
              <path d="M6 -7.5 Q14 -8 21 -4.5" stroke="#3a3d45" strokeWidth="1" fill="none" />
            </g>

            <g className="bm-torso">
              {/* neck */}
              <path d="M-1.5 -80 L6.5 -79 L6 -70 L-1 -71 Z" fill="#c98e68" />
              {/* jacket */}
              <path d="M-12 -77 C-14 -70 -15 -58 -14.5 -44 C-14 -30 -13.5 -14 -13 0 L-12.5 14 C-4 15.5 5 15.5 14 13.5 L14.5 0 C15 -12 15.5 -24 14.8 -36 C14.4 -46 15.5 -58 13.5 -68 C12.5 -74 9.5 -79 4 -80.5 C-2 -82 -8 -80.5 -12 -77Z" fill="url(#bm-suit)" />
              <path d="M-12 -77 C-14 -70 -15 -58 -14.5 -44 C-14 -30 -13.5 -14 -13 0 L-12.5 14 L-7 14.6 C-8.5 -10 -9 -40 -6.5 -79 Z" fill="#0f1629" opacity="0.35" />
              <path d="M-9 -78.5 C-6 -83 0 -83.6 3.2 -81.2 L2.2 -77.2 C-1 -79.2 -5 -79 -9 -75.8Z" fill="#141c33" />
              <path d="M-2.2 -82.2 C0 -83.2 2.6 -82.6 3.6 -81.1 L2.9 -79.6 C1 -80.6 -0.6 -80.9 -2.1 -80.6Z" fill="#f6f4ef" />
              {/* shirt, collar, tie */}
              <polygon points="2.5,-80.5 10.2,-77.2 9.2,-69.5 6,-68.5" fill="#f6f4ef" />
              <path d="M2.5 -80.5 L6.4 -74.5 L10.2 -77.2" stroke="#d9d5cb" strokeWidth="0.8" fill="none" />
              <polygon points="7.2,-75.8 10,-75 9.6,-72.8 7.7,-73" fill="#b8963f" />
              <polygon points="7.7,-73 9.7,-72.9 10.6,-58.5 9.1,-55.6 7.4,-58.2" fill="url(#bm-tie)" />
              {/* lapel and details */}
              <path d="M4.6 -79.6 L3.8 -70.5 L7.6 -65 L6.4 -50.5 L9.6 -47.5 L11.4 -60 L10.6 -73.5 Z" fill="#141c33" opacity="0.45" />
              <path d="M4.6 -79.6 L3.8 -70.5 L7.6 -65 L6.4 -50.5 L9.6 -47.5" stroke="#0d1426" strokeWidth="1.1" fill="none" strokeLinejoin="round" />
              <path d="M-4 -56.5 L4.5 -57.2" stroke="#0d1426" strokeWidth="1" />
              <polygon points="-1,-57 3,-57.3 1.4,-60.2" fill="#f6f4ef" />
              <circle cx="11.6" cy="-37" r="1.1" fill="#5d6884" />
              <circle cx="12" cy="-27.5" r="1.1" fill="#5d6884" />
              <path d="M-3 -10.5 L9.5 -11" stroke="#0d1426" strokeWidth="1.1" />
              <g className="bm-head">
                <path d="M-5 -11 L3.6 -7.6 L3.4 1 L-3.6 1 Z" fill="#c48a64" />
                <path d="M-5 -11 L-1 -9.6 L-1.4 1 L-3.6 1 Z" fill="#a9724f" opacity="0.5" />
                <path d="M-6 -10 C-11 -15 -12 -24 -9 -30 C-5 -37 6 -38 11 -33 C13.5 -30.5 14.5 -27 14.5 -24.5 L14 -22.5 C16 -21 18.5 -19 19 -17.6 C19.2 -16.6 17.5 -16.1 15.6 -16.1 C15.9 -15 16.2 -14.1 15.9 -13.5 L15.2 -12.4 C15.9 -11.9 16 -11 15.4 -10.2 C15.4 -8.6 15 -7.2 13.6 -6.4 C11 -5 7 -5.6 3.5 -7.2 C1 -8.2 -3 -8.6 -6 -10 Z" fill="url(#bm-skin)" />
                <path d="M3.5 -7.2 C7 -5.6 11 -5 13.6 -6.4" stroke="#b97f5c" strokeWidth="0.8" fill="none" opacity="0.7" />
                <ellipse cx="9.4" cy="-14.2" rx="2.8" ry="1.8" fill="#e99a86" opacity="0.28" />
                <path d="M7.8 -21.6 Q9.8 -23 11.8 -21.8 Q9.8 -20.6 7.8 -21.6Z" fill="#fbfaf7" />
                <circle cx="10.5" cy="-21.75" r="0.95" fill="#2b1d14" />
                <path d="M7.6 -21.9 Q9.8 -23.4 12 -22" stroke="#2b1d14" strokeWidth="0.8" fill="none" strokeLinecap="round" />
                <path d="M7 -24.7 Q10 -26.3 13.2 -25.1" stroke="#1a1411" strokeWidth="1.3" fill="none" strokeLinecap="round" />
                <path d="M16.4 -16.3 Q17.2 -16.9 17.9 -16.6" stroke="#b97f5c" strokeWidth="0.7" fill="none" />
                <path d="M14.2 -11.6 Q15.2 -11 15.6 -11.8" stroke="#c07a68" strokeWidth="0.8" fill="none" strokeLinecap="round" />
                <path d="M14 -22.5 C15.6 -20.8 17.6 -19.2 18.2 -17.9" stroke="#d29672" strokeWidth="0.7" fill="none" opacity="0.6" />
                <path d="M13.2 -12.7 Q14.5 -11.9 15.6 -12.9" stroke="#9a5444" strokeWidth="0.95" fill="none" strokeLinecap="round" />
                <path d="M14.5 -28.5 C15.5 -34 11 -40.8 3 -41 C-5 -41.2 -12 -36.5 -13.2 -28.5 C-13.8 -22 -11.8 -16 -7.6 -12 L-5.4 -13.4 C-5 -16.2 -4 -18.6 -2.6 -20.7 C-1 -22.7 1.5 -23.1 3.2 -22.5 L3.6 -17.6 L5 -17.9 L5.4 -24.3 C7 -27.6 10 -29.7 14.5 -28.5Z" fill="#1a1411" />
                <path d="M-10.5 -31 C-6 -38 4 -40 11.5 -35.5" stroke="#3b2e25" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.85" />
                <path d="M-12 -25 C-11 -31 -6 -35.5 0 -36.6" stroke="#2e231c" strokeWidth="0.8" fill="none" strokeLinecap="round" />
                <path d="M-11 -19 C-11.5 -24 -9.5 -28 -6 -30.5" stroke="#2e231c" strokeWidth="0.8" fill="none" strokeLinecap="round" />
                <path d="M-1.5 -39.6 C2.5 -37.2 6.5 -35.6 11 -34.4" stroke="#0e0a08" strokeWidth="0.9" fill="none" strokeLinecap="round" />
                <path d="M1 -40.2 C5.5 -40.4 10 -38.6 12.6 -35.6" stroke="#5a483b" strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.7" />
                <path d="M-1 -21 C2 -22.5 4 -20 3.2 -17.5 C2.6 -15.4 1 -14.2 -0.5 -14.6 C-1.8 -16 -2 -19.5 -1 -21Z" fill="#d79c76" />
                <path d="M0.4 -19.6 C1.8 -19.6 2.2 -17.8 1.2 -16.6" stroke="#b97f5c" strokeWidth="0.8" fill="none" />
              </g>
            </g>

            <path className="bm-armNear" fill="url(#bm-suit)" />
            <path className="bm-cuffNear" fill="#e9e6dd" />
            <ellipse className="bm-handNear" rx="5" ry="3.9" fill="#e6b08a" />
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
