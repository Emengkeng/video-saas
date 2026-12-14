// actions/count.js - count on the fingers: the fist comes up in front of the shoulder, then per count
// the hand cocks back a touch (anticipation) and pops forward and up as one more finger flicks out,
// with a small nod; the far index comes in and taps the new finger. n = how many (1..5).
// Keys past n repeat the held pose (the far hand drops back), so a small n just holds longer.
(function (g) {
  const N = a => Math.min(5, Math.max(1, Math.round(+a.n || 1)));
  const B = 0.46, T0 = 0.55;                     // seconds per count, first count
  const UP = [42, 108, 10], DN = [36, 116, -8];          // near arm (raw angles, so a short-armed body bends the elbow too): pop / cocked
  const TAP = [50, 98, 30], OFF = [30, 112, 5];          // far arm: index on the new finger / back
  const keys = [{ t: 0.32, armNear: DN, armFar: OFF, hands: { near: 'fist', far: 'relaxed' }, head: 2 }];
  for (let i = 1; i <= 5; i++) {
    const t = T0 + (i - 1) * B, on = a => i <= N(a), after = a => i > N(a);
    keys.push({ t, armNear: UP, armFar: a => (on(a) ? TAP : OFF),
      hands: a => ({ near: 'count' + Math.min(i, N(a)), far: on(a) ? 'point' : 'relaxed' }),
      head: a => (on(a) ? 9 : 5), lean: a => (on(a) ? 1.5 : 0.5), hold: a => i >= N(a) });
    if (i < 5) keys.push({ t: t + 0.24, armNear: a => (i < N(a) ? DN : UP),
      armFar: OFF, hands: a => ({ near: 'count' + Math.min(i, N(a)), far: i < N(a) ? 'point' : 'relaxed' }),
      head: a => (i < N(a) ? 3 : 5), lean: a => (i < N(a) ? 0 : 0.5), hold: a => i >= N(a) });
  }
  (g.CharActions = g.CharActions || {}).count = {
    channel: 'arms', doc: 'count on the fingers, one finger per beat (n = 1..5)', args: { n: 3 }, hold: 0.3, release: 0.5,
    keys };
})(typeof self !== 'undefined' ? self : this);
