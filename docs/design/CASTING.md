# Casting review · Batch 1

From Home, paste a script with a separate speaker label for each line. Check the suggested cast in New story. Choose a portrait, customize the appearance or copy a saved character under My stories. Select Use this look to keep changes. Escape cancels. Review the group and individual roles before continuing.

![Character library in Studio](casting/portraits1440.png)

| Screen | Desktop | Phone |
| --- | --- | --- |
| Previous editor | [1440](creator/quick1440.png) | [390](creator/quick390.png) |
| Portrait picker | [1440](casting/portraits1440.png) | [390](casting/portraits390.png) |
| Custom character | [1440](casting/custom1440.png) | [390](casting/custom390.png) |

## Evidence

Chromium 143 with a fictional workspace and local artwork. The editor reuses the creator palette, visible labels and native dialog. See [the design brief](REFERENCES.md) and [casting limitations](../../contracts/CASTING.md).

- Browser checks passed for 320, 390, 720 and 1440 pixel picker widths, Escape and focus return, accent marks, saved look fields, a group without a voice, failed import recovery and a rescan preserving edits.
- The first phone review exposed buttons wrapping mid-word. The remove button width rule reached inside the dialog. Scoping it to direct children restored readable labels and a full portrait grid. The first preset generator repeated combinations. Revised it and verified 64 distinct profiles.
- Studio tests cover light and dark screens, keyboard purchase cancellation, stale data and permission loss. The picker screenshots use dark mode. Picker contrast across all states, 200% zoom, physical phones, screen readers and research with first-time creators still need human review.
- Artwork previews communicate written appearance choices. Live footage, realistic family resemblance and identity across episodes are outside these checks.
