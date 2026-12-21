# Casting and Story Bible

Use the existing [series API](STORYBOARDS.md). Every successful POST /api/series stores a new approved reference snapshot with [bibleVersion 2](WORLD.md). The parent must exist in the active workspace. Legacy snapshots without these fields remain valid. Read an exact version through GET /api/series/{id}. The series index contains summaries. The picker loads the selected story with the current workspace header and copies a profile into the target slot, keeping its local ID. Editing a copied character leaves the source unchanged.

A revision accepts optional notes (up to 2,000 UTF-8 bytes). Notes are shared with planning and visual tools. Keep private information out. This example shows a cast member and a crowd.

```json
{
  "title": "The Wedding",
  "approved": true,
  "bibleVersion": 2,
  "notes": "Rain continues until sunrise.",
  "cast": [
    {
      "id": "lead",
      "name": "Nía",
      "role": "main",
      "voice": "voice1",
      "description": "Carries a folded invitation.",
      "look": {
        "age": "adult", "skin": "umber", "hair": "coils",
        "color": "black", "outfit": "rose", "glasses": true
      }
    },
    {
      "id": "guests",
      "name": "Guests",
      "role": "crowd",
      "description": "Wedding guests under umbrellas"
    }
  ],
  "settings": [{"id": "garden", "description": "A hillside garden"}]
}
```

Each of the 1–50 cast entries may have role main, supporting, recurring, extra or crowd. A group counts once. It has no individual portrait or voice and cannot speak. Add a separate individual for a speaking guest. Other entries require a logical voice alias. Locations have no role, portrait or voice. When present, looks use the allowlists in [Go](../apps/saas/backend/internal/production/bible.go) and [the editor](../apps/saas/frontend/src/pages/studio/looks.ts). Startup extends the existing MongoDB validator in place. Existing indexes and documents stay intact.

## Suggestion limits

The free browser pass recognizes short speaker labels followed by a colon, including a full-width colon. It also uses English family and occupation words, collective nouns and common action phrases. It merges case-insensitive labels and ranks speakers, likely leads and repeated mentions. Multiple leads are editable. It does not infer ancestry, family relationships or physical traits. A pair of unnamed siblings may need two manually added entries. Word matches can mistake places for people. Review names before saving.

The scene draft assigns a recognized line to its speaker and uses matching cast names in prose, falling back to the lead. Review silent listeners, off-screen speech and pronouns manually. Each scene accepts one speaker. Keep the labels in the script consistent with edited names. The complete script is retained separately. Rebuilding from paragraphs replaces the edited scenes after confirmation.

A drawing is a guide. Only text cues reach the current planning, image and video adapters. Selecting a portrait does not generate a reference photograph or guarantee a match. Use [the pilot](../docs/implementation/ROADMAP.md) to evaluate identity across cuts. The library reuses saved revisions from the workspace index, not a licensed actor marketplace.

The [Actors tab](TIMELINE.md) saves team portraits independently of roles. Use My stories to copy the whole character instead.
