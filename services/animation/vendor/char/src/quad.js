// src/quad.js - CharQuad: a side-view four-legged rig with real gaits, for animal puppets (dog, cat, ...).
// An animal file calls CharQuad.make({ name, body, palette, head, marks, ... }) and registers the result in
// CharPuppets (see extras/puppets/dog.js and docs/ANIMALS.md). The result follows the puppet contract of
// extras/puppets/bird.js: states, pose(state, since, t, ctx) -> numbers, render(numbers) -> SVG.
//
// Rig (side view, facing +x, origin on the ground under the middle of the body, px, y down):
//   spine   hip joint H and shoulder joint S (free points) plus flex (arch); the trunk is drawn around them
//   neck    from the withers, angle relative to the spine; head angle is absolute (muzzle level = 0)
//   front   shoulder joint, upper arm, forearm, pastern + paw; the elbow bends backward
//   hind    hip joint, thigh, shin, hock/metatarsus + paw; the stifle bends forward
//   feet    each foot is a target [x, y, a]: paw point and the angle of the pastern or metatarsus
//           (degrees, 90 = straight up from the paw, 180 = lying flat behind it); legs are solved by IK
//   tail    five segments, angles relative to the one before (the first relative to the spine)
// Legs are [near front, far front, near hind, far hind]; far legs are drawn behind, one shade darker.
//
// Gaits: every travelling state runs the same footfall simulation from the start of the move chain, so the
// gait follows the real speed: walk (lateral four-beat), trot (diagonal pairs with a suspension), gallop
// (rotary, if body.gallop). Planted paws keep their world x until the leg's phase lifts them, so they never
// slide. The stage supplies ctx = { x, y, facing, path(t), moves, args, place(name) } (see src/stage.js).
(function (g) {
  'use strict';
  const D2R = Math.PI / 180, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const frac = x => x - Math.floor(x);
  const wrap = x => x - Math.round(x);
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const r1 = v => Math.round(v * 10) / 10;
  const bell = u => (u <= 0 || u >= 1) ? 0 : Math.sin(Math.PI * u);
  // a window that rises over [a, b] and falls over [c, d]
  const win = (x, a, b, c, d) => smooth((x - a) / (b - a)) * (1 - smooth((x - c) / (d - c)));

  // ---------- body from numbers ----------
  const BODY = { length: 112, chest: 46, leg: null, height: null, head: 40, neck: 40, tail: 58, ear: 'fold',
    tuck: 0.5, thick: 1, paw: 1, tailWidth: [0.3, 0.1], tailCarry: 15, neckAngle: 48, headAngle: -12,
    trotAt: 4.6, gallopAt: 11, gallop: false };
  function bodyOf(spec) {
    const b = Object.assign({}, BODY, spec.body || {});
    if (b.leg == null) b.leg = b.height != null ? b.height - b.chest : 64;
    b.height = b.leg + b.chest;
    const c = b.chest, L = b.leg;
    b.SJ = L + 0.45 * c; b.HJ = L + 0.5 * c;                         // shoulder and hip joint heights
    b.fl = [0.5 * c + 0.15 * L, 0.72 * L, 0.24 * L];                   // upper arm, forearm, pastern
    b.hl = [0.42 * c + 0.32 * L, 0.5 * L + 0.12 * c, 0.36 * L];        // thigh, shin, metatarsus
    b.neutral = [b.length / 2 + 0.06 * L, b.length / 2 - 0.02 * L, -b.length / 2 + 0.05 * L, -b.length / 2 + 0.13 * L];
    b.fk = Math.sqrt(64 / L);                                          // smaller animals step faster
    b.ramp = b.ramp || 0.5;                                            // s to speed up from a stand (and to slow down)
    b.total = b.height + 0.55 * b.neck + 0.5 * b.head;
    return b;
  }

  // ---------- gaits ----------
  // off: phase at which each leg [NF, FF, NH, FH] touches down (the near side is the animal's right).
  // walk LH LF RH RF at 0 .25 .5 .75; trot LH+RF, RH+LF; rotary gallop LH RH RF LF.
  const GAITS = {
    walk: { off: [0.75, 0.25, 0.5, 0], duty: 0.64, f: vr => 0.9 + 0.18 * vr, liftF: 0.2, liftH: 0.15, vault: 0.035, bounce: 0, flex: 0, head: 1, tail: 5 },
    trot: { off: [0, 0.5, 0.5, 0], duty: 0.4, f: vr => 1.5 + 0.11 * vr, liftF: 0.3, liftH: 0.22, vault: 0, bounce: 0.045, flex: 0.04, head: 0.45, tail: 8 },
    gallop: { off: [0.48, 0.6, 0.1, 0], duty: 0.27, f: vr => 2.3 + 0.025 * vr, liftF: 0.42, liftH: 0.32, vault: 0, bounce: 0.06, flex: 0.38, head: 0.8, tail: 14 },
  };
  const NUM = ['duty', 'liftF', 'liftH', 'vault', 'bounce', 'flex', 'head', 'tail'];
  function mixG(a, b, w, vr) {
    const F = x => typeof x.f === 'function' ? x.f(vr) : x.f;
    const o = { off: a.off.map((x, i) => frac(x + wrap(b.off[i] - x) * w)), f: lerp(F(a), F(b), w) };
    for (const k of NUM) o[k] = lerp(a[k], b[k], w);
    return o;
  }
  function gaitAt(B, vr) {
    const wt = smooth((vr - B.trotAt + 0.6) / 1.2), wg = B.gallop ? smooth((vr - B.gallopAt + 1) / 2) : 0;
    const m = mixG(mixG(GAITS.walk, GAITS.trot, wt, vr), GAITS.gallop, wg, vr);
    m.w = [(1 - wt) * (1 - wg), wt * (1 - wg), wg];
    return m;
  }

  // the move chain (moves that follow each other with no gap) that holds time t, or null
  function chainAt(moves, t) {
    let m = null;
    for (const mm of moves || []) if (mm.t0 <= t && mm.t1 > mm.t0) m = mm;
    if (!m) return null;
    let c0 = m;
    for (let k = 0; k < 50; k++) {
      const pr = moves.find(o => o !== c0 && o.t1 > o.t0 && Math.abs(o.t1 - c0.t0) < 1e-6);
      if (!pr) break;
      c0 = pr;
    }
    return { first: c0, last: m };
  }

  // Footfall simulation from the start of the chain to t (fixed 1/60 s steps, so any seek order gives the same
  // frame). Returns feet in local px, stance flags, stance progress, phase, speed and gait weights.
  function locomote(B, ctx, t) {
    const L = B.leg, N = B.neutral;
    const out = { feet: N.map((x, i) => [x, 0, i < 2 ? 100 : 105]), stance: [1, 1, 1, 1], q: [0.5, 0.5, 0.5, 0.5], phase: 0, v: 0, vr: 0, w: [1, 0, 0], fr: 0, hr: 0, g: gaitAt(B, 0), moving: false };
    const ch = ctx && ctx.path ? chainAt(ctx.moves, t) : null;
    if (!ch) return out;
    const ts = ch.first.t0, F = Math.sign(ch.first.to[0] - ch.first.from[0]) || 1;
    const x0 = ctx.path(ts).x;
    const D = tt => (ctx.path(tt).x - x0) * F;
    const legs = N.map(nx => ({ st: 1, D: nx, lift: nx, cur: nx, y: 0, s: 0, p: null }));
    let Phi = 0, dPrev = 0, tt = ts, v = 0, G = gaitAt(B, 0), f = 0;
    const dt = 1 / 60;
    while (tt < t - 1e-9) {
      const h = Math.min(dt, t - tt); tt += h;
      const d = D(tt); v = (d - dPrev) / h; dPrev = d;
      const vr = Math.abs(v) / L;
      G = gaitAt(B, vr);
      f = G.f * B.fk * clamp(vr / 1.2, 0, 1);
      if (vr < 1.2) {   // settle: near a stop, keep stepping until every paw is back under the body
        let far = 0;
        for (let i = 0; i < 4; i++) far = Math.max(far, Math.abs((legs[i].st ? legs[i].D : legs[i].cur) - d - N[i]));
        if (far > 0.1 * L || legs.some(l => !l.st)) f = Math.max(f, 1.4 * B.fk);
      }
      Phi += f * h;
      for (let i = 0; i < 4; i++) {
        const lg = legs[i], p = frac(Phi - G.off[i]), pp = lg.p === null ? p : lg.p;
        if (lg.p === null) lg.armed = p < G.duty;   // a leg that starts late in its cycle waits for its next touchdown
        const wrapped = pp - p > 0.5;
        if (wrapped) { if (!lg.st) { lg.st = 1; lg.D = lg.cur; lg.y = 0; } lg.armed = true; }
        else if (!lg.st && p < G.duty && pp >= G.duty) { lg.st = 1; lg.D = lg.cur; lg.y = 0; lg.armed = true; }   // duty grew
        if (lg.st && lg.armed && p >= G.duty && !wrapped) { lg.st = 0; lg.armed = false; lg.lift = lg.D; }
        if (!lg.st) {
          const s = clamp((p - G.duty) / (1 - G.duty), 0, 1), fe = Math.max(f, 0.3);
          const reach = clamp(0.5 * v * G.duty / fe, -0.85 * L, 0.85 * L);
          const tgt = d + v * (1 - s) * (1 - G.duty) / fe + N[i] + reach;
          lg.cur = lerp(lg.lift, tgt, 0.5 - 0.5 * Math.cos(Math.PI * s));
          const lift = (i < 2 ? G.liftF : G.liftH) * L * (0.45 + 0.55 * clamp(vr / 3, 0, 1));
          lg.y = -lift * Math.pow(bell(s), 0.8); lg.s = s;
        }
        lg.p = p;
      }
    }
    const d = dPrev, vr = Math.abs(v) / L;
    out.phase = Phi; out.v = v; out.vr = vr; out.w = G.w; out.g = G; out.moving = vr > 0.05;
    let fr = 0, hr = 0, fs = 0, hs = 0;
    for (let i = 0; i < 4; i++) {
      const lg = legs[i], front = i < 2;
      const q = lg.st ? clamp((lg.p === null ? 0.5 : lg.p) / G.duty, 0, 1) : 0;
      out.stance[i] = lg.st; out.q[i] = q;
      let a;
      if (lg.st) a = front ? 100 - 30 * smooth((q - 0.7) / 0.3) : 105 - 22 * smooth((q - 0.65) / 0.35);
      else a = front ? 100 - 68 * Math.pow(bell(Math.min(1, lg.s * 1.25)), 0.7) : 105 + 28 * bell(lg.s);
      out.feet[i] = [(lg.st ? lg.D : lg.cur) - d, lg.st ? 0 : lg.y, a];
      if (lg.st) { const k = (G.vault - G.bounce) * bell(q); if (front) { fr += k; fs++; } else { hr += k; hs++; } }
    }
    if (!fs) fr += G.bounce * 0.6;
    if (!hs) hr += G.bounce * 0.6;
    const amp = clamp(vr / 2, 0, 1);
    out.fr = fr * L * amp; out.hr = hr * L * amp;
    return out;
  }

  // ---------- IK ----------
  function twoBone(A, C, l1, l2, bend) {   // bend +1: middle joint behind the line A->C (elbow), -1: in front (stifle)
    const dx = C[0] - A[0], dy = C[1] - A[1];
    let dd = Math.hypot(dx, dy) || 1e-6;
    const d = clamp(dd, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), al = Math.acos(ca) * bend;
    const ux = dx / dd, uy = dy / dd;
    const mx = ux * Math.cos(al) - uy * Math.sin(al), my = ux * Math.sin(al) + uy * Math.cos(al);
    const M = [A[0] + mx * l1, A[1] + my * l1];
    const ex = C[0] - M[0], ey = C[1] - M[1], el = Math.hypot(ex, ey) || 1;
    return [M, [M[0] + ex / el * l2, M[1] + ey / el * l2]];
  }
  const dirv = deg => [Math.cos(deg * D2R), -Math.sin(deg * D2R)];   // visual degrees: 0 forward, 90 up
  // joint points of one leg (used by render and by the tests)
  function legJoints(B, p, i) {
    const front = i < 2, [fx, fy, fa] = p.f[i];
    const root = front ? [p.sx + (i === 1 ? 0.04 * B.chest : 0), p.sy] : [p.hx + (i === 3 ? 0.06 * B.chest : 0), p.hy];
    const ls = front ? B.fl : B.hl, u = dirv(fa);
    const paw = [fx, fy], mid = [fx + u[0] * ls[2], fy + u[1] * ls[2]];   // wrist / hock
    const [knee, end] = twoBone(root, mid, ls[0], ls[1], front ? 1 : -1);
    return { root, knee, mid: end, paw };
  }

  // ---------- drawing helpers ----------
  const P2 = p => r1(p[0]) + ' ' + r1(p[1]);
  function blobD(pts) {   // closed Catmull-Rom curve through the points
    const n = pts.length; let d = 'M' + P2(pts[0]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += 'C' + P2([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]) + ' ' + P2([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]) + ' ' + P2(p2);
    }
    return d + 'Z';
  }
  const blob = (pts, fill) => `<path d="${blobD(pts)}" fill="${fill}"/>`;
  function limb(a, b, wa, wb, fill) {   // a tapered bone with round ends
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6, nx = -dy / l, ny = dx / l;
    const ra = wa / 2, rb = wb / 2;
    return `<path d="M${P2([a[0] + nx * ra, a[1] + ny * ra])}L${P2([b[0] + nx * rb, b[1] + ny * rb])}A${r1(rb)} ${r1(rb)} 0 0 0 ${P2([b[0] - nx * rb, b[1] - ny * rb])}L${P2([a[0] - nx * ra, a[1] - ny * ra])}A${r1(ra)} ${r1(ra)} 0 0 0 ${P2([a[0] + nx * ra, a[1] + ny * ra])}Z" fill="${fill}"/>`;
  }
  const ell = (c, rx, ry, rot, fill) => `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${r1(rx)}" ry="${r1(ry)}" transform="rotate(${r1(rot)} ${r1(c[0])} ${r1(c[1])})" fill="${fill}"/>`;
  // generic ears in head space (origin at the back of the skull, muzzle +x): base point, size, angle offset
  function ear(type, at, size, ang, fill, inner) {
    const T = `translate(${P2(at)}) rotate(${r1(ang)})`;
    if (type === 'prick') return `<g transform="${T}"><path d="M${r1(-0.35 * size)} 0L${r1(-0.12 * size)} ${r1(-size)}L${r1(0.35 * size)} 0Z" fill="${fill}"/>${inner ? `<path d="M${r1(-0.18 * size)} ${r1(-0.08 * size)}L${r1(-0.1 * size)} ${r1(-0.72 * size)}L${r1(0.16 * size)} ${r1(-0.08 * size)}Z" fill="${inner}"/>` : ''}</g>`;
    if (type === 'fold') return `<g transform="${T}"><path d="M${r1(-0.4 * size)} 0C${r1(-0.4 * size)} ${r1(-0.6 * size)} ${r1(0.3 * size)} ${r1(-0.75 * size)} ${r1(0.6 * size)} ${r1(-0.35 * size)}C${r1(0.75 * size)} ${r1(-0.15 * size)} ${r1(0.55 * size)} ${r1(0.05 * size)} ${r1(0.35 * size)} ${r1(0.05 * size)}Z" fill="${fill}"/></g>`;
    if (type === 'drop') return `<g transform="${T}"><path d="M${r1(-0.3 * size)} 0C${r1(-0.45 * size)} ${r1(0.5 * size)} ${r1(-0.3 * size)} ${r1(size)} ${r1(0.05 * size)} ${r1(1.05 * size)}C${r1(0.35 * size)} ${r1(0.95 * size)} ${r1(0.35 * size)} ${r1(0.4 * size)} ${r1(0.3 * size)} 0Z" fill="${fill}"/></g>`;
    return '';
  }

  // ---------- the puppet ----------
  function make(spec) {
    const B = bodyOf(spec), L = B.leg, c = B.chest, len = B.length;
    const C = Object.assign({ coat: '#b98a5a', coatDark: '#8f663e', belly: null, paw: null, pawDark: null, eye: '#1d1512' }, spec.palette || {});
    const blink = t => { const k = Math.floor(t / 2.9), bt = k * 2.9 + 0.5 + hash(k + (spec.seed || 1)) * 1.7; return clamp(1 - Math.abs(t - bt) / 0.08, 0, 1); };

    // the standing pose every state starts from
    function base(t) {
      const br = Math.sin(t * 1.8);
      const carry = B.tailCarry;
      return { hx: -len / 2, hy: -B.HJ, sx: len / 2, sy: -B.SJ - 0.012 * c * br, flex: 0.01 * br, neck: B.neckAngle, head: B.headAngle,
        jaw: 0, mouth: 0, ear: 0, earFar: 0, tail: [carry, -8, -6, -4, -2], blink: blink(t), eye: 0, shake: 0, tongue: 0, squint: 0, tailFront: 0,
        f: B.neutral.map((x, i) => [x, 0, i < 2 ? 100 : 105]) };
    }
    // an ear flick now and then, a slow head drift and a tail sway while standing
    function idle(p, t, amt) {
      const k = Math.floor(t / 1.7), ft = k * 1.7 + hash(k * 3 + 7) * 1.2, e = t - ft;
      if (e > 0 && e < 0.35 && hash(k + 11) > 0.35) { const a = 28 * Math.sin(Math.PI * e / 0.35) * Math.exp(-e * 4); p.ear -= a * amt; p.earFar -= 0.6 * a * amt; }
      p.head += amt * 4 * Math.sin(t * 0.55) * Math.sin(t * 0.21 + 1);
      p.neck += amt * 3 * Math.sin(t * 0.4 + 2);
      for (let i = 0; i < 5; i++) p.tail[i] += amt * 3 * Math.sin(t * 1.1 - i * 0.6);
    }
    function wag(p, t, a, hz) {
      for (let i = 0; i < 5; i++) p.tail[i] += a * (0.4 + 0.25 * i) * Math.sin(TAU * hz * t - i * 0.7);
      p.hx += a * 0.012 * c * Math.sin(TAU * hz * t);
    }
    const SIT = (() => {
      const p = base(0);
      const th = Math.asin(clamp((B.SJ - 0.32 * c) / len, 0.2, 0.95));   // spine pitch that puts the haunch on the ground
      p.sx = B.neutral[0] - 0.04 * L; p.sy = -B.SJ * 0.98;
      p.hx = p.sx - len * Math.cos(th); p.hy = p.sy + len * Math.sin(th);
      p.f[2] = [p.hx + B.hl[2] + 0.3 * L, 0, 178]; p.f[3] = [p.hx + B.hl[2] + 0.3 * L + 0.1 * c, 0, 178];
      p.f[0] = [B.neutral[0], 0, 95]; p.f[1] = [B.neutral[1] - 0.02 * L, 0, 95];
      p.neck = B.neckAngle - th / D2R * 0.55; p.head = B.headAngle + 4;
      const pd = th / D2R;
      p.tail = [pd - 8, 2, -4, 6, 10];   // lying back along the ground

      return p;
    })();
    const LIE = (() => {
      const p = base(0);
      p.sy = -0.62 * c; p.hy = -0.42 * c; p.sx = len / 2 - 0.05 * L; p.hx = -len / 2 + 0.05 * L;
      p.f[0] = [p.sx + 0.95 * L, 0, 172]; p.f[1] = [p.sx + 0.85 * L, 0, 172];
      p.f[2] = [p.hx + 0.55 * L, 0, 178]; p.f[3] = [p.hx + 0.65 * L, 0, 178];
      p.neck = B.neckAngle - 8; p.head = B.headAngle + 2;
      p.tail = [4, 2, -2, 4, 6];   // along the ground
      return p;
    })();
    const BOW = (() => {   // play bow / cat stretch: front down, rear up
      const p = base(0);
      p.sy = -0.6 * c; p.sx = len / 2 - 0.1 * L; p.hy = -B.HJ - 0.12 * L; p.hx = -len / 2 + 0.02 * L;
      p.f[0] = [p.sx + 0.95 * L, 0, 170]; p.f[1] = [p.sx + 0.85 * L, 0, 170];
      p.f[2] = [B.neutral[2] - 0.05 * L, 0, 98]; p.f[3] = [B.neutral[3] - 0.05 * L, 0, 98];
      p.neck = 50; p.head = 2; p.tail = [35, 12, 8, 6, 6];
      return p;
    })();
    const mixP = (A, Bp, u) => {
      const o = {};
      for (const k of Object.keys(Bp)) {
        const a = A[k], b = Bp[k];
        if (typeof b === 'number') o[k] = lerp(a, b, u);
        else if (k === 'f') o[k] = b.map((ft, i) => ft.map((v, j) => lerp(a[i][j], v, u)));
        else if (Array.isArray(b)) o[k] = b.map((v, i) => lerp(a[i], v, u));
      }
      return o;
    };
    // front and hind halves on their own clocks (lying down, getting up); paws that move are lifted
    function halves(A, Bp, uf, uh) {
      const o = mixP(A, Bp, uf), h = mixP(A, Bp, uh);
      o.hx = h.hx; o.hy = h.hy; o.f[2] = h.f[2]; o.f[3] = h.f[3];
      for (let i = 0; i < 4; i++) {
        const u = i < 2 ? uf : uh, dx = Math.abs(Bp.f[i][0] - A.f[i][0]);
        if (dx > 0.08 * L) o.f[i][1] -= Math.min(0.25 * L, 0.5 * dx) * bell(u);
      }
      return o;
    }
    // aim the head at a place: ctx.place(name|x) -> world [x, y]; up/down/front are directions
    function aim(p, at, ctx) {
      let ang = null;
      if (at === 'up') ang = 35; else if (at === 'down') ang = -55; else if (at === 'front' || at === undefined) ang = 0;
      else if (ctx && ctx.place) {
        const w = ctx.place(at);
        if (w) {
          const pitch = Math.atan2(-(p.sy - p.hy), p.sx - p.hx) / D2R;
          const nk = dirv(pitch + p.neck), hx = p.sx + 0.2 * c + nk[0] * B.neck, hy = p.sy - 0.3 * c + nk[1] * B.neck;
          const lx = (w[0] - ctx.x) * (ctx.facing || 1), ly = w[1] - ctx.y;
          ang = Math.atan2(-(ly - hy), Math.max(lx - hx, 0.25 * Math.abs(ly - hy))) / D2R;
          if (lx < hx) ang = Math.max(ang, 20);
        }
      }
      if (ang === null) ang = 0;
      ang = clamp(ang, -60, 50);
      p.head = ang; p.neck += 0.45 * ang; p.eye = clamp(ang / 40, -1, 1) * 0.5;
      return p;
    }

    // ---- states ----
    const voice = spec.voice || 'bark';
    const per = voice === 'meow' ? 0.8 : 0.42;
    const states = {
      stand: { loop: true, doc: 'stand: breathing, ear flicks, a slow look around' },
      walk: { travel: 'ground', speed: r1(3 * L * B.fk), ramp: B.ramp, then: 'stand', doc: 'walk to= (four-beat lateral walk); speed= in px/s picks the gait' },
      trot: { travel: 'ground', speed: r1(7 * L * B.fk), ramp: B.ramp, then: 'stand', doc: 'trot to= (diagonal pairs, a moment of suspension)' },
    };
    if (B.gallop) states.gallop = { travel: 'ground', speed: r1(15 * L * B.fk), ramp: B.ramp, then: 'stand', doc: 'gallop to= (rotary gallop: spine gathers and extends)' };
    Object.assign(states, {
      sit: { loop: true, blend: 0.75, args: { wag: 0 }, doc: spec.curl ? 'sit, then curl the tail round the paws' : 'sit; wag=1 wags the tail' },
      lie: { loop: true, blend: 0.12, doc: 'lie down: hind end first, then the front paws walk out' },
      getup: { dur: 1.0, then: 'stand', blend: 0.12, doc: 'get up from lying: front first, then the hind end' },
      sniff: { dur: 2.2, then: 'stand', blend: 0.45, doc: 'nose to the ground, sniffing (for= seconds)' },
      look: { loop: true, blend: 0.4, args: { at: 'front' }, doc: 'look at= a name, a place, up, down or front' },
      [voice]: { dur: a => r1(per * (+a.times || 2) + 0.25), then: 'stand', blend: 0.15, args: { times: 2 }, doc: `${voice} times= times: jaw and a body jolt` },
      shake: { dur: 1.3, then: 'stand', blend: 0.15, doc: 'shake the whole body, ears and tail flying' },
    });
    if (spec.wag !== false) states.wag = { loop: true, blend: 0.3, doc: 'stand and wag the tail' };
    if (spec.stretch !== false) states.stretch = { dur: 2.6, then: 'stand', blend: 0.12, doc: 'stretch: front down, rear up, a yawn' };

    function pose(state, since, t, ctx) {
      const p = pose0(state, since, t, ctx || {});
      p.blink = blink(t);
      return p;
    }
    function pose0(state, since, t, ctx) {
      const args = ctx.args || {};
      let p = base(t);
      const sd = states[state] || {};
      if (sd.travel) {
        const lo = locomote(B, ctx, t);
        p.f = lo.feet.map(f => f.slice());
        p.sy -= lo.fr; p.hy -= lo.hr;
        const w = lo.w, ph = lo.phase;
        const fc = Math.cos(TAU * (ph - 0.08));   // + gathered (back arched), - extended (back long and flat, not sagging)
        p.flex += lo.g.flex * (fc > 0 ? fc : 0.25 * fc) * clamp(lo.vr / 3, 0, 1);
        p.hx += 0.09 * len * w[2] * Math.cos(TAU * (ph - 0.08));
        const bob = clamp(lo.fr / (0.035 * L), -1.5, 1.5);
        p.neck -= lo.g.head * 14 * bob + 10 * w[1] + 26 * w[2];
        p.head -= 6 * w[1] + 12 * w[2] - lo.g.head * 5 * bob;
        const a = lo.g.tail * clamp(lo.vr / 2, 0, 1);
        for (let i = 0; i < 5; i++) p.tail[i] += a * Math.sin(TAU * 2 * ph - 0.9 * (i + 1)) * (0.5 + 0.2 * i);
        p.tail[0] += (spec.tailRun || -6) * w[1] + (spec.tailRun || -6) * 2 * w[2];
        p.ear += -clamp(2.5 * lo.vr, 0, 35) + 7 * Math.sin(TAU * 2 * ph - 1.6) * clamp(lo.vr / 3, 0, 1);
        p.earFar = p.ear * 0.8;
        p.tongue = spec.pant ? clamp((lo.vr - 5) / 4, 0, 1) : 0;
        p.jaw = 0.25 * p.tongue;
        return p;
      }
      if (state === 'stand') { idle(p, t, 1); return p; }
      if (state === 'wag') { idle(p, t, 0.5); wag(p, t, 22, 3.2); p.ear -= 8; p.tongue = spec.pant ? 0.6 : 0; p.jaw = 0.18 * p.tongue; return p; }
      if (state === 'look') { idle(p, t, 0.3); return aim(p, args.at, ctx); }
      if (state === 'sit') {
        const u = clamp(since / 0.75, 0, 1);
        p = mixP(p, SIT, 1);
        p.sy -= 0.01 * c * Math.sin(t * 1.8);
        p.f[2][1] -= 0.18 * L * bell(u); p.f[3][1] -= 0.18 * L * bell(u);
        idle(p, t, 0.6);
        if (+args.wag) { wag(p, t, 10 * +args.wag, 3.4); p.tail[0] += 6; p.tongue = spec.pant ? 0.7 : 0; p.jaw = 0.2 * p.tongue; }
        if (spec.curl) {   // the tail sweeps forward round the paws and the tip keeps twitching
          const curl = [-62, -70, -25, 0, -30];   // down to the ground, forward along it, the tip turned up
          const k = smooth((since - 0.35) / 0.9);
          p.tailFront = k > 0.3 ? 1 : 0;
          for (let i = 0; i < 5; i++) p.tail[i] = lerp(SIT.tail[i], curl[i], smooth((since - 0.3 - 0.1 * i) / 0.7));
          p.tail[4] += 18 * k * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1);
          p.tail[3] += 6 * k * Math.sin(t * 2.3 - 0.7);
        }
        return p;
      }
      if (state === 'lie') {
        const st = base(t);
        p = halves(st, LIE, smooth((since - 0.35) / 0.65), smooth(since / 0.6));
        p.sy -= 0.012 * c * Math.sin(t * 1.5);
        idle(p, t, 0.5);
        return p;
      }
      if (state === 'getup') {
        p = halves(Object.assign({}, LIE, { blink: p.blink }), base(t), smooth(since / 0.55), smooth((since - 0.35) / 0.6));
        return p;
      }
      if (state === 'sniff') {
        const u = smooth(since / 0.5);
        const dur = +args.for || 2.2, out = 1 - smooth((since - dur + 0.5) / 0.5);
        const k = u * out;
        p.neck = lerp(p.neck, -62, k); p.head = lerp(p.head, -72, k);
        p.sy += 0.2 * c * k; p.sx -= 0.05 * c * k;
        const burst = Math.sin(since * 2.4) > -0.2 ? 1 : 0;
        p.head += k * burst * 3.5 * Math.sin(since * TAU * 6.5);
        p.neck += k * 4 * Math.sin(since * 1.3);
        p.ear += 6 * k; p.earFar += 6 * k;
        p.tail[0] += 8 * k; for (let i = 0; i < 5; i++) p.tail[i] += k * 6 * Math.sin(t * 2.2 - i * 0.7);
        return p;
      }
      if (state === voice) {
        idle(p, t, 0.2);
        const n = Math.max(1, Math.round(+args.times || 2));
        aim(p, args.at || 'front', ctx);
        p.head += 6;
        let j = 0, jolt = 0;
        for (let k = 0; k < n; k++) {
          const e = since - 0.12 - k * per;
          if (voice === 'meow') j = Math.max(j, win(e, 0, 0.12, 0.45, 0.7));
          else j = Math.max(j, win(e, 0, 0.05, 0.12, 0.3));
          jolt = Math.max(jolt, (e > -0.06 && e < 0.4) ? Math.sin(Math.PI * clamp((e + 0.06) / 0.46, 0, 1)) * Math.exp(-Math.max(0, e) * 5) : 0);
        }
        p.jaw = j; p.mouth = voice === 'meow' ? j : 0;
        p.sy -= 0.07 * c * jolt; p.sx -= 0.05 * c * jolt; p.hy -= 0.02 * c * jolt;
        p.neck += 10 * jolt; p.head += 10 * j;
        p.ear -= 10 * jolt; p.earFar -= 8 * jolt;
        p.tail[0] += 15 * jolt; p.tail[1] += 6 * jolt;
        return p;
      }
      if (state === 'stretch') {
        const T = +args.for || 2.6;
        const k = win(since, 0.05, 0.75, T - 0.75, T - 0.05);
        const st = base(t);
        p = mixP(st, BOW, k);
        const into = since < T / 2;
        for (const i of [0, 1]) p.f[i][1] -= 0.16 * L * bell(into ? (since - 0.05) / 0.7 : (since - T + 0.75) / 0.7);
        p.jaw = win(since, 0.8, 1.05, 1.6, 1.9); p.squint = p.jaw;
        p.head += 18 * p.jaw; p.ear -= 15 * p.jaw;
        p.tail[0] += 10 * k * Math.sin(t * 2);
        return p;
      }
      if (state === 'shake') {
        const T = 1.3, env = Math.pow(bell(since / T), 0.6), w = TAU * 6.5 * since;
        p.sy += 0.05 * c * env * Math.sin(w); p.hy -= 0.05 * c * env * Math.sin(w);
        p.sx -= 0.02 * c * env;
        p.flex += 0.08 * env * Math.sin(w + 1);
        p.head += 12 * env * Math.sin(w - 0.5); p.neck += 6 * env * Math.sin(w - 0.3);
        p.ear += 45 * env * Math.sin(w - 1.4); p.earFar += 45 * env * Math.sin(w - 1.1);
        for (let i = 0; i < 5; i++) p.tail[i] += 22 * env * Math.sin(w - 0.8 * (i + 1));
        p.shake = env * Math.sin(w * 0.5); p.squint = env;
        for (const i of [0, 1, 2, 3]) p.f[i][0] += (i % 2 ? 1 : -1) * 0.04 * L * smooth(since / 0.2);
        return p;
      }
      idle(p, t, 1);
      return p;
    }

    // ---- render ----
    function render(p) {
      const H = [p.hx, p.hy], S = [p.sx, p.sy];
      const dx = S[0] - H[0], dy = S[1] - H[1], Ls = Math.hypot(dx, dy) || 1;
      const u = [dx / Ls, dy / Ls], n = [u[1], -u[0]];
      const pitch = Math.atan2(-dy, dx) / D2R;
      const sh = p.shake || 0;
      const at = (s, sa, h) => {
        const hh = (h + p.flex * 0.9 * bell(clamp(s, 0, 1)) + sh * 0.05 * Math.sin(s * 9 + h * 7)) * c;
        const ss = s * Ls + sa * c;
        return [H[0] + u[0] * ss + n[0] * hh, H[1] + u[1] * ss + n[1] * hh];
      };
      const tk = B.tuck;
      const torso = [[0, -0.42, 0.05], [0, -0.3, 0.32], [0.05, 0, 0.48], [0.45, 0, 0.42], [0.88, 0, 0.55], [1, 0.22, 0.46],
        [1, 0.45, 0.08], [1, 0.36, -0.3], [1, 0.08, -0.5], [0.72, 0, -0.52], [0.48, 0, -0.5 + 0.3 * tk], [0.22, 0, -0.38 + 0.15 * tk], [0, -0.05, -0.42], [0, -0.3, -0.28]].map(q => at(q[0], q[1], q[2]));
      const legs = [0, 1, 2, 3].map(i => legJoints(B, p, i));
      const th = B.thick;
      const coat = C.coat, dark = C.coatDark;
      const pawC = i => (i % 2 ? (C.pawDark || dark) : (C.paw || coat));
      const legC = i => (i % 2 ? dark : coat);
      const drawLeg = i => {
        const J = legs[i], col = legC(i), front = i < 2;
        let o = '';
        const wl = L * th;
        if (front) {
          o += limb(J.root, J.knee, 0.34 * c * th, 0.2 * wl, col);
          o += limb(J.knee, J.mid, 0.19 * wl, 0.13 * wl, col);
          o += limb(J.mid, J.paw, 0.13 * wl, 0.12 * wl, col);
        } else {
          o += limb(J.root, J.knee, 0.5 * c * th, 0.24 * wl, col);
          const hc = [lerp(J.root[0], J.knee[0], 0.42), lerp(J.root[1], J.knee[1], 0.42)];   // the haunch
          o += ell(hc, 0.5 * Math.hypot(J.knee[0] - J.root[0], J.knee[1] - J.root[1]) + 0.08 * c, 0.3 * c * th, Math.atan2(J.knee[1] - J.root[1], J.knee[0] - J.root[0]) / D2R, col);
          o += limb(J.knee, J.mid, 0.19 * wl, 0.11 * wl, col);
          o += limb(J.mid, J.paw, 0.11 * wl, 0.12 * wl, col);
        }
        const pa = p.f[i][1] < -0.5 ? (p.f[i][2] - (front ? 100 : 105)) * 0.6 : 0;
        o += ell([J.paw[0] + 0.05 * L, J.paw[1] - 0.05 * L * B.paw], 0.13 * L * B.paw, 0.065 * L * B.paw, -pa, pawC(i));
        return o;
      };
      // tail chain
      const tailPts = [at(0, -0.3, 0.3)];
      let ta = 180 + pitch - p.tail[0];
      const segL = B.tail / 5;
      for (let i = 0; i < 5; i++) {
        if (i) ta -= p.tail[i];
        const d = dirv(ta), q = tailPts[i];
        tailPts.push([q[0] + d[0] * segL, Math.min(q[1] + d[1] * segL, -0.12 * c)]);   // a tail lies on the ground, never under it
      }
      let tail = '';
      const tw = B.tailWidth;
      for (let i = 0; i < 5; i++) tail += limb(tailPts[i], tailPts[i + 1], lerp(tw[0], tw[1], i / 5) * c, lerp(tw[0], tw[1], (i + 1) / 5) * c, i === 4 && C.tailTip ? C.tailTip : coat);
      // neck and head
      const N0 = at(1, 0.05, 0.22);
      const na = pitch + p.neck, nd = dirv(na);
      const N1 = [N0[0] + nd[0] * B.neck, N0[1] + nd[1] * B.neck];
      const neck = limb(N0, N1, 0.62 * c * th, 0.5 * B.head, coat);
      const kit = { r1, P2, blob, blobD, limb, ell, ear, dirv, lerp, clamp, at, B, C, legs };
      const headSvg = spec.head ? spec.head(p, B, C, kit) : ell([0.4 * B.head, 0], 0.5 * B.head, 0.3 * B.head, 0, coat);
      const headFar = spec.headFar ? spec.headFar(p, B, C, kit) : '';
      const HT = `translate(${P2(N1)}) rotate(${r1(-p.head)})`;
      let o = '';
      o += `<g transform="${HT}">${headFar}</g>`;
      const front = p.tailFront > 0.5;
      o += drawLeg(3) + drawLeg(1) + (front ? '' : tail);
      o += blob(torso, coat);
      if (C.belly) o += blob([at(0.95, 0.1, -0.22), at(0.98, 0.3, -0.3), at(0.9, 0.05, -0.5), at(0.6, 0, -0.5), at(0.5, 0, -0.42 + 0.3 * tk)], C.belly);
      if (spec.marks) o += spec.marks(p, B, C, kit);
      o += neck + (spec.collar ? spec.collar(p, B, C, kit, N0, N1) : '');
      o += drawLeg(2) + drawLeg(0) + (front ? tail : '');
      o += `<g transform="${HT}">${headSvg}</g>`;
      return o;
    }

    const def = {
      name: spec.name, height: Math.round(B.total), initial: 'stand', blend: 0.25, quad: true, body: B,
      states, pose, render, ease: easeFor(B),
      draw: (t, state, since) => render(pose(state, since, t, {})),
    };
    return def;
  }

  // Travel speed profile: speed ramps up over the first ~0.6 s and down over the last ~0.6 s; a move that
  // starts as the last one ends (same direction) carries its speed on, so walk -> trot never stops.
  function easeFor(B) {
    const prof = (m, moves, depth) => {
      const T = m.t1 - m.t0, dist = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
      const dir = Math.sign(m.to[0] - m.from[0]);
      const same = o => o !== m && o.t1 > o.t0 && Math.sign(o.to[0] - o.from[0]) === dir;
      const prev = depth < 20 ? (moves || []).find(o => same(o) && Math.abs(o.t1 - m.t0) < 1e-6) : null;
      const next = (moves || []).find(o => same(o) && Math.abs(o.t0 - m.t1) < 1e-6);
      const v0 = prev ? prof(prev, moves, depth + 1).vc : 0;
      const ta = Math.min(B.ramp, 0.45 * T), td = next ? 0 : Math.min(B.ramp, 0.45 * T);
      let vc = (dist - ta * v0 / 2) / (T - ta / 2 - td / 2);
      if (!(vc > 0)) vc = dist / T;
      return { T, dist, v0, vc, ta, td };
    };
    return function (u, m, moves) {
      const q = prof(m, moves, 0);
      if (q.dist < 1e-6 || q.T <= 0) return u;
      const tt = clamp(u, 0, 1) * q.T, sA = q.ta * (q.v0 + q.vc) / 2, mid = q.T - q.ta - q.td;
      let s;
      if (tt < q.ta) s = q.v0 * tt + (q.vc - q.v0) * tt * tt / (2 * q.ta);
      else if (tt < q.ta + mid) s = sA + q.vc * (tt - q.ta);
      else { const e = tt - q.ta - mid; s = sA + q.vc * mid + q.vc * e - q.vc * e * e / (2 * q.td); }
      return clamp(s / q.dist, 0, 1);
    };
  }

  // the order in which paws touch down during one cycle at a steady speed vr (leg lengths per second)
  function footfalls(B, vr, cycles) {
    const G = gaitAt(B, vr);
    return { order: [0, 1, 2, 3].sort((a, b) => G.off[a] - G.off[b]), off: G.off, duty: G.duty, w: G.w };
  }

  const CharQuad = { make, bodyOf, locomote, legJoints, gaitAt, footfalls, GAITS, easeFor, chainAt, ear, blobD, limb };
  g.CharQuad = CharQuad;
  if (typeof module !== 'undefined' && module.exports) module.exports = CharQuad;
})(typeof globalThis !== 'undefined' ? globalThis : this);
