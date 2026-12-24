import { useEffect, useRef } from "react";
import { journey } from "@/data/content";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/motion";

// ---- staircase geometry (SVG units) ----------------------------------------
const W = 960;
const FLOOR = 560;
const RISE = 18;
const TREAD = 28;
const LAND = 96; // landing for each role
const X0 = 110; // first riser
const NEXT = 4; // "what's next" steps after the current role
// ---- body ---------------------------------------------------------------------
const THIGH = 52;
const SHIN = 52;
const HIPH = 97; // hip height above the planted feet
const SH = 66; // hip -> shoulder
const T = 0.44; // seconds per footstep
const INK = "#10131f";

const ROLES = [
  { role: "Backend Developer", sub: "Python, Django" },
  { role: "Full Stack Developer", sub: "Django + React" },
  { role: "ERP Developer", sub: "Odoo" },
  { role: "Junior Software Engineer", sub: "ERP, whole company" },
];

const CLOUDS = [
  { x: 90, y: 70, s: 1 },
  { x: 380, y: 40, s: 0.8 },
  { x: 640, y: 110, s: 1.15 },
  { x: 250, y: 190, s: 0.7 },
  { x: 820, y: 30, s: 0.75 },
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
      if (j < 3) {
        holds.push({ x: x + 3, y });
        x += TREAD;
      } else {
        landings.push({ x0: x, x1: x + LAND, y });
        for (let fx = x + 3; fx <= x + LAND - 30; fx += 36) holds.push({ x: fx, y });
        x += LAND;
      }
      outline.push({ x, y });
    }
  }
  outline.push({ x, y: FLOOR });
  // the road ahead: an endless lighter staircase. Once he is on it, it flows down like an
  // escalator while he keeps climbing in place, so he never "arrives" and never leaves the frame.
  const gx = x;
  const gy = y;
  const ahead: P[] = [{ x: gx - 2 * TREAD, y: FLOOR + 60 }];
  for (let j = -2; j < 8; j++) {
    const xj = gx + j * TREAD;
    ahead.push({ x: xj, y: gy - j * RISE }, { x: xj, y: gy - (j + 1) * RISE }, { x: xj + TREAD, y: gy - (j + 1) * RISE });
  }
  ahead.push({ x: gx + 8 * TREAD, y: FLOOR + 60 });
  const treadmillFrom = holds.length + NEXT - 3; // hold index where the world starts to flow
  for (let j = 0; j < 400; j++) holds.push({ x: gx + j * TREAD + 3, y: gy - (j + 1) * RISE });
  const nextLabel = { x: gx - 24, y: gy - 96 };
  return { outline, ahead, aheadX: gx, risers, landings, holds, nextLabel, treadmillFrom };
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

