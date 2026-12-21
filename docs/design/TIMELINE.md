# Story order and actor review

A creator working on Borrowed Light can catch a secret revealed too early, decide whether to keep a handoff and reuse a portrait. See the [design brief](REFERENCES.md) and [data contract](../../contracts/TIMELINE.md).

| Chromium, fictional team, dark theme | Desktop | Phone |
| --- | --- | --- |
| Previous scene editor | [1440](world/choices1440.png) | [390](world/choices390.png) |
| Story order | [1440](timeline/review1440.png) | [390](timeline/review390.png) |
| Actor picker | [1440](timeline/actors1440.png) | [390](timeline/actors390.png) |

The studio uses the existing type, spacing and violet focus controls. The picker wraps into two rows on phones. Actors with the same name show different portraits and permission records. Closing the picker leaves the role alone. Saving an actor commits to the workspace immediately. Failures offer a list refresh before retrying.

The first review run at 320px hid the result with optional labels. Keep story day and review status visible and allow wrapping. A duplicate readout over the empty preview was removed. The editor check uses 320, 390, 768 and 1440px, sampling 44px targets, 4.5 to 1 foreground contrast and 3 to 1 control borders. The actor captures come from the isolated Go simulation. See [test results](../implementation/HANDOFF.md).

Open checks include physical phone and keyboard use, 200% zoom, screen reader announcements, long lists, failure recovery on actor saves, other brand palettes and live generated footage.
