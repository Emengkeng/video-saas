# Screen review record

Copy into the selected task or review. Fill before and after sections at the indicated time. Link only sanitized fixtures and captures. For each check use pass, fail, blocked or inapplicable with a reason. Keep required blocked checks open.

## Before editing

- Task, route, role, tenant fixture and revision
- One-sentence quality target and primary action
- Entry, decision, exit, failure and recovery
- Reference link, adopted pattern and deliberate differences
- Desktop and phone sketch or small change description
- Existing components, token choices, type rationale and exceptions

## Before closing

| Evidence | Actual result or artifact |
| --- | --- |
| Before and after at 390 and 1440 CSS px, browser, theme and fixture | |
| Intermediate width, 200% zoom, long title, two and 200 items for lists | |
| Full keyboard path, focus return, touch targets, reduced motion | |
| Computed foreground, background, state, ratio and threshold for each pair | |
| Main path, loading, empty, error, recovery, permissions and stale data | |
| Component and browser checks with commands, executed counts and failures | |
| Finding, location, rule, impact, fix and retest | |
| Remaining limitations and decision against the quality target | |

Use the adopted frontend’s package scripts from `apps/saas/frontend`. Run `npm run lint`, `npm test`, `npm run build` and the relevant `npx --no-install playwright test` cases with isolated test data. Inspect the Playwright config and service prerequisites first. Record missing browser binaries or unavailable services. Screenshots cannot establish backend authorization, payment correctness or keyboard behavior.
