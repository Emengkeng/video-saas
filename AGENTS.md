# Working agreement

Read PROJECT_STATE.json and docs/START_HERE.md, then the handoff and selected roadmap item. The user resumed development on 20 December 2026 and chose existing production engines over the custom renderer. Previous animation quality was below target. Archived instructions do not govern current work.

Keep changes scoped to the requested task. Update state, handoff, changelog, contracts and tests with each change. Record what actually ran and any skipped or simulated checks. Run make install, make verify and make smoke for worker changes. Run relevant application tests for app edits. Use an isolated test database whose name contains test. Read docs/design/README.md, REFERENCES.md and EVIDENCE.md before UI work.

Go owns authorization, job transitions and credit decisions. Validate tenant membership on every operation. MongoDB holds business truth. Keep model validation, indexes, schemas and migrations together. Transport only job metadata through Redis Streams. Never accept arbitrary paths, executable prompts, shell commands, provider credentials or plugin code from users. Keep workers private and isolate media per tenant and immutable revision.

Use integer units, server quotes, unique reservations and idempotent settlement. Record provider operation IDs and reconcile uncertain outcomes before resubmission. Never infer a failed charge from a timeout. Keep tests free of live provider and payment calls. Ask before incurring charges, publishing media or deploying infrastructure unless the user already authorized it.

Preserve third-party attribution. Confirm visual quality by reviewing actual footage. Report assembly timing separately from generation performance. The project has no requirement to maintain upstream compatibility.
