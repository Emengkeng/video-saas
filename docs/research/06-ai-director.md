# From story to deterministic shots

Use an LLM for narrative choices and a compiler for geometry, clocks and state. Provide only the current story bible, approved IDs, supported verbs, current location, active obligations, available props and a budget of seconds. The proof starts at authored structured instructions and uses no paid inference.

1. Outline acts and scenes with goals, reversals and required end state. Cast by stable ID, role, outfit, voice and capability. Retrieve prior facts separately from what each character believes. A narrator may know more than a character.
2. Draft lines with speaker, intent, emotion, emphasis, pace and allowable pauses. Generate scratch speech, approve takes and obtain word or phonetic times. If a line overruns, extend the shot within limits or revise the line. Do not silently accelerate it.
3. Plan beats against line IDs and contact markers. Generate a wide establishing shot, preserve screen direction, use reaction shots during pauses and keep both hands visible for exchanges. Choose cuts from dialogue and event boundaries. Reject occluded faces or crossing the action axis without a neutral reset.
4. Validate closed JSON types, finite values, IDs, ranges, maximum actors, total duration, rights, state prerequisites and channel conflicts. Resolve names against a catalogue. An unsupported action returns a structured error with available alternatives. Never execute model output as code.
5. Compile a dependency graph. Freeze accepted events and entry/exit snapshots in narrative order. Render independent shots in any order after state resolution. The final mux follows the edit list.
6. Run cheap checks on bounding boxes, feet, grip distance, mouth activity, audio duration, frame counts, unintended duplicates and state deltas. Review low-resolution keyframes and motion strips. A vision model can rank candidates, with human approval for identity, humor and emotional performance.
7. Try local changes first, such as wider crop, shifted root, extended pause or alternate grip. Cap automatic attempts at two per shot for the pilot. Escalate unresolved issues with the failed constraint and preview. Change a take locally unless its duration changes downstream cues.

Example production input fragment, distinct from the intentionally smaller demo format.

~~~json
{"scene":"s2","entry":"state-014","cast":["tess","kai"],"beats":[
 {"id":"l8","actor":"tess","verb":"speak","take":"take-17","affect":"reassuring"},
 {"id":"h1","actor":"tess","verb":"give","partner":"kai","item":"lamp-1","when":{"after":"l8","samples":4800}}
],"camera":{"rule":"keep_both_hands_visible"},"exit":{"lamp-1.owner":"kai"}}
~~~

The demo compiler checks line overlap and incoming lantern owner, emits .char tracks and associates audio cues. It trusts locally authored action strings. Production requires the stricter typed representation above. Compare frame hashes on the same pinned build. Across architectures allow measured image tolerance and compare events exactly. A matching ending pose cannot prove the intervening action is valid.
