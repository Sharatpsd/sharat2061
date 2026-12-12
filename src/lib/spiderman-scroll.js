/*
 * SpiderManScrollAnimation
 * Reusable, framework-free component.
 *
 *  AT THE TOP : hangs upside down from a web fixed to the top-right of the viewport (swings gently).
 *  SCROLLING  : he does NOT just slide. He shoots a web from his hand to the opposite wall, swings across and
 *               hangs from it; as you keep scrolling down he leaps wall-to-wall (left <-> right), a bit lower each
 *               time. Scroll back to the top and he leaps back to the ceiling web.
 *  CLICK      : sm.bind(el, opts) -> web to that element, swing over, flip upright and stand on it, run your action,
 *               then swing back. opts.carry + opts.exit:'left' -> picks up a paper and swings off to the left
 *               (opts.onExit runs there, e.g. start the download), then returns.
 *
 *   const sm = new SpiderManScrollAnimation({ src: 'assets/spiderman.png' }).mount();
 *   sm.show();   sm.bind(button, { onArrive(){...}, late(){...} });   sm.destroy();
 *
 * Only transform/opacity are animated. One requestAnimationFrame loop; scroll is read inside it (no scroll listener).
 */
(function (global) {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // sticky web splat left where a strand hits a surface
  const SPLAT = '<g class="sm-splat"><g class="sm-splat-in"><circle r="3.4"/>' +
    '<path d="M0 0L17 -5M0 0L13 12M0 0L-3 17M0 0L-15 10M0 0L-17 -6M0 0L-4 -16M0 0L10 -14"/>' +
    '<path d="M9 -3Q10 5 5 9Q-1 10 -7 7Q-10 0 -8 -5Q-2 -10 4 -8Z"/>' +
    '<path d="M14 -4Q15 8 8 14Q-2 17 -11 11Q-16 2 -13 -7Q-5 -15 7 -13Z" opacity=".6"/></g></g>';

  class SpiderManScrollAnimation {
    constructor(opts = {}) {
      this.o = Object.assign({
        src: 'assets/spiderman.png',
        aspect: 1865 / 1200,          // image height / width
        attachX: 0.54,                // where the web meets the image (0..1 of width)
        hand: { x: 0.66, y: 0.92 },   // web-shooting hand (fractions of image width / height)
        zIndex: 40,                   // below nav (50) and loader (100)
        sizes: { desktop: 100, tablet: 80, mobile: 56 },
        pad:   { desktop: 36,  tablet: 16,  mobile: 4 },
        minTop: 30,                   // shortest ceiling web (px)
        bottomGap: 36,                // keep the figure this far above the viewport bottom
        wallLean: 0.6,                // radians he leans away from the wall he hangs from
        hopEvery: 55,                 // how far (px) he must be "behind" the scroll before he leaps to the other wall
        startHidden: true
      }, opts);
      this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.s = { L: 0, vL: 0, th: 0, w: 0, prevY: 0, vel: 0, dir: 1, moving: false, last: 0 };
      this.cur = { px: 0, py: 0, deg: 0 };
      this.busy = false; this.carry = false; this.w2 = null; this._binds = [];
      this.flightE = 0; this.hand = { x: 0, y: 0 };
      this.mode = 'ceiling'; this.side = 0; this.nextSide = -1; this.th0 = 0;
      this.anchor = { x: 0, y: 0 }; this.hopping = false; this._hopP = null; this.lastHop = 0;
      this._raf = 0; this._loaded = false; this._shown = !this.o.startHidden;
    }

    mount() {
      if (this.root) return this;
      this._injectStyle();
      const root = this.root = document.createElement('div');
      root.className = 'sm-root';
      root.setAttribute('aria-hidden', 'true');
      root.innerHTML =
        '<svg class="sm-web"><line class="sm-ceil" x1="0" y1="0" x2="0" y2="0"></line>' +
        '<path class="sm-glow" d=""></path><path class="sm-shot" d=""></path>' + SPLAT + '</svg>' +
        '<div class="sm-paper"></div>' +
        '<div class="sm-fig"><img alt="" decoding="async" draggable="false"></div>';
      this.line = root.querySelector('.sm-ceil');
      this.shot = root.querySelector('.sm-shot');
      this.glow = root.querySelector('.sm-glow');
      this.splat = root.querySelector('.sm-splat');
      this.splatIn = root.querySelector('.sm-splat-in');
      this.paper = root.querySelector('.sm-paper');
      this.fig = root.querySelector('.sm-fig');
      const img = root.querySelector('img');
      img.onload = () => { this._loaded = true; this._reveal(); };
      img.src = this.o.src;
      document.body.appendChild(root);

      this._onResize = () => { this._measure(); if (this.reduced) this._renderStatic(); };
      this._onVis = () => { document.hidden ? this._stop() : this._start(); };
      addEventListener('resize', this._onResize);
      document.addEventListener('visibilitychange', this._onVis);

      this._measure();
      this.s.prevY = scrollY;
      this.s.L = this._target();
      if (this.reduced) this._renderStatic(); else this._start();
      return this;
    }

    show() { this._shown = true; this._reveal(); }
    _reveal() { if (this._loaded && this._shown && this.root) this.root.classList.add('on'); }

    destroy() {
      this._stop();
      removeEventListener('resize', this._onResize);
      document.removeEventListener('visibilitychange', this._onVis);
      this._binds.forEach(([el, fn]) => el.removeEventListener('click', fn));
      this._binds = [];
      if (this.root) this.root.remove();
      this.root = null;
    }

    /* ---------- click interaction ---------- */
    bind(el, o = {}) {
      const fn = async (e) => {
        e.preventDefault();
        if (this.busy) return;
        const act = o.onExit || o.onArrive;
        if (this.reduced || !this.root || !this._inView(el)) { act && act(); o.late && o.late(); return; }
        if (this.hopping) { await this._hopP; if (this.busy) return; }   // let a wall leap finish first
        this._run(el, o);
      };
      el.addEventListener('click', fn);
      this._binds.push([el, fn]);
      return this;
    }

    _inView(el) {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    }

    async _run(el, o) {
      this.busy = true;
      this.root.classList.add('sm-free');                       // hide his rope, physics paused
      const r = el.getBoundingClientRect();
      // web sticks on the element's top edge (left third); he lands toward its right end, leaning away from the text
      const stick = { x: r.left + r.width * 0.3, y: r.top - 3 };
      const tgt = { x: r.left + r.width * 0.72, y: r.top + 2 };
      this._unsplat(); await this._shoot(stick);
      await this._fly(tgt, 430, 80, 188);                       // swing over, flip upright and land
      this._unshoot();
      el.classList.add('sm-pressed'); setTimeout(() => el.classList.remove('sm-pressed'), 260);
      await sleep(o.hold == null ? 240 : o.hold);

      if (o.carry) {                                            // pick up the paper
        this.carry = true; this.paper.classList.add('on');
        this._place(this.cur.px, this.cur.py, this.cur.deg, 0, 0);
        await sleep(180);
      }
      if (o.exit === 'left') {                                  // take it and swing off to the left
        // one quick swing up-and-left on a web stuck to the left edge; body stays fully inside the screen until he exits
        const hi = { x: Math.max(80, tgt.x - 280), y: Math.max(this.H + 24, tgt.y - 200) };
        const out = { x: -this.W - 120, y: Math.max(this.H + 24, tgt.y - 120) };
        this._unsplat(); await this._shoot({ x: 8, y: Math.max(40, hi.y - this.H) });
        await this._fly(hi, 290, 30, 180);
        await this._fly(out, 250, 10, 180);
        this._unshoot();
        this.carry = false; this.paper.classList.remove('on');
        if (o.onExit) await o.onExit();
        await sleep(300);
      } else if (o.onArrive) {
        await o.onArrive();
      }
      await this._home();
      this.busy = false;
      if (o.late) o.late();
    }

    // back to wherever he lives now (ceiling web, or the wall he last hung from)
    async _home() {
      const s = this.s;
      this.carry = false; this.paper.classList.remove('on');
      const spec = this._homeSpec();
      this._unsplat(); await this._shoot(spec.A);
      const land = await this._swing(spec.A, spec.R1, spec.th0, 420);
      this._unshoot();
      this._restSplat();
      this.root.classList.remove('sm-free');
      s.L = spec.R1; s.vL = land.vL; s.th = spec.th0; s.w = land.w; s.prevY = scrollY; s.vel = 0; s.moving = false; s.last = 0;
    }

    _homeSpec() {
      if (this.mode === 'wall') return { A: this.anchor, R1: this.Lw, th0: this.th0 };
      return { A: { x: this.ax, y: 0 }, R1: Math.max(this._target(), 24), th0: 0 };
    }
    _restSplat() {                                              // wall web stays stuck on the wall; the ceiling one fades
      if (this.mode === 'wall') this._splat(this.anchor); else setTimeout(() => this._unsplat(), 450);
    }

    /* ---------- wall-to-wall leaping while scrolling ---------- */
    _wallY() {
      const p = clamp(scrollY / this.docRange, 0, 1);
      return this.ayMin + p * (this.ayMax - this.ayMin);
    }

    _hop(toMode, side) {
      if (this.hopping || this.busy) return this._hopP;
      this.hopping = true;
      this._hopP = (async () => {
        const wall = toMode === 'wall';
        const A = wall ? { x: side < 0 ? 4 : this.vw - 4, y: this._wallY() } : { x: this.ax, y: 0 };
        const R1 = wall ? this.Lw : Math.max(this._target(), 24);
        const th0 = wall ? (side < 0 ? 1 : -1) * this.o.wallLean : 0;
        this.root.classList.add('sm-free');                      // he lets go of the old web...
        this._unsplat(); await this._shoot(A);                   // ...and shoots a new one from his hand
        const land = await this._swing(A, R1, th0, 380);         // swing across to the other side
        this._unshoot();
        const s = this.s;
        this.anchor = A; this.mode = toMode; this.side = wall ? side : 0; this.th0 = th0;
        if (wall) this.nextSide = -side;
        s.L = R1; s.vL = land.vL; s.th = th0; s.w = land.w; s.prevY = scrollY; s.vel = 0; s.moving = false; s.last = 0;
        this._restSplat();
        this.root.classList.remove('sm-free');
        this.lastHop = performance.now();
        this.hopping = false;
      })();
      return this._hopP;
    }

    /* ---------- web / swing primitives ---------- */
    // Reels him in along the web stuck at A: radius shrinks fast, angle swings to th0, body follows the rope.
    // Resolves with landing momentum so the live pendulum keeps swinging, then settles.
    _swing(A, R1, th0, dur) {
      return new Promise((res) => {
        const S = this.cur, g0 = S.deg;
        const R0 = Math.max(Math.hypot(S.px - A.x, S.py - A.y), R1 + 1);
        const phi0 = clamp(Math.atan2(S.px - A.x, S.py - A.y), -1.5, 1.5);
        const dphi = th0 - phi0, dir = dphi >= 0 ? 1 : -1, t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
        const small = this.bp === 'mobile';
        const f = (now) => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          const er = 1 - Math.pow(1 - e, 3);                       // rope is reeled in fast
          const r = R0 + (R1 - R0) * er, phi = phi0 + dphi * e;
          const k = clamp(t / 0.55, 0, 1), kk = k * k * (3 - 2 * k);   // flip from upright to hanging along the rope
          const bump = Math.sin(Math.PI * t) * dir;
          this.flightE = e;
          this._place(A.x + r * Math.sin(phi), A.y + r * Math.cos(phi),
            g0 + (-phi * 180 / Math.PI - g0) * kk, small ? 0 : 9 * bump, small ? 0 : 4 * bump);
          if (t < 1) requestAnimationFrame(f);
          else res({ w: dir * clamp(Math.abs(dphi) * 0.8, 0.3, 1.0), vL: 120 });
        };
        requestAnimationFrame(f);
      });
    }

    // the strand leaves the HAND, flies to the target, and leaves a sticky splat where it lands
    async _shoot(pt) {
      this.w2 = { x: pt.x, y: pt.y, p: 0 }; this.flightE = 0; this.shot.style.opacity = 1; this.glow.style.opacity = 1;
      const t0 = performance.now(), dur = 100;
      await new Promise((res) => {
        const f = (now) => {
          const t = Math.min(1, (now - t0) / dur);
          this.w2.p = t * (2 - t);
          this._place(this.cur.px, this.cur.py, this.cur.deg, 0, 0);
          t < 1 ? requestAnimationFrame(f) : res();
        };
        requestAnimationFrame(f);
      });
      this._splat(pt);
    }
    _unshoot() { this.w2 = null; this.shot.style.opacity = 0; this.glow.style.opacity = 0; }
    _splat(pt) {
      this.splat.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
      this.splatIn.classList.add('on');
    }
    _unsplat() { this.splatIn.classList.remove('on'); }
    _drawShot() {                                              // slack strand sags, goes taut while he swings
      const w = this.w2, h = this.hand;
      const tx = h.x + (w.x - h.x) * w.p, ty = h.y + (w.y - h.y) * w.p;
      const len = Math.hypot(tx - h.x, ty - h.y), slack = 1 - this.flightE;
      const sag = len * 0.08 * slack + Math.sin(performance.now() * 0.012) * 1.8 * slack;
      const dd = 'M' + h.x.toFixed(1) + ' ' + h.y.toFixed(1) + ' Q' +
        ((h.x + tx) / 2).toFixed(1) + ' ' + ((h.y + ty) / 2 + sag).toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1);
      this.shot.setAttribute('d', dd); this.glow.setAttribute('d', dd);
    }

    _fly(to, dur, arc, angTo) {
      return new Promise((res) => {
        const a = this.cur, x0 = a.px, y0 = a.py, g0 = a.deg, t0 = performance.now();
        const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        const f = (now) => {
          const t = Math.min(1, (now - t0) / dur), e = ease(t);
          const k = clamp((t - 0.25) / 0.6, 0, 1), kk = k * k * (3 - 2 * k);     // flip happens mid-flight
          this.flightE = e;
          this._place(x0 + (to.x - x0) * e, y0 + (to.y - y0) * e - Math.sin(Math.PI * e) * arc, g0 + (angTo - g0) * kk, 0, 0);
          t < 1 ? requestAnimationFrame(f) : res();
        };
        requestAnimationFrame(f);
      });
    }

    /* ---------- layout / rendering ---------- */
    _injectStyle() {
      if (document.getElementById('sm-style')) return;
      const st = document.createElement('style');
      st.id = 'sm-style';
      st.textContent =
        '.sm-root{position:fixed;inset:0;pointer-events:none;z-index:' + this.o.zIndex + ';opacity:0;transition:opacity .8s ease}' +
        '.sm-root.on{opacity:1}' +
        '.sm-web{position:absolute;inset:0;width:100%;height:100%;overflow:visible}' +
        '.sm-web line{stroke:#e8e8e8;stroke-width:1.6;stroke-linecap:round}' +
        '.sm-ceil{transition:opacity .15s}.sm-free .sm-ceil{opacity:0}' +
        '.sm-shot{opacity:0;fill:none;stroke:#f2f2f2;stroke-width:1.5;stroke-linecap:round}' +
        '.sm-glow{opacity:0;fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-opacity:.14}' +
        '.sm-splat-in{opacity:0;transform:scale(.3);transition:transform .2s cubic-bezier(.2,1.7,.4,1),opacity .2s}' +
        '.sm-splat-in.on{opacity:.95;transform:scale(1)}' +
        '.sm-splat circle{fill:#f4f4f4}.sm-splat path{fill:none;stroke:#f4f4f4;stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}' +
        '.sm-fig{position:absolute;left:0;top:0;will-change:transform;backface-visibility:hidden}' +
        '.sm-fig img{display:block;width:100%;height:auto;user-select:none;-webkit-user-drag:none;filter:drop-shadow(0 16px 14px rgba(0,0,0,.5))}' +
        '.sm-paper{position:absolute;left:0;top:0;opacity:0;transition:opacity .2s;border-radius:3px;background:#f4f1ea;' +
          'background-image:linear-gradient(#0a0a0c 2px,transparent 2px),linear-gradient(#0a0a0c 2px,transparent 2px),linear-gradient(#f0a87c 2px,transparent 2px);' +
          'background-size:70% 6px,86% 6px,40% 6px;background-position:15% 22%,7% 44%,15% 66%;background-repeat:no-repeat;' +
          'box-shadow:0 6px 10px rgba(0,0,0,.5);will-change:transform}' +
        '.sm-paper.on{opacity:1}' +
        '.sm-pressed{transform:scale(.94)!important;background:#f0a87c33!important;border-color:var(--acc,#f0a87c)!important}';
      document.head.appendChild(st);
    }

    _measure() {
      const vw = document.documentElement.clientWidth || innerWidth, vh = innerHeight, o = this.o;   // clientWidth: excludes the scrollbar
      this.vw = vw; this.vh = vh;
      this.bp = vw <= 640 ? 'mobile' : vw <= 1024 ? 'tablet' : 'desktop';
      this.W = o.sizes[this.bp];
      this.H = this.W * o.aspect;
      this.ax = vw - o.pad[this.bp] - this.W * (1 - o.attachX);   // ceiling web x: figure sits on the right edge
      this.minL = o.minTop;
      this.maxL = Math.max(this.minL, vh - this.H - o.bottomGap);
      this.Lw = clamp(this.W, 60, 150);                           // rope length when hanging from a wall
      this.ayMin = 24; this.ayMax = Math.max(this.ayMin, vh - this.H - this.Lw - 30);
      this.anchor = this.mode === 'wall' ? { x: this.side < 0 ? 4 : vw - 4, y: this.anchor.y } : { x: this.ax, y: 0 };
      this.fig.style.width = this.W + 'px';
      this.fig.style.transformOrigin = (o.attachX * 100) + '% 0';
      const pw = Math.round(this.W * 0.2);
      this.paper.style.width = pw + 'px'; this.paper.style.height = Math.round(pw * 1.3) + 'px';
      this.docRange = Math.max(1, document.documentElement.scrollHeight - vh);
    }

    _target() {
      const p = clamp(scrollY / this.docRange, 0, 1);
      return this.minL + p * (this.maxL - this.minL);
    }

    // px,py = the point where the rope meets him (feet). deg 0 = hanging, 180 = standing upright.
    _place(px, py, deg, yaw, skew) {
      this.cur = { px, py, deg };
      this.fig.style.transform =
        'translate3d(' + (px - this.W * this.o.attachX).toFixed(2) + 'px,' + py.toFixed(2) + 'px,0) rotate(' + deg.toFixed(3) + 'deg)' +
        (yaw || skew ? ' perspective(900px) rotateY(' + yaw.toFixed(2) + 'deg) skewX(' + skew.toFixed(2) + 'deg)' : '');
      const rad = deg * Math.PI / 180, c = Math.cos(rad), sn = Math.sin(rad);
      const vx = (this.o.hand.x - this.o.attachX) * this.W, vy = this.o.hand.y * this.H;
      this.hand = { x: px + vx * c - vy * sn, y: py + vx * sn + vy * c };   // web-shooting hand follows the body
      if (this.w2) this._drawShot();
      if (this.carry) {
        this.paper.style.transform = 'translate3d(' + (px - this.W * 0.42 - this.W * 0.1).toFixed(1) + 'px,' +
          (py - this.H * 0.55).toFixed(1) + 'px,0) rotate(-12deg)';
      }
    }

    _apply(L, th, yaw, skew) {
      const A = this.anchor, Lc = Math.max(L, 24);
      const px = A.x + Lc * Math.sin(th), py = A.y + Lc * Math.cos(th);
      this._place(px, py, -th * 180 / Math.PI, yaw, skew);        // body continues the line of the rope
      this.line.setAttribute('x1', A.x); this.line.setAttribute('y1', A.y);
      this.line.setAttribute('x2', px.toFixed(2)); this.line.setAttribute('y2', py.toFixed(2));
    }

    _renderStatic() { this.anchor = { x: this.ax, y: 0 }; this._apply(Math.min(this.maxL, 110), 0, 0, 0); }   // reduced-motion fallback

    _start() { if (!this._raf && !this.reduced) { this.s.last = 0; this._raf = requestAnimationFrame(this._tick); } }
    _stop() { cancelAnimationFrame(this._raf); this._raf = 0; }

    _tick = (t) => {
      this._raf = requestAnimationFrame(this._tick);
      if (this.busy || this.hopping) return;                   // a scripted flight owns the figure
      const s = this.s;
      let dt = (t - s.last) / 1000;
      if (!s.last || dt > 0.1) dt = 0.016;
      s.last = t; dt = Math.min(dt, 0.034);

      this.docRange = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const sy = scrollY, v = (sy - s.prevY) / dt;
      s.prevY = sy;
      s.vel += (v - s.vel) * Math.min(1, dt * 10);            // smoothed scroll velocity (px/s)

      // ---- scrolling makes him leap: ceiling -> wall, wall -> other wall, wall -> back to the ceiling ----
      if (performance.now() - this.lastHop > 140) {
        if (this.mode === 'ceiling' && sy > 100) { this._hop('wall', this.nextSide); return; }
        if (this.mode === 'wall') {
          if (sy < 40) { this._hop('ceiling'); return; }
          const pr = sy / this.docRange;                          // only two leaps: left wall (first half) -> right wall (second half)
          if (this.side < 0 && pr > 0.55) { this._hop('wall', 1); return; }
          if (this.side > 0 && pr < 0.45) { this._hop('wall', -1); return; }
        }
      }

      const moving = Math.abs(s.vel) > 60;
      if (moving && !s.moving) { s.dir *= -1; s.w += s.dir * clamp(Math.abs(s.vel) / 1800, 0.1, 0.4); }   // small kick when scrolling starts
      if (!moving && s.moving) s.w -= s.dir * 0.15;                                                       // and a rebound when it stops
      s.moving = moving;

      if (this.mode === 'ceiling') {
        // vertical follow: under-damped spring => natural bounce, smooth, no jumps
        const tgt = this._target();
        s.vL += (-70 * (s.L - tgt) - 10 * s.vL) * dt;
        s.L = clamp(s.L + s.vL * dt, this.minL - 10, this.maxL + 14);
      } else {                                                    // on a wall: the web point slides down the wall with the scroll
        s.L = this.Lw; s.vL = 0;
        const ty = this._wallY(); this.anchor.y += (ty - this.anchor.y) * Math.min(1, dt * 5);
        this._splat(this.anchor);
      }

      // swing: damped pendulum around its rest angle (0 under the ceiling web, leaning off the wall otherwise)
      const Lc = Math.max(s.L, 60), k = 4000 / (Lc + 200), th0 = this.th0;
      const push = this.mode === 'ceiling' ? s.vel * 0.0011 * s.dir : 0;
      s.w += (-k * (s.th - th0) - 1.1 * s.w + push) * dt;
      s.th = clamp(s.th + s.w * dt, th0 - 0.42, th0 + 0.42);

      const idle = 0.025 * Math.sin(t * 0.0012) + 0.012 * Math.sin(t * 0.0031 + 1.3);   // always-alive gentle sway
      const small = this.bp === 'mobile';
      const yaw = small ? 0 : clamp(s.w * 5, -9, 9) + 2.2 * Math.sin(t * 0.0008 + 0.7);  // body turning
      const skew = small ? 0 : clamp(s.w * 1.4, -3, 3);                                   // limbs lag behind the swing
      this._apply(s.L, s.th + idle, yaw, skew);
    };
  }

  global.SpiderManScrollAnimation = SpiderManScrollAnimation;
})(window);
