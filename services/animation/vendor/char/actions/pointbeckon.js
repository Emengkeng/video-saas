// actions/pointbeckon.js - "you, come here": a fist cocks back, the index shoots out at the one in front
// and holds, then without dropping the arm the hand rolls palm up and the fingers curl in (the
// beckon), times = curls. One action so the arm never sags between the point and the beckon.
(function (g) { (g.CharActions = g.CharActions || {}).pointbeckon = {
  channel: 'arms', doc: 'point straight ahead, then beckon with the same hand (times = curls)', args: { times: 2, for: 0 }, loop: [1.12, 1.46], hold: 0.15, release: 0.45,
  keys: [
    { t: 0.16, armNear: [62, 75, 10], hands: 'fist', twist: -4, head: 2 },
    { t: 0.36, armNear: [88, 6, -4], hands: 'point', twist: 8, head: -3, lean: 2 },
    { t: 0.78, armNear: [86, 8, -2], hands: 'point', twist: 6, head: -2, lean: 1, hold: true },
    { t: 0.96, armNear: [74, 34, 8], hands: 'cup', twist: 0, head: -5, lean: -2, turn: 0.15 },
    { t: 1.12, armNear: [76, 30, 12], hands: 'cup', lean: -2, head: -5 },
    { t: 1.29, armNear: [70, 52, -28], hands: 'curl', lean: 1, head: 0 },
    { t: 1.46, armNear: [76, 30, 12], hands: 'cup', lean: -2, head: -5 },
  ] }; })(typeof self !== 'undefined' ? self : this);
