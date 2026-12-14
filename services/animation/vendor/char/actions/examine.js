// actions/examine.js - look closely at a small thing pinched in one hand: it comes up toward the eyes,
// the wrist turns it one way and the other while the head tips in and the other hand cups under it.
// for = seconds (it repeats). Use it after hold(prop=..., quick=1) (how=front): the held prop follows the
// near hand; the far hand cups under it.
(function (g) { (g.CharActions = g.CharActions || {}).examine = {
  channel: 'arms', doc: 'bring the pinched thing to the eyes and turn it over (for = seconds; after hold(prop, quick=1))', args: { times: 1, for: 0 }, loop: [0.7, 1.4], hold: 0.25, release: 0.5, face: 'surprised',
  keys: [
    { t: 0.3, handNear: ['chest', 0.6, 0.45], wristNear: 25, handFar: ['chest', 0.42, 0.02], hands: { near: 'pinch', far: 'cup' }, head: 8, neck: 4 },
    { t: 0.7, handNear: ['eye', 0.56, -0.3], wristNear: -20, handFar: ['chest', 0.4, 0.06], head: 14, neck: 8, lean: 3 },
    { t: 1.05, handNear: ['eye', 0.6, -0.26], wristNear: 40, handFar: ['chest', 0.42, 0.04], head: 6, neck: 6, lean: 2, turn: 0.15 },
    { t: 1.4, handNear: ['eye', 0.56, -0.3], wristNear: -20, handFar: ['chest', 0.4, 0.06], head: 14, neck: 8, lean: 3 },
  ] }; })(typeof self !== 'undefined' ? self : this);
