# Limitations And Verification Boundaries

## Implemented But Not A Guarantee

- Direct ChatGPT integration is built on the official SDK. Interactive sign-in and an authorized completed request remain user-required and were not performed during development. Account eligibility/service behavior can change. No automatic billed fallback exists.
- Mentor/Teacher restrictions are prompt-based and may leak solutions. Exam practice is the deterministic boundary that prevents inference. A mock response is a fixed practice question, not review evidence.
- Learning interventions use a validated structured response, with an optional checked source location and evidence references; manual/legacy reviews retain their range/file-level anchoring. Both are speculative, not a static analyzer. Findings invalidate on content change, without semantic relocation. Silent structured responses create no finding. Real-model accuracy and schema compliance remain unverified.
- Privacy filtering detects known sensitive paths/patterns, not every possible secret. Inspect manual previews. Automatic reviews necessarily lack per-request approval after opt-in.
- Git checks reduce risk but cannot eliminate races with other processes/worktrees. No cross-process mutation lock is implemented. No automatic fetch, remote-tracking branch creation, merge, upstream setup or conflict resolution exists. Existing staged changes block extension commits.
- Approved test commands and repository scaffold scripts execute with user OS permissions. They are bounded, not sandboxed. The extension cannot determine whether a user-approved command recursively tests the whole repository or invokes an unsafe script. No historical application tests are automatically executed.
- Session observations are incomplete evidence, not a comprehensive change log or keystroke history. Learning projects retain at most 100 bounded activity events, per-exercise actual tests and explicit understanding/recall statements. Tests without an active session do not become session evidence. No automatic mastery or competence scores exist.
- Journal drafts are deterministic, privately persisted and developer-approved appends. Rich draft editing/diff management and automatic AI-generated documentation are deferred; the reusable text-only preview displays exact draft text and applies only a current revision's explicit approval. No decisions, motivations, results or readiness claims are inferred. Old sessions lacking the new optional learning snapshot still use their existing per-project record.
- Exercise discovery supports numbered `## N. Title` Markdown sections with explicit `File:` and `Test selector:` mappings as used by Python Fundamentals. It does not semantically infer arbitrary prose, ambiguous filenames or test interfaces. Unsupported/ambiguous documents need explicit selection/correction or optional manual setup. No manifest migration, curriculum platform or verified misunderstanding taxonomy was introduced. Self-reported understanding remains self-reported.
- Existing invalid individual metadata is skipped rather than repaired. The activity bar requires root workspace folders; reload after trust/workspace-folder changes. Branches without project metadata do not retain phantom projects. Multiple labs are supported locally, but moving/renaming a project changes its private-record key.
- Chat history is local and bounded, not existing ChatGPT conversations. Source snapshots are represented by fingerprints in persistent evidence; bounded excerpts/index/request inspection are host-local. Private storage retains its 10 MB cap. Optional validated learning fields extend old state without resetting sessions or credentials. Export before an intentional reset. Authentication remains separate.
- Linux desktop only. No browser/remote/virtual-workspace support. No general repository support, database, React UI, multi-agent runtime or autonomous implementation editing.
- Git Home state is an inspection snapshot, not an instantaneous filesystem-wide monitor. It refreshes on debounced relevant events/focus/explicit refresh; every mutation independently rechecks safety. Selecting Keep Current Branch acknowledges, rather than fixes, a mismatch for this host lifetime. Failed automatic switching is logged and leaves the mismatch visible, without a disruptive report.
- Quiet periods do not prove code is finished. Learning reviews defer dirty source and can discuss supplied diagnostics; legacy reviews skip reported compiler errors. Learning attempts retain the last 100 fingerprints/timestamps, with a 60-second minimum and 12/hour ceiling; automatic inference pauses on failures. There is no semantic issue tracking. Cancellation/stale rejection cannot guarantee a provider has not already billed/consumed usage for a request it received.
- Context selection is bounded, not exhaustive: at most 100 conventional project paths, one nested directory level, source excerpts of 6,000 characters, and a 30,000-character total request cap. Oversized requirements fail visibly. The relevant curriculum row is retrieved only from an explicitly linked `docs/curricula/*.md`; no full-repository/private-course search occurs. File renames/moves and uncommon layouts may need Refresh Learning Context and mapping correction.

## Deferred Scope

Knowledge graphs, historical discovery imports, Neaigon, cloud sync, teams, standalone dashboards, Marketplace publication, commercial billing, broad GitHub automation, automatic PR merging, autonomous experiments, benchmark orchestration, custom model training and curriculum generation remain out of scope. Codex/OpenCode/VS Code LM/API-key adapters are not needed for this direct-integration MVP and remain deferred.

## Testing Scope

Core tests use synthetic temporary repositories only. They exercise metadata/configuration, path/ref validation, effective Git identity, dirty index/worktree protection, conflicting operations, worktree occupancy, serialized mutation, argument handling, bounded execution, mode/trust/context gates, private persistence/corruption, stale findings, journal approval/append, mock cancellation, no-plan provider rejection and automatic-review limits. They do not prove all UI workflows.

The extension-host suite launches isolated Linux VS Code instances under Xvfb against development source and an installed VSIX. The 0.1.1 workflow asserts no generated editor documents or editor changes during repeated Git activation/inspection/refresh, Home state, separate selected/editor projects, incomplete/reused setup, non-stacking mock findings, task navigation/resolution, approved test-command reuse, opt-in background review without views/prompts, cancellation on dirty typing, exam rejection, finish summary and revision-approved journal append. Dialogs and form/preview messages are driven only in this synthetic extension context; this tests command behavior and UI wiring, not a full visual or keyboard-accessibility audit. A test module is copied into the temporary installed extension for its API context; the runtime bundle is unchanged.

0.2.0 adds a synthetic Python learning fixture with the actual document conventions,
mock-payload assertions, privacy exclusions, one-click/restored sessions, mapped
file creation, exercise-specific tests and freshness, quiet contextual observation,
duplicate suppression, pause, completion/next exercise, profile persistence and
Exam Practice. A second full host launch verifies persisted exercise/session/mode.
Development-mode tests can delay the deterministic mock to verify stale in-flight
response rejection. That test-only API is not exposed by the normal installed
extension; installed-package tests exercise public commands and the mock instead.
Only synthetic fixture files are changed; the real Python project is inspected
read-only and is never solved for acceptance testing.

No suite authenticates, exercises real browser OAuth, visually inspects every UI or performs live inference. The runner requires an assertion-completion marker, not merely a successful CLI launch. Workspace Trust rejection is covered by the manifest/runtime gates and deterministic permission tests; a separately restricted-mode GUI run is not claimed.

VSIX packaging and archive contents are validated separately. See `research/LOG.md` for actual results; do not infer full end-to-end/live-provider acceptance solely from passing tests.
