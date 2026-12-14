// actions/dismiss.js - waving it off: the hand gathers loose at the chest (fingers curled, wrist cocked), then
// flicks out and down past the listener with the fingers flung open while the chin lifts and the face turns
// away; the hand drops slack and swings back to the side.
(function (g) { (g.CharActions = g.CharActions || {}).dismiss = {
  channel: 'arms', doc: 'a dismissive backhand flick: wave the idea away', args: {}, hold: 0.05, release: 0.4, settle: 1.2,
  keys: [
    { t: 0.2, armNear: [38, 122, 55], hands: 'curl', head: 4, turn: 0.15, lean: 1 },
    { t: 0.34, armNear: [78, 34, -55], hands: 'open', head: -6, turn: -0.45, lean: -3 },
    { t: 0.62, armNear: [30, 22, -20], hands: 'relaxed', head: -4, turn: -0.3, lean: -2, hold: true },
  ] }; })(typeof self !== 'undefined' ? self : this);
