# Frontend design workflow

Start with the [creator walkthrough](CREATOR.md) for Home and Studio. A first-time creator should be able to draft scenes using everyday language. A director should recognize the current shot, see what will change and understand what it costs before committing.

Apply this standard to every user-facing change, including account, admin, mobile, errors and copy. It adapts the **Unvibe** build and audit methods in Koladele Olaitan’s *AI Design Kit* (@publikphigor, revision 13 December 2026). Everything required is here. The PDF, chat history and marketplace accounts are optional.

Respect the user’s brief and the selected task. Record a requested stylistic exception against its specific element. Preserve accessibility, tenant boundaries, accurate prices and permission checks throughout. Keep unrelated legacy cleanup out of the change.

## Build a screen

1. **Write the brief first.** Name the role, entry point, user goal, next action, exit and one observable definition of quality. For example, a returning director can find a saved shot and check the episode cost without losing the selected scene.
2. **Map the journey.** Sketch the shortest path from entry to confirmation and recovery. Write actual labels and realistic content before choosing components. Give each region one purpose. Identify the server record behind every amount, status and permission. Remove duplicate decisions.
3. **Choose evidence.** Read the [reference board](REFERENCES.md). Prefer supplied references for the requested surface. Otherwise select the closest entry and document one pattern to borrow and one to omit. For a genuinely new surface, compare three distinct layouts in a short sketch or table and choose the strongest against the brief. Reuse settled choices for small changes.
4. **Sketch both widths.** Decide what receives attention first, what collapses, and how a user returns. Include the most consequential failure state. Capture the existing screen before modifying it. Use a written layout delta for a small fix.
5. **Build within the existing app.** Check React routes, Layout or AdminLayout, contexts, shared components and the theme injector. Use the [studio defaults](#studio-defaults) for new work. Implement the main path, boundary states and recovery together. Keep the existing route and session behavior where applicable.
6. **Run the audit below.** Fix in-scope findings and repeat affected checks. Attach the [evidence record](EVIDENCE.md) to the task or review. A passing build alone leaves visual acceptance open.

## Studio defaults

Let the film supply imagery and atmosphere. Keep editing surfaces calm enough to judge color. A library needs comparable thumbnails, an account page needs readable forms and a billing history needs aligned amounts. Give each its own structure. On a public page lead with an actual authorized film or a real workflow. Avoid invented testimonials, unsupported durations and generic feature grids.

- Use a single focal point and one dominant action per decision. Reserve the accent for that action. Use neutral headings, recognizable controls and sentence case. Name the result of a click. Distinguish “Review quote” from “Approve render for 12 credits” using the current server amount.
- Omit decorative badge strings, tiny uppercase headings, ornamental numbering, thick side stripes, gratuitous dividers, gradients, glow, glass panels and repeated floating cards. Scene numbers, timeline ticks and ledger rules convey information. Keep them. Use Lucide consistently. Avoid emoji and generic AI sparkle decoration.
- Use a shared 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160px spacing scale and 4, 8, 12px corners. Group related controls more tightly than adjacent sections. Start with 16px phone gutters, 65ch prose and a 1440px content limit. Let the stage use available space. Reserve media dimensions and protect framing with contain for review. Crop only replaceable thumbnails.
- Use a purposeful typeface. Proposed studio choice **Source Sans 3** for readable dialogue and distinct controls, with tabular digits for time and costs. Verify license, glyphs and load behavior before adopting. Self-host approved files, swap on load and preload only critical faces. Use at most two families and two weights per view. Start at 1rem body with 1.5 line height, 0.875rem secondary, 0.75rem minimum, 1.25/1.5/2rem headings with 1.15 line height. Avoid defaulting to generic template fonts. Existing Inter in the shell is inherited. Scope any migration separately.
- In `apps/saas/frontend/src/styles/index.css` reuse Tailwind theme values through semantic variables. Inspect `components/BrandingThemeInjector.tsx` for tenant overrides. Verify actual computed colors after branding. Preserve existing light and dark support where present. Define each theme intentionally. Avoid component-local hex values and global resets for a single route.

### Proposed dark studio tokens

Calculated sRGB ratios for opaque pairs. The columns are the background tokens. These values describe the proposal only.

| Foreground | Base #0f172a | Surface #1e293b | Raised #334155 |
| --- | ---: | ---: | ---: |
| Text #f8fafc | 17.06 | 13.98 | 9.90 |
| Secondary #cbd5e1 | 12.02 | 9.85 | 6.97 |
| Control edge #94a3b8 | 6.96 | 5.71 | 4.04 |
| Action #7dd3fc | 10.71 | 8.77 | 6.21 |
| Error #fda4af | 9.44 | 7.74 | 5.48 |

Use base ink on the action fill (10.71 to 1). Keep edge color for geometry. Use a separated focus outline with contrasting inner and outer edges. Put controls on solid surfaces over unpredictable video.

### Interaction contract

- Mark the current destination, supply a way back and distinguish navigation links from actions. Support keyboard, visible focus, pointer and touch. Provide alternatives for timeline drag and hover. Keep phone hit areas at least 44 × 44 CSS pixels.
- Specify default, hover, pressed, focus-visible, disabled and pending states. Explain unavailable actions. Keep labels visible, choose input types and autocomplete, validate next to the field, retain entered data and prevent repeat submissions. Announce consequential status changes without reading out every frame. Restore focus after dialogs.
- Design first use, loading, empty results, success, partial data, stale revision, denied access, lost connection, retry and cancellation where applicable. Keep protected content out of denied states. Confirm loss and paid actions explicitly. Show the last verified status during uncertainty. Never imply that retrying is free without evidence.
- Ease changes using opacity and transforms within 16px, 150–250ms for controls and 250–400ms for reveals. Keep input responsive. Remove decorative movement under reduced motion. Playback is user controlled. Avoid automatic looping previews.

## Audit a screen

For review-only work, report findings in order of impact and stop before edits. For implementation, repair and recheck the selected scope.

1. Inspect markup, CSS and reusable components. Search for gradients, accent overuse, generic copy, uppercase labels, unnecessary rules, arbitrary spacing, missing image sizes, infinite animations, broad transitions and suppressed outlines. Evaluate each hit in context.
2. Compute every rendered foreground/background ratio, including interactive states, overlays and branded variants. Use (lighter relative luminance + 0.05) / (darker + 0.05). Require 4.5 to 1 for normal text, 3 to 1 for large text (24px or 18.67px bold) and 3 to 1 for necessary control boundaries and focus indicators. Pair color with words or symbols.
3. Render at 390px and 1440px, inspect the layout between them and check 200% zoom. Verify the first thing visible at thumbnail scale serves the brief. Test keyboard order, escape, focus return, touch, reduced motion and long labels. Confine necessary horizontal movement to the timeline. Check loading shifts, missing imagery and edge states, including 404 and footer when affected.
4. Walk the complete task using realistic fixtures, including failure and recovery. Capture evidence and report each issue as **location → violated rule → user impact → specific fix → retest**. Flag unavailable checks explicitly.

## Promotional assets

For a requested flyer, carousel or thumbnail, use the kit’s separate art direction flow. Start from supplied inspiration or present three visual directions. Plan the hook, slide sequence, crop and editable copy. Show the storyboard for approval before final export. Keep interactive UI text in the DOM. This workflow grants no authorization to use paid tools, upload customer media or publish.
