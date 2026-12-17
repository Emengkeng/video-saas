# Ordered implementation roadmap

**Paused.** These 99 assignments are preserved for later. Follow the [quality research plan](../research/quality/PLAN.md) until the user accepts the result and directs resumption.

Use [project state](../../PROJECT_STATE.json) for the selected ID and evidence. Each row is one assignment. Follow the listed order by default. Dependencies identify the evidence required for that task. They do not authorize running several tasks together.

The original animation IDs now verify integration at the end of each group. Earlier tasks use local fixtures. Live services, spending and deployment remain separate approvals. Quality and repair checks precede long renders.

See the [20 frontend tasks](FRONTEND.md) for screen ownership and execution order. For every user-facing task apply the [frontend workflow](../design/README.md) and [record evidence](../design/EVIDENCE.md) within the same task.

## Director input and compiler

| Task | Deliverable | Requires |
| --- | --- | --- |
| [A00](tasks/A00.md) | Adopt the local 2D animation pilot | none |
| [BEAT01](tasks/BEAT01.md) | Define the versioned beat schema | A00 |
| [BEAT02](tasks/BEAT02.md) | Resolve roles and supported actions | BEAT01 |
| [BEAT03](tasks/BEAT03.md) | Schedule concurrent action channels | BEAT02 |
| [BEAT04](tasks/BEAT04.md) | Compile trusted actions and replay them | BEAT03 |
| [BEAT05](tasks/BEAT05.md) | Commit ownership at the handoff marker | BEAT04 |
| [A01](tasks/A01.md) | Verify the typed two-scene pilot | BEAT05 |

## Existing application, credits and dispatch

| Task | Deliverable | Requires |
| --- | --- | --- |
| [T00](tasks/T00.md) | Reproduce the local baseline | A01 |
| [T01](tasks/T01.md) | Make payment grants recoverable | T00 |
| [T02A](tasks/T02A.md) | Define credit grants and ledger | T01 |
| [T02B](tasks/T02B.md) | Reserve production credits atomically | T02A |
| [T02C](tasks/T02C.md) | Settle and release reservations | T02B |
| [T02D](tasks/T02D.md) | Migrate existing balances safely | T02C |
| [T03](tasks/T03.md) | Add tenant-owned product records and quotes | T02D |
| [T04](tasks/T04.md) | Add private assets and validated cache | T03 |
| [T05](tasks/T05.md) | Wire an established durable queue with fake work | T04 |

## Private scene rendering

| Task | Deliverable | Requires |
| --- | --- | --- |
| [WORK01](tasks/WORK01.md) | Validate a leased scene request | T05 |
| [WORK02](tasks/WORK02.md) | Isolate one render attempt | WORK01 |
| [WORK03](tasks/WORK03.md) | Validate and publish a scene result | WORK02 |
| [T06](tasks/T06.md) | Exercise worker restart and cancellation | WORK03 |

## Story direction, performance and cinematography

| Task | Deliverable | Requires |
| --- | --- | --- |
| [PLAN01](tasks/PLAN01.md) | Break a brief into screenplay scenes | T06 |
| [PLAN02](tasks/PLAN02.md) | Cast performers and assign emotion | PLAN01 |
| [PLAN03](tasks/PLAN03.md) | Lock takes, pauses and mouth cues | PLAN02 |
| [PLAN04](tasks/PLAN04.md) | Choose actions and handle unsupported intent | PLAN03 |
| [CAM01](tasks/CAM01.md) | Plan coverage and screen direction | PLAN04 |
| [CAM02](tasks/CAM02.md) | Solve framing, tracking and zoom | CAM01 |
| [CAM03](tasks/CAM03.md) | Schedule transitions, depth and lighting | CAM02 |
| [PLAN05](tasks/PLAN05.md) | Validate model-generated plans offline | PLAN04 |
| [T07](tasks/T07.md) | Review one directed minute | CAM03, PLAN05 |

## Studio foundations and review screens

| Task | Deliverable | Requires |
| --- | --- | --- |
| [UI01](tasks/UI01.md) | Brand identity and visual direction | T07 |
| [UI02](tasks/UI02.md) | Shared design system and controls | UI01 |
| [UI03](tasks/UI03.md) | Public landing page | UI02 |
| [UI04](tasks/UI04.md) | Authentication and onboarding | UI03 |
| [UI05](tasks/UI05.md) | Project dashboard | UI04, T03 |
| [UI06](tasks/UI06.md) | Project and episode creation wizard | UI05 |
| [UI08](tasks/UI08.md) | Environment and asset library | UI06, T04 |
| [UI09](tasks/UI09.md) | Screenplay editor | UI08, PLAN01 |
| [UI10](tasks/UI10.md) | Storyboard workspace | UI09 |
| [UI11](tasks/UI11.md) | Movie preview and timeline | UI10 |
| [UI12](tasks/UI12.md) | AI director controls | UI11, PLAN05 |
| [UI16](tasks/UI16.md) | Billing and subscriptions | UI05, T02D |
| [UI17](tasks/UI17.md) | Settings and team management | UI05 |

## Review and paid job controls

| Task | Deliverable | Requires |
| --- | --- | --- |
| [T08](tasks/T08.md) | Integrate storyboard review and quote approval | UI12, UI16 |
| [T09](tasks/T09.md) | Finish paid render pause/resume and repair | T08 |
| [UI13](tasks/UI13.md) | Render progress and job controls | T09, UI16 |

## Series continuity

