# Story world and scene choices

Open **New story**. Story world sets a default place, period, language, cultural details and one of seven visual styles. Leave any field blank. Use **Location details and exceptions** for a second country, an interior or a flashback. Each nonblank local field wins independently. A location never sets ethnicity. Language is scene guidance. Dialogue and voice assignments stay under creator control.

**Relationships** connects two individuals. For adoption, select the adoptive parent first and the child second. Twins use two separate cast entries. Use **Alternate looks** for the same person at another age or in disguise. Outfits and objects are reusable within the revision. **Reuse from another story** copies world defaults, locations, props and outfits into independent entries. Copy world defaults separately if a copied location depends on them. Save the story to freeze these details.

In the scene editor choose the location and present cast in **Scene details**. Under **Looks and objects**, select an alternate appearance, outfit or holder. A prop can be absent, visible on its own or held by someone in the scene. Copy choices from the previous scene to carry matching details forward. Reassigning a prop in one scene leaves the previous scene intact. To change a saved definition, edit the story and save a child revision.

## Wire format

The existing [series API](STORYBOARDS.md) accepts the following extra properties. New saves return bibleVersion 2. Version 1 and unversioned records remain readable. The MongoDB startup validator accepts both versions and keeps the existing tenant index. Each revision stores definitions. Each shot stores its choices. The worker preserves those choices in the returned board and Go validates them again. The credit and permission model is unchanged.

Example additions to a series with cast IDs mira and eli follow.

```json
{
  "world": {"place":"Buea","period":"2026","style":"Anime","language":"English","culture":"Market day"},
  "settings": [
    {"id":"home","description":"Family courtyard"},
    {"id":"school","description":"A classroom","world":{"place":"Osaka","period":"1998","language":"Japanese","culture":"Graduation day"}}
  ],
  "relationships":[{"from":"mira","kind":"twin","to":"eli"}],
  "pieces":[
    {"id":"young","kind":"variant","character":"mira","age":"child","name":"School days"},
    {"id":"coat","kind":"outfit","name":"Blue jacket"},
    {"id":"key","kind":"prop","name":"Key","description":"Brass with a red ribbon"}
  ]
}
```

For a scene in which both people appear, an example shot field is shown below.

```json
{"placements":[{"item":"young","actor":"mira"},{"item":"coat","actor":"mira"},{"item":"key","actor":"eli"}]}
```

- Omit actor for an unattended prop. The same item can occur only once per scene. One alternate look and one outfit can apply to each present character. An alternate look belongs to one person. It keeps their ID and voice. An explicit age or outfit overrides the corresponding structured portrait cue. Review custom prose for conflicts.
- At most 100 relationships and 100 pieces per revision. World text fields allow 400 UTF-8 bytes each. Piece names allow 120 bytes and descriptions 600. Request bodies retain the existing 256 KiB limit. The [Go definitions](../apps/saas/backend/internal/production/world.go) specify choices and validation.
- Relationship validation rejects self links, duplicate edges, missing individuals and ancestry cycles. It does not establish a complete genealogy. Identity, ownership and costumes are explicit scene choices. Automatic continuity checks and proposed corrections are scheduled for P14–P15.
- Planning receives the world, locations, relationships and inventory. Visual requests resolve the active place, visible people, relationships between them and selected items. They include the general story notes. Keep private and spoiler-sensitive details out of shared notes. No live model fidelity, accent or translation guarantee is implied.
