# Ordered implementation roadmap

Current selection lives in PROJECT_STATE.json. Follow one task per turn. The first milestone establishes a typed local director before connecting the existing business application.

| Task | Deliverable | Requires |
| --- | --- | --- |
| [A00](tasks/A00.md) | Adopt the local 2D animation pilot | none |
| [A01](tasks/A01.md) | Validate typed director beats offline | A00 |
| [T00](tasks/T00.md) | Reproduce the local baseline | A01 |
| [T01](tasks/T01.md) | Make payment grants recoverable | T00 |
| [T02A](tasks/T02A.md) | Define credit grants and ledger | T01 |
| [T02B](tasks/T02B.md) | Reserve production credits atomically | T02A |
| [T02C](tasks/T02C.md) | Settle and release reservations | T02B |
| [T02D](tasks/T02D.md) | Migrate existing balances safely | T02C |
| [T03](tasks/T03.md) | Add tenant-owned product records and quotes | T02D |
| [T04](tasks/T04.md) | Add private assets and validated cache | T03 |
| [T05](tasks/T05.md) | Wire an established durable queue with fake work | T04 |
| [T06](tasks/T06.md) | Connect the private 2D worker | T05 |
| [T07](tasks/T07.md) | Plan and review shots from structured story intent | T06 |
| [T08](tasks/T08.md) | Expose storyboard and quote review UI | T07 |
| [T09](tasks/T09.md) | Finish paid render pause/resume and repair | T08 |
| [T10](tasks/T10.md) | Add recurring series identities | T09 |
| [T11](tasks/T11.md) | Build reusable show kits and action libraries | T10 |
| [T12](tasks/T12.md) | Validate progressively longer assembly | T11 |
| [T13A](tasks/T13A.md) | Add visual and audio quality checks | T12 |
| [T13B](tasks/T13B.md) | Support targeted shot regeneration | T13A |
| [T13C](tasks/T13C.md) | Measure cost and throughput per accepted minute | T13B |
| [T14](tasks/T14.md) | Harden operations and prepare deployment | T13C |
| [T15](tasks/T15.md) | Run a measured paid beta and set allowances | T14 |
