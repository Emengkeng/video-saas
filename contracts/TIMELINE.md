# Story order and actors

Use **Story time** in an editable scene. Give the present a later story day than a flashback. Add what a person learns or uses and pick the same fact wording again. Open **Story order** to review the chapter. A missing fact can be marked as learned here, or the creator can add it in an earlier scene. For an object that changed hands, confirm the change or restore its previous holder when present. Saving a revision preserves earlier approvals. Review is free.

## Scene data

Optional fields on each manual shot work with existing v2 snapshots. A scene on the fourth day might contain this fragment.

```json
{
  "day": 4,
  "events": [{"person":"eli","kind":"use","fact":"The gate opens at dusk"}],
  "placements": [{"item":"lamp","actor":"eli"}],
  "transfers": [{"item":"lamp","from":"mira"}]
}
```

- Screen order controls playback and dialogue. Day numbers are relative to the story. The editor accepts 1–999999. An omitted or zero value in storage means day 1. Ties follow screen order, then event order. Go validates up to 50 events per scene, each naming a present individual, learn or use and a nonblank fact up to 240 UTF-8 bytes. The existing 256 KiB request limit applies.
- Studio compares facts per character after trimming, Unicode normalization and lowercasing. A use never teaches the fact. The readout shows knowledge after the scene for people present. There is no automatic dialogue analysis, translation, forgetting or shared knowledge between relatives.
- Object tracking carries the last explicit assignment across gaps. Omission leaves custody unchanged and keeps the object off the generated shot. An empty holder means unattended. Confirmations reference an explicitly placed prop and its earlier holder (empty for unattended). A different source triggers review again. Changing the destination clears confirmation in the editor.
- The browser projects these events from the current chapter. Warnings are advisory. Go validates links before submission and after the storyboard worker. The timeline adds no facts to generation prompts. Existing scene text and global notes remain the creator’s responsibility. No cross-episode inference or checks against generated footage.

## Workspace actor library

Open a portrait, choose or customize the design, then open **Actors**. Saving is immediate and independent of story approval. Casting keeps the destination role, voice and description. Review any old description for contradictions. Changing the portrait detaches the role from the saved actor.

POST /api/series/actors accepts name (120 UTF-8 bytes), look (the [complete portrait](CASTING.md)), rights (original or licensed), consent (true) and a short reference (240 bytes, required for licensed use). Supply a team-safe agreement reference only. Go records the authenticated member and UTC creation time in digitalActors. GET /api/series/actors lists up to 20 records from the active workspace, newest IDs first. Pass next as the before parameter to continue. Both routes require authenticated workspace membership.

A series cast entry can include actor with its immutable actor ID and matching look. Go rejects foreign actors, altered portraits, locations and crowd links. Only appearance cues reach visual prompts. The agreement reference stays in the actor library. A record documents the member’s assertion. Source verification, expiry, revocation, real-person media uploads and face matching are outside this implementation. Check permissions before commercial use.
