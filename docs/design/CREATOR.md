# Story-first studio · 21 December 2026

Home serves someone who has a story and may never have edited a film. The first action is writing. A starter fills the editor and leaves the text open for changes. The studio offers editable scenes before any purchase. Model names, deployment settings, voice identifiers and technical scores stay outside the creator interface.

![Home on a desktop](creator/home1440.png)

| Screen | Desktop | Phone |
| --- | --- | --- |
| Previous dashboard at eb1b30d | [1440](creator/before1440.png) | [390](creator/before390.png) |
| Home | [1440](creator/home1440.png) | [390](creator/home390.png) |
| New story or edit | [1440](creator/quick1440.png) | [390](creator/quick390.png) |
| Scene review | [1440](creator/stage1440.png) | [390](creator/stage390.png) |
| Make movie | [1440](creator/assembly1440.png) | [390](creator/assembly390.png) |

The [practice price check](creator/quote1440.png) shows the expected charge and the largest possible reservation. The earlier P05 and P06–07 captures document previous layouts. Chromium fixtures use fictional workspaces, local artwork and simulated prices. The supplied reference stays private.

## Design decisions

The [reference study](REFERENCES.md) informed the left navigation, restrained violet highlight, near-black background and centered editor. The narrow layout replaces the sidebar with a keyboard-accessible menu and stacks story starters. Creator colors are scoped to Home and Studio. The light theme and custom workspace logo remain available. A separate return path leads to saved scenes and finished movies.

Keep defaults editable. Describe characters and locations only when useful. Voice and model selection are automatic. Free scene splitting preserves the supplied action text and requires human review. It does not write dialogue or infer the cast. The scene editor exposes timing and camera choices on demand. Keep rights, charges and practice mode explicit.

## Checks

- Chromium 143 passed all five cases in e2e/studio.spec.ts. The phone test enters accented names and paragraphs without requesting a quote. Other cases cover keyboard focus return, confirmation, download, revision, stale state, permission loss and a 200-item list.
- The studio checks sample visible controls at 320, 390, 720, 768, 960 and 1440 CSS pixels across the suite. A 41-pixel label was widened to meet the 44-pixel target. Text and control checks use 4.5 and 3 as minimum contrast ratios respectively. The home test checks horizontal overflow at 320, 390 and 1440. These checks do not cover every gradient, focus state or assistive technology.
- The Go-backed browser simulation exercised a renamed character, approval, charging test credits, speech, matching mouth movements, movie assembly and downloads. Three draft unit tests cover Unicode splitting, blank lines and stable references. See the [handoff](../implementation/HANDOFF.md) for command results.
- Real phones, physical 200% zoom, screen readers, live media quality and usability sessions with new creators remain unverified. Live quality checks remain open under P19.
