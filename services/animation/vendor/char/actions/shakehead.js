// actions/shakehead.js - no: a quick small turn toward, then the face swings away and back with shrinking
// swings, chin a little down, shoulders countering the head; it eases out on a small last turn.
(function (g) { (g.CharActions = g.CharActions || {}).shakehead = {
  channel: 'arms', doc: 'no: head swings side to side (times = extra swings)', loop: [0.2, 0.37], args: { times: 1, for: 0 }, hold: 0.05, release: 0.3,
  keys: [
    { t: 0.08, head: 4, lean: -1, turn: 0.2 },
    { t: 0.2, turn: -0.85, head: 7, twist: 9 },
    { t: 0.37, turn: 0.8, head: 7, twist: -9 },
    { t: 0.53, turn: -0.55, head: 6, twist: 6 },
    { t: 0.68, turn: 0.2, head: 3, twist: -2 },
  ] }; })(typeof self !== 'undefined' ? self : this);
