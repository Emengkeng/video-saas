# Actions as executable contracts

A verb expands to a timed plan. Each action declares actor roles, spatial targets, prerequisites, occupied channels, duration or timing limits, contact markers, interruption windows, state changes, recovery and rig requirements. Store animation curves with a normalized contact phase so that changes to stride or height do not change the narrative event.

| Intent | Current CharAI implementation | Compiler responsibility |
|---|---|---|
| walk_to, run_to | walk, run, speed, gait | Resolve mark, floor and path. Reject blocked intervals |
| look_at, smile, cry | look, face, cry action | Resolve target, prioritize speech mouth over mood |
| sit, stand | sit on seat, standup | Reserve chair, check hip height, free seat |
| speak | say with track | Lock take and mouth layer to samples |
| hug, handshake | paired keys and partner targets | Reserve both actors, approach from free side, check actual contact |
| pick_up, drop | pickup, hold, drop and putdown | Lock grip and item, persist settled location |
| open_door | knock only in E | Add hinged fixture, latch and clearance. animeStudio has fixture clips |
| attack, block, dodge | punchblock, punchfall and stepback | Choose outcome, author missing evasions, gate on contact |
| fall, recover | tripfall, getup | Reserve landing space and compatible starting pose |

## Compile in a fixed order

1. Resolve IDs and supported actions against the pinned show. Fill missing steps from a small recipe graph. Use reachable marks on a line for profiles. For rooms with depth use explicit walkable bands and a navigation graph with reserved time intervals.
2. Solve dependencies from the desired contact time backwards. Arrival time includes travel, turn and anticipation. If late, extend the shot, reblock or return a conflict. A hand cannot hold a cup and shake simultaneously unless a free alternative grip exists.
3. Reserve root, legs, upper body, each hand, eyes, brows and mouth separately. Exclusive clips blend over explicit entry windows. Additive breathing and gaze have bounded weights. Plant feet through contact. Speech owns jaw and visemes. Idle never preempts a pair.
4. Sample target points in world space, then solve local limbs with length bounds. Clamp tiny errors. If reach exceeds bounds, move the root and retry. A game-like reactive mode can sweep circles or capsules between adjacent fixed ticks, check overlap and blocking windows, emit one contact ID and choose a corresponding reaction. Store the outcome before rendering. Our film uses authored contact.
5. Commit item ownership once at a shared marker. Other hands can touch. A grip is a transform, not a second item. Abort before commit by unwinding reservations. After commit compensate explicitly or resume from a snapshot. Scrubbing must never write business state.

**Example — drink from a cup.** Require reachability, a clear door and an available hand. Approach latch, attach hand, rotate fixture, detach and advance. Reserve cup. Solve grip, lift to a mouth landmark, rotate around its rim, pause, reduce fill, return upright, align base with an unoccupied table socket, release and verify support. This needs calibrated rim, handle, mouth and surface offsets, liquid variants and door artwork. Combining primitives saves curves, but a new type of interaction still needs semantics and testing.

**Replay and editing.** Store integer sample time at 48 kHz, stable event IDs, seed, content hashes, ordered input state and compiler version. At 24/30/60 fps use 2000/1600/800 samples per frame. Evaluate fixed ticks independently of wall time. Snapshot velocities, attachments, constraints and active tracks for stateful solvers. Recompile from the first changed beat until output state and timing converge. Preserve manual overrides as constraints. Reject loops without a duration bound.
