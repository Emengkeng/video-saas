// actions/pluck.js - pick a small thing off a table with thumb and index: lean in, the open hand
// slows into the last few centimetres, the fingers close to a pinch, and the hand lifts it up.
// ahead, up = where the thing is, head heights from the hip (forward, up); lean scales the bow (a short
// body at a high table needs less). Then hold(prop=..., quick=1) at the grab (0.65 s after the start, times the body's
// tempo) and an arms gesture (examine) about 0.3 s later, once the hold has settled.
(function (g) { (g.CharActions = g.CharActions || {}).pluck = {
  channel: 'body', doc: 'pinch a small thing off a table in front (ahead, up = head heights from the hip; lean = how far to bow, 1 = 22 deg)', args: { ahead: 1.1, up: 0.1, lean: 1 },
  keys: [
    { t: 0.38, lean: a => 20 * a.lean, bend: a => 8 * a.lean, head: 16, neck: 6, handNear: a => ['hip', a.ahead, a.up + 0.12], wristNear: 30, hands: 'open' },
    { t: 0.65, lean: a => 22 * a.lean, bend: a => 9 * a.lean, head: 18, neck: 7, handNear: a => ['hip', a.ahead, a.up], wristNear: 22, hands: 'pinch', grab: true, hold: true },
    { t: 1.0, lean: a => 8 * a.lean, bend: a => 2 * a.lean, head: 10, neck: 3, handNear: a => ['hip', a.ahead * 0.9, a.up + 0.7], wristNear: -10, hands: 'pinch' },
  ] }; })(typeof self !== 'undefined' ? self : this);
