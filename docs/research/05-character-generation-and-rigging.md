# Reusing an illustrated cast

**Generate once and reuse after approval is feasible for a bounded style.** The film proves reuse of two existing skins. It does not establish automatic rigging of arbitrary generated art. A flat image contains no reliable evidence of the hidden side of a sleeve, hand or face.

## Two routes

**Pilot.** Use a signed parametric base with skin palette, proportion ranges, SVG paths, eye and mouth swaps, hair chain, outfit IDs and hand poses. Generate data against a schema. Compile data into trusted templates internally. Avoid user JavaScript. Normalize measurements in head units. Use a profile with near/far limb ordering. Mirror only symmetric designs. Preserve asymmetric text, scars, jewelry and handedness as separate variants.

**Higher fidelity.** Commission or generate a same-scale neutral turnaround with front, left, right and three-quarter poses, clear limb gaps, expression strip and palette. Require layered art where possible. Segment masks, split occlusions, reconstruct hidden overlaps, name slots and match landmarks across views. Reject merged hands and missing joints. Store image hash, provider terms, provenance and approval for every layer. Rigby2D findParts and autoRig are candidates for layered input. AnimatedDrawings uses a separate detector, mask and pose workflow. Neither demonstrated a complete arbitrary-art-to-CharAI converter.

| Stage | Implementation and acceptance |
|---|---|
| Bones | Place root, hips, spine, shoulders, elbows, wrists, knees, ankles, eyes and mouth. Use alpha overlap and parent direction priors. Verify reach, left/right identity and bend direction |
| Mesh | Triangulate silhouette and add density at bends. Keep rigid face and props rigid. Fit normalized weights with joint-local falloff. Render extreme poses to detect holes, foldovers and tears |
| Expressions | Separate brow, lid, pupil, cheek and mouth. Map Rhubarb A–H and X to a smaller reusable set. Reserve neutral rest, bilabial closure, rounded and open vowels. Review pronunciation per language |
| Retarget | Map semantic bones, normalize lengths, recompute stride and contact targets, then solve again. Bake hand contacts per participant pair, not per costume |
| Wardrobe | Bind outfit slots to the same bone IDs. Give long coats and hair secondary controls and occlusion masks. Increase clearance where silhouette changes |
| Views | Register independent view rigs at common pivots. Switch during turn clips or cuts. Do not stretch the profile into a frontal pose |
| Species | Separate biped, quadruped, bird and custom templates with different support phases, joints and affordances. Reject unsupported verbs rather than forcing human hands |
| World | Split background plates by parallax depth. Author ground curves, entrances, occluders, seat heights, hinged doors, prop handles, neutral and damaged states. Store light and weather variants |

A show package freezes rig version, approved renders, scale, voice, costume, canonical colors, compatible actions and rights. Build reusable locomotion, idle, conversation and touch libraries first. Run a matrix of heights, mirrored directions, masks, mouth shapes, carried objects and pair combinations. Review contact sheets before releasing a revision. Retain old versions so later improvements do not change released episodes. New costumes, species and angles may require manual art direction. No automatic success rate was measured.