| Task | Deliverable | Requires |
| --- | --- | --- |
| [SHOW01](tasks/SHOW01.md) | Version the series bible | T09 |
| [SHOW02](tasks/SHOW02.md) | Carry world state between scenes | SHOW01 |
| [SHOW03](tasks/SHOW03.md) | Separate story facts from character knowledge | SHOW02 |
| [SHOW04](tasks/SHOW04.md) | Review cast changes and revoked assets | SHOW01 |
| [T10](tasks/T10.md) | Verify continuity over three episodes | SHOW03, SHOW04 |
| [UI15](tasks/UI15.md) | Series and episode management | T10, UI13 |

## Character generation and automatic rigging

| Task | Deliverable | Requires |
| --- | --- | --- |
| [ART01](tasks/ART01.md) | Define a reusable character specification | T10 |
| [ART02](tasks/ART02.md) | Generate a character from a template | ART01 |
| [ART03](tasks/ART03.md) | Import generated artwork and turnaround sheets | ART01 |
| [RIG01](tasks/RIG01.md) | Segment artwork into named layers | ART03 |
| [RIG02](tasks/RIG02.md) | Propose joints and bone hierarchy | RIG01 |
| [RIG03](tasks/RIG03.md) | Generate deformable meshes and skin weights | RIG02 |
| [RIG04](tasks/RIG04.md) | Adapt approved rigs to the renderer | RIG03, ART02 |
| [RIG05](tasks/RIG05.md) | Bind expressions and speech shapes | RIG04, PLAN03 |
| [RIG06](tasks/RIG06.md) | Bind outfits and secondary motion | RIG04 |
| [RIG07](tasks/RIG07.md) | Evaluate front and three-quarter views | RIG05, RIG06 |
| [RIG08](tasks/RIG08.md) | Retarget motion across body proportions | RIG04 |
| [RIG09](tasks/RIG09.md) | Check non-human template compatibility | RIG08 |
| [ART04](tasks/ART04.md) | Approve and publish a reusable character kit | RIG05, RIG06, RIG07, RIG09 |
| [UI07](tasks/UI07.md) | Reusable character library | ART04, UI15 |

## Procedural actions and world interactions

| Task | Deliverable | Requires |
| --- | --- | --- |
| [ACT01](tasks/ACT01.md) | Register reusable action contracts | T10 |
| [ACT02](tasks/ACT02.md) | Plan paths and body transitions | ACT01 |
| [ACT03](tasks/ACT03.md) | Compose expressions, gestures and movement | ACT01 |
| [ACT04](tasks/ACT04.md) | Detect timed contact and reactions | ACT01 |
| [ACT05](tasks/ACT05.md) | Synchronize two-person motions | ACT02, ACT03, ACT04 |
| [ACT06](tasks/ACT06.md) | Attach, transfer and release objects | ACT05 |
| [ACT07](tasks/ACT07.md) | Branch a choreographed reaction on contact | ACT04, ACT02 |
| [SET01](tasks/SET01.md) | Build layered sets and functional props | T10 |
| [SET02](tasks/SET02.md) | Drive the door from an interaction | SET01, ACT05 |
| [SET03](tasks/SET03.md) | Compose the drinking sequence | SET02, ACT06 |
| [ACT08](tasks/ACT08.md) | Recover interrupted action sequences | SET03, ACT07 |
| [T11](tasks/T11.md) | Verify one reusable show kit | ART04, ACT08 |

## Quality checks and targeted repairs

| Task | Deliverable | Requires |
| --- | --- | --- |
| [QA01](tasks/QA01.md) | Detect motion and ownership defects | T11 |
| [QA02](tasks/QA02.md) | Detect framing and identity defects | T11 |
| [QA03](tasks/QA03.md) | Check audio, subtitle and mouth timing | T11 |
| [T13A](tasks/T13A.md) | Produce an actionable review report | QA01, QA02, QA03 |
| [EDIT01](tasks/EDIT01.md) | Trace dependencies after an edit | T13A |
| [EDIT02](tasks/EDIT02.md) | Render replacements under editorial locks | EDIT01 |
| [T13B](tasks/T13B.md) | Verify selective repair against a full rebuild | EDIT02 |
| [UI14](tasks/UI14.md) | Scene correction and regeneration | T13B, UI13, UI15 |

## Assembly and progressive duration tests

| Task | Deliverable | Requires |
| --- | --- | --- |
| [CUT01](tasks/CUT01.md) | Normalize a timed edit manifest | T13B |
| [CUT02](tasks/CUT02.md) | Checkpoint bounded assembly | CUT01 |
| [RUN05](tasks/RUN05.md) | Validate five minutes of varied scenes | CUT02 |
| [RUN15](tasks/RUN15.md) | Validate fifteen minutes and restart | RUN05 |
| [RUN30](tasks/RUN30.md) | Validate thirty minutes and a mid-episode retake | RUN15 |
| [T12](tasks/T12.md) | Validate the fifty-minute production target | RUN30 |

## Cost and release readiness

| Task | Deliverable | Requires |
| --- | --- | --- |
| [COST01](tasks/COST01.md) | Measure rendering throughput and cache savings | T12 |
| [COST02](tasks/COST02.md) | Calculate cost per accepted minute | COST01 |
| [T13C](tasks/T13C.md) | Publish reproducible production economics | COST02 |
| [T14](tasks/T14.md) | Harden operations and prepare deployment | T13C |
| [UI18](tasks/UI18.md) | Production admin dashboard | T14, UI02 |
| [UI19](tasks/UI19.md) | Responsive and accessibility regression review | UI03, UI07, UI14, UI17, UI18 |
| [UI20](tasks/UI20.md) | End-to-end visual and usability audit | UI19 |
| [T15](tasks/T15.md) | Run a measured paid beta and set allowances | T14, UI20 |
