// actions/explain.js - explaining with both hands: palms up to offer the idea, then the hands show its
// size (one flat above, one cupped below: "this big", which reads in profile), flat hands set it down
// with a little press, then the near hand turns over palm up. for = seconds (it repeats).
// Reach is scaled to the body (H = heads tall), so a toddler's short arms do not lock straight.
(function (g) {
  const R = b => Math.max(0.45, Math.min(1, (((b && b.heads) || 7) - 2) / 5));
  const C = (dx, dy) => (a, b) => ['chest', dx * R(b), dy * R(b)];
  (g.CharActions = g.CharActions || {}).explain = {
  channel: 'arms', doc: 'explain an idea with both hands (offer, size, set down, turn over; for = seconds)', args: { times: 1, for: 0 }, loop: [0.4, 2.3], hold: 0.2, release: 0.55,
  keys: [
    { t: 0.4, handNear: C(0.72, -0.12), handFar: C(0.6, -0.1), hands: 'cup', head: 3, lean: 1 },
    { t: 0.9, handNear: C(0.68, 0.28), handFar: C(0.64, -0.32), hands: { near: 'flat', far: 'cup' }, wristNear: 6, head: -4, lean: -1 },
    { t: 1.2, handNear: C(0.7, 0.32), handFar: C(0.66, -0.36), head: -3, hold: true },
    { t: 1.55, handNear: C(0.72, -0.24), handFar: C(0.58, -0.22), hands: 'flat', head: 9, lean: 3 },
    { t: 1.95, handNear: C(0.76, 0.0), handFar: C(0.52, -0.16), wristNear: 25, hands: { near: 'cup', far: 'relaxed' }, head: 2, turn: 0.15 },
    { t: 2.3, handNear: C(0.72, -0.12), handFar: C(0.6, -0.1), hands: 'cup', head: 3, lean: 1 },
  ] }; })(typeof self !== 'undefined' ? self : this);
