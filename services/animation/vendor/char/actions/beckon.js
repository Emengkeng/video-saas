// actions/beckon.js - come here: the arm goes out, palm up and open, then the fingers curl in hard
// toward the palm as the wrist flexes back (the hand draws the person in) and fall open again; the
// head tilts toward the beckoned one. times = curls.
(function (g) { (g.CharActions = g.CharActions || {}).beckon = {
  channel: 'arms', doc: 'come here: palm up, repeated curl of the fingers (times = curls)', args: { times: 3, for: 0 }, loop: [0.5, 0.86], hold: 0.15, release: 0.45, face: 'happy',
  keys: [
    { t: 0.3, armNear: [72, 38, 5], hands: 'cup', head: -4, lean: -1, turn: 0.15 },
    { t: 0.5, armNear: [76, 30, 12], hands: 'cup', lean: -2, head: -5 },
    { t: 0.68, armNear: [70, 52, -28], hands: 'curl', lean: 1, head: 0 },
    { t: 0.86, armNear: [76, 30, 12], hands: 'cup', lean: -2, head: -5 },
  ] }; })(typeof self !== 'undefined' ? self : this);