/** Arm from shoulder by angles (0 = hanging down, 90 = straight forward). */
function arm(sh: P, a1: number, a2: number) {
  const el = { x: sh.x + Math.sin(rad(a1)) * 34, y: sh.y + Math.cos(rad(a1)) * 34 };
  const hd = { x: el.x + Math.sin(rad(a1 + a2)) * 31, y: el.y + Math.cos(rad(a1 + a2)) * 31 };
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

const FLOW_T = (SCENE.treadmillFrom - 1) * T; // time he reaches the flowing steps

/**
 * Career journey: a young professional with a laptop climbs the staircase, one landing per role,
 * walks past the current (golden) one and keeps going up the steps ahead: the journey continues.
 * Procedural gait on real steps (constant rhythm, IK legs), so the motion is smooth at any size.
 */
export function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const replay = useRef<() => void>(() => {});

  useEffect(() => {
    const el = root.current!;
    const q = <E extends Element>(s: string) => el.querySelector<E>(s)!;
    const flow = q<SVGPolygonElement>(".bm-ahead");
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
    const torso = q<SVGGElement>(".bm-torso");
    const head = q<SVGGElement>(".bm-head");
    const laptop = q<SVGGElement>(".bm-laptop");
    const shadow = q<SVGEllipseElement>(".bm-shadow");
    const labels = Array.from(el.querySelectorAll<SVGGElement>(".bm-label"));
    const lit = labels.map(() => false);

    const hand = (h: SVGEllipseElement, cuff: SVGPathElement, e: P, hd: P, ang: number) => {
      const d = { x: Math.sin(rad(ang)), y: Math.cos(rad(ang)) };
      const c = { x: e.x + (hd.x - e.x) * 0.86, y: e.y + (hd.y - e.y) * 0.86 };
      cuff.setAttribute("d", limb([c, hd], [8.2, 7.8]));
      h.setAttribute("transform", `translate(${f1(hd.x + d.x * 3.2)} ${f1(hd.y + d.y * 3.2)}) rotate(${f1(90 - ang)})`);
    };

    let start = 0;
    let playing = false;
    let lean = 3;
    let last = performance.now();

    const draw = (t: number, dt: number) => {
      const raw = gait(t);
      // after FLOW_T the steps flow toward him: shift him back by his own progress
      const prog = Math.max(0, (t - FLOW_T) / T);
      const ox = prog * TREAD;
      const oy = -prog * RISE;
      const sub = (p: P) => ({ x: p.x - ox, y: p.y - oy });
      const g = { ...raw, hip: sub(raw.hip), near: sub(raw.near), far: sub(raw.far) };
      const frac = prog % 1;
      flow.setAttribute("transform", `translate(${f1(-frac * TREAD)} ${f1(frac * RISE)})`);
      lean += ((g.climbing ? 8 : 3) - lean) * Math.min(1, dt * 5);
      const hip = g.hip;

      const leg = (path: SVGPathElement, shoe: SVGGElement, heel: P, rot: number, dx: number) => {
        const ankle = { x: heel.x + 4 * Math.cos(rad(rot)) + 7 * Math.sin(rad(rot)), y: heel.y - 7 * Math.cos(rad(rot)) + 4 * Math.sin(rad(rot)) };
        const hp = { x: hip.x + dx, y: hip.y };
        const { k, end } = knee(hp, ankle);
        path.setAttribute("d", limb([hp, k, end], [17, 12.5, 9.5]));
        shoe.setAttribute("transform", `translate(${f1(end.x - (ankle.x - heel.x))} ${f1(end.y - (ankle.y - heel.y))}) rotate(${f1(rot)})`);
      };
      leg(legFar, shoeFar, g.far, g.farRot, -2);
      leg(legNear, shoeNear, g.near, g.nearRot, 1);
      shadow.setAttribute("cx", f1(hip.x + 4));
      shadow.setAttribute("cy", f1(Math.max(g.near.y, g.far.y)));

      torso.setAttribute("transform", `translate(${f1(hip.x)} ${f1(hip.y)}) rotate(${f1(lean)})`);
      head.setAttribute("transform", `translate(3 -75) rotate(${f1(Math.sin(g.phase * 2) * 0.6)}) scale(1.16)`);

      // far arm swings opposite the near leg; near arm holds the laptop against the hip
      const sh = { x: hip.x + Math.sin(rad(lean)) * SH, y: hip.y - Math.cos(rad(lean)) * SH };
      const swingFar = 20 * Math.cos(g.phase);
      const farA2 = 26 + swingFar * 0.4;
      const far = arm({ x: sh.x - 2, y: sh.y }, swingFar, farA2);
      armFar.setAttribute("d", limb([{ x: sh.x - 2, y: sh.y }, far.el, far.hd], [12.5, 10.5, 8.2]));
      hand(handFar, cuffFar, far.el, far.hd, swingFar + farA2);
      const nearA1 = -8 - 3 * Math.cos(g.phase);
      const near = arm({ x: sh.x + 2, y: sh.y }, nearA1, 58);
      armNear.setAttribute("d", limb([{ x: sh.x + 2, y: sh.y }, near.el, near.hd], [13, 11, 8.6]));
      hand(handNear, cuffNear, near.el, near.hd, nearA1 + 58);
      laptop.setAttribute("transform", `translate(${f1(near.hd.x + 2)} ${f1(near.hd.y + 2)}) rotate(${f1(-10 + lean * 0.4)})`);

      SCENE.landings.forEach((L, i) => {
        const on = hip.x >= L.x0 + 8 && hip.y < L.y;
        if (on !== lit[i]) {
          lit[i] = on;
          labels[i].style.opacity = on ? "1" : "0.55";
        }
      });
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
    };

    if (prefersReducedMotion()) {
      // static: standing on the current (golden) landing
      const L = SCENE.landings[3];
      const idx = SCENE.holds.findIndex((h) => h.y === L.y && h.x > L.x0 + 30);
      draw(Math.max(0, idx - 1) * T, 1);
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
          viewBox={`0 -75 ${W} 675`}
          role="img"
          aria-label="Animated illustration: a young professional in a navy suit with a laptop climbs a staircase past four landings, Backend Developer, Full Stack Developer, ERP Developer and Junior Software Engineer (now), and keeps climbing the steps ahead."
        >
          <defs>
            <linearGradient id="bm-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#bfe1f5" />
              <stop offset="1" stopColor="#eaf5fb" />
            </linearGradient>
            <linearGradient id="bm-step" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1f6b5f" />
              <stop offset="1" stopColor="#134640" />
            </linearGradient>
            <linearGradient id="bm-gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f6d36b" />
              <stop offset="1" stopColor="#e0ad3a" />
            </linearGradient>
            <linearGradient id="bm-ahead" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#e4f2fa" stopOpacity="0" />
              <stop offset="1" stopColor="#e4f2fa" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="bm-suit" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#2a3557" />
              <stop offset="1" stopColor="#1b2440" />
            </linearGradient>
            <linearGradient id="bm-skin" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#f6d2b6" />
              <stop offset="1" stopColor="#e7b592" />
            </linearGradient>
            <linearGradient id="bm-tie" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3a6fcf" />
              <stop offset="1" stopColor="#24509e" />
            </linearGradient>
            <linearGradient id="bm-lap" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#dfe2e7" />
              <stop offset="1" stopColor="#a3a9b3" />
            </linearGradient>
          </defs>

          <rect x="0" y="-75" width={W} height="675" fill="url(#bm-sky)" />
          <g className="bm-clouds" fill="#ffffff">
            {CLOUDS.map((c, i) => (
              <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.s})`}>
                <g className="bm-cloud" style={{ animationDelay: `${-i * 7}s` }}>
                  <ellipse cx="0" cy="10" rx="46" ry="12" opacity="0.95" />
                  <ellipse cx="-14" cy="2" rx="18" ry="14" />
                  <ellipse cx="10" cy="-4" rx="22" ry="18" />
                  <ellipse cx="30" cy="5" rx="14" ry="10" />
                </g>
              </g>
            ))}
          </g>
          {/* plant, bottom left */}
          <g fill="#5fa69a" opacity="0.85">
            <path d="M14 560 C6 520 10 492 24 470 C26 500 24 530 20 560Z" />
            <path d="M22 560 C26 528 38 506 58 494 C50 520 40 542 30 560Z" />
            <path d="M8 560 C-6 536 -8 516 -2 500 C8 520 12 540 14 560Z" />
          </g>

          <clipPath id="bm-ahead-clip">
            <rect x={SCENE.aheadX} y="-75" width={W} height={FLOOR + 75} />
          </clipPath>
          <g clipPath="url(#bm-ahead-clip)">
            <polygon className="bm-ahead" points={SCENE.ahead.map((p) => `${p.x},${p.y}`).join(" ")} fill="#1f6b5f" fillOpacity="0.28" stroke="#1f6b5f" strokeOpacity="0.4" strokeDasharray="5 5" />
            <rect x={SCENE.aheadX + 40} y="-75" width={W - SCENE.aheadX} height={FLOOR + 75} fill="url(#bm-ahead)" />
          </g>
          <text x={SCENE.nextLabel.x} y={SCENE.nextLabel.y} textAnchor="end" className="cl-next">
            What&apos;s next →
          </text>

          <polygon points={SCENE.outline.map((p) => `${p.x},${p.y}`).join(" ")} fill="url(#bm-step)" />
          <rect x={L3.x0} y={L3.y} width={L3.x1 - L3.x0} height={FLOOR - L3.y} fill="url(#bm-gold)" />
          {SCENE.risers.map((r) => (
            <line key={`${r.x}-${r.y}`} x1={r.x} y1={r.y - RISE + 1} x2={r.x + 22} y2={r.y - RISE + 1} stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2" />
          ))}

          {SCENE.landings.map((L, i) => (
            <g key={ROLES[i].role} className="bm-label" style={{ opacity: 0.55 }} textAnchor="middle" fill={i === 3 ? "#1b1405" : "#ffffff"}>
              <text x={(L.x0 + L.x1) / 2} y={L.y + 22} className="cl-role">
                <tspan x={(L.x0 + L.x1) / 2}>{ROLES[i].role.split(" ").slice(0, -1).join(" ")}</tspan>
                <tspan x={(L.x0 + L.x1) / 2} dy="15">
                  {ROLES[i].role.split(" ").slice(-1)}
                </tspan>
              </text>
              <text x={(L.x0 + L.x1) / 2} y={L.y + 54} className="cl-sub">
                {ROLES[i].sub}
              </text>
              {i === 3 ? (
                <g>
                  <rect x={(L.x0 + L.x1) / 2 - 18} y={L.y + 64} width="36" height="15" rx="7.5" fill="#1b1405" />
                  <text x={(L.x0 + L.x1) / 2} y={L.y + 75} className="cl-now" fill="#f6d36b">
                    NOW
                  </text>
                </g>
              ) : null}
            </g>
          ))}

          <ellipse className="bm-shadow" rx="30" ry="4.2" fill="#0a100e" opacity="0.18" />
          <g className="bm-man">
            <path className="bm-armFar" fill="#151c33" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
            <path className="bm-cuffFar" fill="#dcdfe6" />
            <ellipse className="bm-handFar" rx="4.8" ry="3.7" fill="#e2ad89" stroke={INK} strokeWidth="0.8" />
            <path className="bm-legFar" fill="#151c33" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
            <g className="bm-shoeFar">
              <path d="M-4 0 L23 0 Q27 0 26 -3 Q23 -7.5 13 -8.5 L-2 -8.5 Q-5 -6 -4 0Z" fill="#0b0c10" stroke={INK} strokeWidth="0.8" />
            </g>
            <path className="bm-legNear" fill="url(#bm-suit)" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
            <g className="bm-shoeNear">
              <path d="M-4 0 L23 0 Q27 0 26 -3 Q23 -7.5 13 -8.5 L-2 -8.5 Q-5 -6 -4 0Z" fill="#0d0e12" stroke={INK} strokeWidth="0.8" />
              <path d="M6 -7.4 Q14 -8 21 -4.5" stroke="#4a4e58" strokeWidth="1" fill="none" />
            </g>

            <g className="bm-torso">
              {/* jacket */}
              <path d="M-12 -72 C-14 -64 -15 -54 -14.5 -42 C-14 -28 -13.5 -14 -13 0 L-12.5 13 C-4 14.5 5 14.5 14 12.5 L14.5 0 C15 -12 15.5 -24 14.8 -34 C14.4 -44 15.5 -54 13.5 -63 C12.5 -69 9.5 -74 4 -75.5 C-2 -77 -8 -75.5 -12 -72Z" fill="url(#bm-suit)" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
              <path d="M-9 -73.5 C-6 -78 0 -78.6 3.2 -76.2 L2.2 -72.2 C-1 -74.2 -5 -74 -9 -70.8Z" fill="#141b31" />
              {/* open front: shirt, tie, belt */}
              <path d="M3 -75.5 L10.6 -72.3 C12.6 -60 13.8 -36 14.2 -8 L9 -8 C8.2 -30 7.2 -52 5.4 -66 Z" fill="#fbfbf9" stroke={INK} strokeWidth="0.8" strokeLinejoin="round" />
              <polygon points="7.6,-70.8 10.4,-70.2 10.1,-67.8 8,-68" fill="#2a58ad" stroke={INK} strokeWidth="0.5" />
              <path d="M8 -68 L10.1 -67.9 L12.6 -24 L11 -20.6 L9.6 -24 Z" fill="url(#bm-tie)" stroke={INK} strokeWidth="0.6" strokeLinejoin="round" />
              <rect x="8.4" y="-9.6" width="6.4" height="3.6" fill="#141414" />
              <rect x="11.2" y="-10" width="2.6" height="4.4" rx="0.6" fill="#c8ccd4" />
              <path d="M4.6 -75 L4 -66 L7.8 -60 L7 -46 L9.4 -40" stroke={INK} strokeWidth="1.1" fill="none" strokeLinejoin="round" />
              <path d="M-3 -10.5 L7.5 -11" stroke={INK} strokeWidth="1" />
              <g className="bm-head">
                <path d="M-5 -11 L3.6 -7.6 L3.4 1 L-3.6 1 Z" fill="#e2ad89" stroke={INK} strokeWidth="0.7" />
                <path d="M-6 -10 C-11 -15 -12 -24 -9 -30 C-5 -37 6 -38 11 -33 C13.5 -30.5 14.5 -27 14.5 -24.5 L14.2 -22.4 C15.6 -21 17.2 -19.4 17.6 -18 C17.6 -17.2 16.6 -16.8 15.4 -16.7 C15.6 -15.4 15.6 -14 15.3 -13 C15.6 -11 15.3 -8.6 13.6 -7 C11 -5.2 7 -5.6 3.5 -7.2 C1 -8.2 -3 -8.6 -6 -10 Z" fill="url(#bm-skin)" stroke={INK} strokeWidth="0.9" strokeLinejoin="round" />
                <ellipse cx="9.2" cy="-14.4" rx="2.6" ry="1.6" fill="#f2a493" opacity="0.35" />
                <path d="M7.6 -22.6 Q10 -25 12.4 -22.8 Q10.6 -19.4 8 -20.4 Z" fill="#ffffff" />
                <ellipse cx="10.4" cy="-21.9" rx="1.4" ry="1.9" fill="#1c1410" />
                <circle cx="10.9" cy="-22.6" r="0.5" fill="#ffffff" />
                <path d="M7.2 -22.9 Q10 -25.4 12.8 -22.8" stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                <path d="M7.2 -26.2 Q10.2 -27.8 13.4 -26.4" stroke="#15161d" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                <path d="M15.6 -16.8 Q16.6 -17.4 17.2 -17" stroke="#c98d6b" strokeWidth="0.7" fill="none" />
                <path d="M11.6 -11.8 Q13.8 -10 15.4 -12.2" stroke="#8e4a3c" strokeWidth="1" fill="none" strokeLinecap="round" />
                {/* hair: voluminous, swept up at the front, covers the back of the head */}
                <path d="M-7.6 -12 C-11.8 -16 -14 -22 -13.6 -28.5 C-13.4 -35 -8.5 -40.5 -1 -42.6 C5 -44.2 11.5 -43 15.5 -40 C18 -38.2 19.5 -36 19.6 -34 C17.8 -35.2 16.2 -35.4 15 -35 C16 -33.6 16.2 -32 15.6 -30.6 C14.4 -32 12.8 -32.6 11.2 -32.4 C11.4 -31 10.8 -29.6 9.6 -28.6 C8.4 -28.8 6.6 -27.2 5.4 -24.3 L5 -17.9 L3.6 -17.6 L3.2 -22.5 C1.5 -23.1 -1 -22.7 -2.6 -20.7 C-4 -18.6 -5 -16.2 -5.4 -13.4 Z" fill="#15161d" stroke="#0a0b10" strokeWidth="0.8" strokeLinejoin="round" />
                <path d="M-8 -36 C-2 -41 7 -41.8 14 -38.4" stroke="#3b4058" strokeWidth="1.2" fill="none" strokeLinecap="round" opacity="0.85" />
                <path d="M-11.4 -28 C-9.4 -33 -5 -36.6 1 -38.2" stroke="#2c3043" strokeWidth="1" fill="none" strokeLinecap="round" />
                <path d="M-11.6 -20 C-12 -24.5 -10.2 -28.4 -7 -31" stroke="#2c3043" strokeWidth="0.9" fill="none" strokeLinecap="round" />
                <path d="M-1 -21 C2 -22.5 4 -20 3.2 -17.5 C2.6 -15.4 1 -14.2 -0.5 -14.6 C-1.8 -16 -2 -19.5 -1 -21Z" fill="#e6ad8a" stroke={INK} strokeWidth="0.7" />
                <path d="M0.4 -19.6 C1.8 -19.6 2.2 -17.8 1.2 -16.6" stroke="#b97f5c" strokeWidth="0.7" fill="none" />
              </g>
            </g>

            <g className="bm-laptop">
              <rect x="-34" y="-25" width="37" height="26" rx="3.5" fill="url(#bm-lap)" stroke="#575d68" strokeWidth="1" />
              <path d="M-32 -2 H1" stroke="#8a909b" strokeWidth="1" />
              <circle cx="-15.5" cy="-13" r="2.6" fill="#c3c8d0" stroke="#8a909b" strokeWidth="0.6" />
            </g>
            <path className="bm-armNear" fill="url(#bm-suit)" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
            <path className="bm-cuffNear" fill="#f3f4f6" stroke={INK} strokeWidth="0.5" />
            <ellipse className="bm-handNear" rx="5" ry="3.9" fill="#ecb995" stroke={INK} strokeWidth="0.8" />
          </g>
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
