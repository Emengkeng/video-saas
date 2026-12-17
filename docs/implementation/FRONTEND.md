# Frontend implementation plan

The [roadmap](ROADMAP.md) sets the order. IDs identify screens and reviews. Work on one selected task at a time. The first frontend task follows the one-minute T07 pilot. All implementation, including UI01 and BEAT01, is paused for [quality research](../research/quality/PLAN.md).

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
| [UI13](tasks/UI13.md) | Render progress and job controls | T09, UI16 |
| [UI15](tasks/UI15.md) | Series and episode management | T10, UI13 |
| [UI07](tasks/UI07.md) | Reusable character library | ART04, UI15 |
| [UI14](tasks/UI14.md) | Scene correction and regeneration | T13B, UI13, UI15 |
| [UI18](tasks/UI18.md) | Production admin dashboard | T14, UI02 |
| [UI19](tasks/UI19.md) | Responsive and accessibility regression review | UI03, UI07, UI14, UI17, UI18 |
| [UI20](tasks/UI20.md) | End-to-end visual and usability audit | UI19 |

## Where the screens connect

- **First production.** UI01–UI06 establish the visual language and route into a saved draft. UI08–UI12 use supported assets and recorded plans for review. UI16 supplies balances. T08 integrates the quote and explicit approval. UI17 covers account and team settings.
- **Running a production.** T09 supplies job transitions. UI13 renders confirmed status. Keep uncertain and failed jobs distinct from completed exports.
- **Returning to a series.** UI15 builds on T10. UI07 follows ART04 so it can reference approved kits. Earlier storyboard fixtures can use the pilot cast.
- **Editing and operations.** UI14 uses T13B replacement evidence. UI18 uses T14 telemetry. UI19 and UI20 verify complete journeys before T15. Apply the same checks to any later change.

## Shared rules

Read the [workflow](../design/README.md), [references](../design/REFERENCES.md), [code map](CODE_MAP.md) and applicable [specifications](../specifications/) first. Use the [evidence record](../design/EVIDENCE.md) for each task. UI01 supplies design studies. Runtime and browser checks begin with implemented components. Mobile, keyboard and error recovery belong in every screen.

Inspect the actual API, permissions and data model. If a required endpoint is missing, document its contract and the smallest prerequisite change in the handoff. Continue independent design or fixture tests. Keep integration open until verified. Never turn a fixture into a production fallback. Use test billing and sanitized local data. Live payments, paid services and deployment need separate authorization.
