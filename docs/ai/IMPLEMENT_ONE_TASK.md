# Copy this prompt

**Current prompt during the implementation pause**

~~~text
Read AGENTS.md, PROJECT_STATE.json, docs/implementation/HANDOFF.md and docs/research/quality/{README,PLAN}.md. Keep implementation paused. Review the existing clips, especially Moonfall. Continue one isolated quality experiment using the plan. Preserve the original evidence and report limitations. Do not start BEAT01, build SaaS features, spend money or infer approval.
~~~

## Implementation prompt after resumption

```text
Read AGENTS.md, docs/START_HERE.md, PROJECT_STATE.json and docs/implementation/ROADMAP.md.
If implementation_paused is true or selected_task is null, use the research prompt above and stop implementation. Otherwise implement only the selected_task ID in PROJECT_STATE.json unless I name a different ID. An integration check has its own scope. Never combine all prerequisite tasks into one run. Read its task file and listed specifications before edits.
Confirm prerequisite evidence. Inspect the current source functions named in CODE_MAP.md; do not rely on stale line numbers.
For UI work, read docs/design/README.md, REFERENCES.md and EVIDENCE.md in that directory. Follow the build workflow and attach the completed review record.
First state the bounded scope and acceptance checks. Reuse the adopted LastSaaS and 2D animation code and established libraries.
Implement the smallest coherent change for this task. Do not begin the next task or include unrelated refactoring.
Run meaningful checks for changed behavior. Distinguish executed, failed, skipped and unavailable checks.
Update PROJECT_STATE.json, CHANGELOG.md and HANDOFF.md with changes, evidence and remaining blockers.
If blocked, record the exact blocker and leave task incomplete. Do not fake passing tests or scaffold unsupported product behavior.
Finish with behavior changed, files, verification, limitations and the suggested next task. Do not deploy or run paid services unless explicitly instructed.
```

## Review prompt

```text
For a UI review, follow audit mode in docs/design/README.md and report findings without editing.
Review only TASK_ID against its acceptance criteria, specifications and edge-case IDs.
Inspect implementation and tests, including transaction/retry boundaries. Do not expand scope.
Report concrete defects with file/function references. Separate blockers from optional improvements.
Do not mark the next task started.
```

## Recover context prompt

```text
Read AGENTS.md, PROJECT_STATE.json and docs/implementation/HANDOFF.md.
If implementation is paused, follow docs/research/quality/PLAN.md instead of selecting a task. Otherwise inspect git status and the current task's changed files. Summarize verified state and unfinished acceptance criteria.
Continue only that selected task. Chat history is supplementary; repository state and source are authoritative.
```
