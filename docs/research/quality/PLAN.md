# Quality research before implementation

**Current state — paused by the user on 17 December 2026.** The [existing experiments](README.md) establish feasibility of individual techniques. The visual result is below target. The 99 product tasks remain deferred. Research IDs here are separate from the implementation queue.

## Q01 • Next suggested experiment, unstarted

Can a different animation method make an original adult fighter convincingly turn, plant a foot, parry and recover without losing identity or grip?

1. Review Moonfall at normal speed and isolate the approach and contact. Log specific defects with timecodes. The original 2005 *Basilisk* series is a reference for mature character art, expressive acting, atmosphere and choreography. Use original characters and shots.
2. Keep one short passage, camera and action timing fixed. Compare a 5–8 second baseline with one materially different approach. Suggested first candidate is a 3D pose guide with hand-drawn key poses and cel shading. Alternatives include licensed motion capture, line-art in-betweening or reference-guided redraws. Document asset rights and what required manual correction. No paid API, cloud or deployment without explicit approval.
3. Check the silhouette, weight shift, planted foot, wrist and blade grip, eye line, impact and recovery at normal speed and frame by frame. Record unintended sliding, changing proportions and occlusion failures. Keep camera movement separate from character interpolation.
4. Save a dated research entry with source revision, inputs, tool versions, commands, hardware, exported media, timecodes, raw timings, manual effort, rejected takes and unknowns. Keep trusted originals intact. Update the handoff and research pointer only. Leave the product selection empty.
5. Show the user the comparison. Ask which defects still block acceptance. A better short test permits further research. It cannot automatically unblock implementation.

## Decision before resuming

The proposed final demonstration is a coherent 30–60 second original sequence combining dialogue and lip sync, varied camera angles, emotional acting, consistent characters, physical contact and a convincing fight. Show a second run or changed shot that reuses the assets. Record artist and engineering time, failures, repair work, compute cost per accepted minute and commercial restrictions. Distinguish estimates from measurements. The user has not set numeric cost or quality thresholds.

Keep the pause until the user accepts the result and explicitly directs resumption. Record the accepted revision, date, evidence and instruction in the handoff and PROJECT_STATE.json. Set quality_review.decision to accepted, populate approval_record, set implementation_paused to false, update stage and select one agreed roadmap task. Recheck the engine choice before treating BEAT01 as the default. Leave unrelated tasks unchanged.
