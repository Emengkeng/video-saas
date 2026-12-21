# Story Bible

The approved series revision is the Story Bible. Go owns the immutable tenant-scoped document. Its title, cast, locations and continuity notes are shared across episodes. A production pins the complete revision, script and ordered scenes. Changing the cast creates a child revision and leaves existing approvals, quotes and exports alone. Never resolve a shot against the newest series by title.

The browser proposes editable roles before saving. P08–P10 use local text rules and drawn portrait controls without provider calls. Go validates the result, resolves references and builds provider inputs. A planning request receives the cast, locations, notes and script. A picture or clip receives only the selected cast, location, continuity notes and scene direction. Speech receives the approved line and mapped voice. Keep private operational data outside prompts. Portraits supply written appearance cues, not a biometric identity lock.

[P11–P13](../../contracts/WORLD.md) add optional series defaults, local exceptions, relationship edges and versioned definitions. Shot placements connect the selected objects, outfits and variants to the current cast. Go checks all links before submission and when reading a completed board. Visual prompts derive from a copy of the selected character profile. No scene can change the saved portrait. Copying a location or object to another series creates a new local ID. Per-scene custody records are explicit. The [story order review](../../contracts/TIMELINE.md) projects last known custody and character knowledge within a chapter. Repairs need a creator decision. The separate digitalActors collection holds team permissions and immutable illustrated designs. A role stores the actor ID and matching portrait.

## Extension points

| Batch | Records and invariants |
| --- | --- |
| 1 | Series revision, local character IDs, roles, editable appearance and voice aliases. Copy a character into another story as an independent snapshot. |
| 2 (implemented) | Add world and style defaults with per-location overrides. Link relationships by IDs. Track appearance variants separately from identities. Version reusable locations, props and clothing. |
| 3 (implemented) | Record events by story day separately from screen order. Project ownership and knowledge at each scene. Surface conflicts as proposed edits. Separate actor licenses from role histories. |
| 4 (implemented) | Reuse the same revision and approval operations for guided and automatic flows. Exercise recovery and price changes across chapters. |
| 5 | Compare paid results against approved references. Validate rights, costs, billing and release controls before launch. |

Batch 5 remains open. The guided preview stays in browser memory until the creator accepts the cast and locations. The saved storyboard still requires separate approval. Keep additions optional until migrations exist. Validate every link within its tenant and revision. A new provider must honor the same approved context and credit controls. Redis transports job references only.
