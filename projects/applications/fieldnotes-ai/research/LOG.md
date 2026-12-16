# Fieldnotes AI Development Log

## 2026-12-14: Exam-Ready Local MVP

### Objective And Provenance

Implement a locally installable, native VS Code study/engineering companion while preserving independent programming work. Implementation and documentation were AI-assisted in this development session. The user provided the detailed scope and learning constraints; generated work is not represented as independently developer-authored algorithm work. The runtime has no multi-agent implementation system. Two attempted internal development subtasks failed before implementation because of their provider credit restriction; implementation proceeded directly without them.

### Preflight Observations

- Clean original workspace on `main` at `3840270f1e809f134755c4473c162a0d1645cd0c`, matching the observed remote main ref. No existing remote `applications/fieldnotes-ai` branch was listed.
- Effective author identity: `eiminwork <benjaminvdwerk@gmail.com>`. No Git configuration was changed.
- Existing schema/config/scaffolding/catalogue inspected in `config/lab.json`, `scripts/build.mjs`, `scripts/new.mjs`, root `package.json`, project metadata and `LICENSE`. Existing catalogue test command is `node --test scripts/build.test.mjs`.
- Tools observed: Bun 1.4.5, Node 22.23.5, Git 2.56.1, GitHub CLI 2.103.3, Linux VS Code 1.138.0 (`7debcd0e2acdea1c52de81bf9ee1620444407dda`), Xvfb available.
- Development isolated on authorized branch `applications/fieldnotes-ai`; original workspace, historical project source and Black-box Comparison were not edited.
- Official VS Code APIs and official ChatGPT documentation reviewed. Direct local personal-project plan usage is documented; SDK license and separate third-party attribution reviewed and preserved.

### Design Decisions

Native tree/commands/decorations/CodeLens/hover and one plain webview avoid a framework/server. Deterministic core remains independently testable. A small explicit provider interface uses unmodified official local SDK code rather than custom OAuth. All manual inference previews context, and model output cannot call tools. Deterministic evidence-only journals remain useful without a model. Conservative whole-document fingerprints make stale findings visible rather than misleading. No billed API fallback, Marketplace publication or push/merge was performed.

### Validation Evidence

Initial scoped core run: **22 passed, 0 failed, 122 assertions** across two files using `bun test tests`. Typecheck initially identified four implicit-any test parameters; those were corrected and the subsequent typecheck passed. Bundle compilation passed.

Actual extension-host run on installed VS Code under Xvfb passed activation, one real synthetic project, active nested-source association, infrastructure exclusion, CodeLens provider availability and contributed command assertions. The initial CLI-wrapper launch exited without running assertions; it was not accepted as verification. The runner was corrected to launch the installed Electron application directly, remove inherited `ELECTRON_RUN_AS_NODE`, and require an explicit assertion marker. A subsequent actual host run emitted `FIELDNOTES HOST: activation, discovery, active project, infrastructure exclusion, CodeLens provider and native commands passed` and exited 0. GPU/profile warnings from the isolated editor did not invalidate these assertions.

Live ChatGPT authorization/inference was **not** attempted. No user account credentials were requested, read or copied. Plan-permission rejection and deterministic mock behavior were tested without network inference.

### Final Implementation Evidence

- Persistent registered worktree: `/home/eimin/Work/Github/fieldnotes-lab-fieldnotes-ai`, branch `applications/fieldnotes-ai`. Git's cross-filesystem move initially failed; an ordinary worktree copy followed by `git worktree repair` registered the persistent path. The original workspace remains clean on `main`.
- Effective committer identity also verified as `eiminwork <benjaminvdwerk@gmail.com>`. No real-repository Git identity configuration was changed.
- Actual read-only discovery against the original lab returned its four existing projects, with no historical source scan. The development worktree catalogue includes the fifth project, Fieldnotes AI.
- Final deterministic suite: **25 passed, 0 failed, 139 assertions**, three test files. Includes a synthetic approved commit that preserves unrelated untracked files and commits only explicitly listed paths.
- `bun run typecheck`: passed. `bun run build`: passed. Existing repository catalogue tests: **4 passed, 0 failed** with the new project metadata. No broad recursive historical tests were run.
- Official vendored SDK source compared byte-for-byte against the pinned checkout using `git diff --no-index`: no differences.
- VSCE produced a local installable 0.1.0 VSIX with the bundled host implementation, activity-bar resource, documentation, ownership notice, official SDK license and generated runtime dependency notices. Source/tests/development dependencies are not shipped in the VSIX; they remain in the complete source project.
- CLI installation of the VSIX into a fresh isolated extension directory succeeded. The installed package, not merely the development source, passed actual host assertions.
- Extended host workflow passed: explicit mock connection; start session; selected-source review; CodeLens finding; virtual TODO conversion/resolution; approved `node` test with one explicit synthetic assertion; captured successful process evidence; finding dismissal; exam-mode selected-request rejection; session finish and approved journal append. Only synthetic fixture files were mutated. The journal includes developer-stated objective, resolved task and actual test process status, without inferring algorithm correctness.
- Test-harness iterations were not treated as success: missing development-mode setup stalled an early packaged runner; another attempt could not stub a different extension's API context; a stale editor reference caused a failed exam test assertion. These harness issues were corrected by an independent development harness, a test module placed only into the isolated installed extension, and reacquiring the active source editor. Subsequent development and installed-package workflow runs completed with assertion markers and exit 0.
- Pending journal drafts now persist privately. Approved source comments recheck document version and remain single-line. Optional expected-branch setup occurs before scaffolding creates dirty files. Manual provider errors also pause enabled automatic reviews. Live-verification requests omit source, history and session context entirely.

### Dependency And Ownership Review

Bundled npm runtime closure: `openai` 7.74.0 (Apache-2.0), `jose` 6.3.1 (MIT), `proper-lockfile` 4.1.2 (MIT), `graceful-fs` 4.2.12 (BlueOak-1.0.0), `retry` 0.12.0 (MIT), `signal-exit` 3.0.7 (ISC). Full exact notices are generated into `dist/THIRD_PARTY_NOTICES.txt`; the build fails if a bundled package lacks its top-level license/notice. The unmodified official SDK is separately noncommercial-licensed. Bun is development tooling; esbuild, TypeScript, VSCE, test-electron and type definitions are development-only. No commercial licensing rights or service eligibility are inferred from these technical checks.

Original eligible work follows the root All Rights Reserved notice, with the original AI-generated/third-party ownership limitations preserved. No Marketplace publication, real branch commit, push or merge was performed. Files intentionally remain uncommitted for user review.

### Acceptance Boundaries

| Criterion | Evidence / Status |
| --- | --- |
| Trusted lab activation | Actual development and installed-package host assertions passed in a synthetic trusted lab. |
| Real project discovery/sidebar | Actual original lab discovery returned four projects; native host tree registered against a synthetic lab. No screenshot-based visual audit claimed. |
| Active project | Nested source recognized; root infrastructure excluded in host assertions. |
| Git branch/identity checks | Actual identity verification plus synthetic branch/working-tree/worktree tests. |
| Project creation | Existing scaffolder integration and category creation passed synthetic tests. |
| Protected branch operations | Dirty index/worktree, conflicting operations, worktree occupancy, input validation and serialization tested. |
| Supported provider | Official plan-usage adapter implemented; interactive login and completed authorized live inference remain unverified. |
| Selected-code review | Installed-package command workflow passed with explicitly labeled deterministic mock. |
| Inline findings | Creation, CodeLens visibility and dismissal passed in the host; stale hashing tested in core. |
| Persistent TODOs | Core store reload/atomic persistence tested; actual host conversion and resolution passed. |
| Bounded Mentor guidance | Context/mode gates tested; actual mock workflow works. Real model adherence is not verified or guaranteed. |
| Exam request prevention | Actual selected-code command rejected in exam mode; core trust/mode gates tested. |
| Sessions | Actual start/evidence/finish workflow and independent store persistence passed. |
| Learning journal | Actual approved append checked in synthetic project; core append approval/symlink tests passed. |
| Approved tests | Actual host configured/approved/executed synthetic test with captured evidence; timeout/cancellation/output-limit core tests passed. |
| Installable VSIX | Packaging, isolated CLI installation and installed-package activation/workflow passed. |

**Remaining user-required verification:** interactive ChatGPT sign-in, explicit plan-usage permission, model selection and a completed authorized request. This is not a full live-provider acceptance claim. Automatic-review wall-clock behavior, every UI dialog and the desktop SecretStorage backend have not received a full manual visual/live-service audit. Rich editable drafts, semantic finding relocation and the separately documented deferred scope are not silently represented as complete.

### Installation And First Use

```sh
code --install-extension /home/eimin/Work/Github/fieldnotes-lab-fieldnotes-ai/projects/applications/fieldnotes-ai/fieldnotes-ai-0.1.0.vsix
```

Open the original Fieldnotes Lab root or the development worktree root in trusted VS Code. For exam preparation, create an algorithm project (optionally create its expected branch before scaffolding), start a session, record your own problem/constraints/reasoning and remain in Mentor or Exam practice as appropriate. For real mentoring use Provider Connection -> Connect ChatGPT plan -> grant plan usage interactively -> Select model -> Verify authorized model request. Mock results do not verify a real provider. See `docs/USAGE.md` and `docs/PROVIDERS.md` for exact behavior and privacy boundaries.

## 2026-12-14: v0.1.1 Workflow And Usability

### Investigation

The inspected 0.1.0 Git Guardian handler unconditionally called `preview('Git Guardian', ...)` before its action picker. That preview opened an untitled editor containing serialized technical data, and the sidebar branch row invoked this same command. Repeated invocations therefore repeatedly opened reports and changed editor focus. Session evidence, provider status, test configuration and context approval used the same editor-based preview helper.

Editor activation, local save observation, metadata callbacks and routine refresh did not themselves call that Git preview. No duplicated extension event registration or recursive report-opening subscription was found. This is a source-backed finding, not a claim that the user's live editor-event history was traced. The fix removes report generation from Git inspection instead of merely suppressing an event symptom.

### Changes

- Native Home shows repository, selected development project, separate editor project, expected/actual branch, Git status, provider/model, assistance, session, observation, real test outcome, open tasks, pending reviews/drafts and one state-dependent next action.
- Selection is persisted separately from editor focus. Root infrastructure, extension guides and other project editors do not silently discard the active development context. Activation performs quiet identity/branch inspection; navigation is separately requested. Branch preparation remains explicitly authorized and protected.
- Git inspection is cached/coalesced per root and debounced on relevant save, metadata and focus events. Rendering does not inspect Git or open documents. Optional Git index-refresh writes are disabled to prevent watcher feedback. Forced inspections following mutations cannot reuse a pre-mutation in-flight snapshot. Raw technical diagnostics require the explicit output-channel command.
- One local session form accepts incomplete exercise/title/objective/problem/constraints/concepts/approach/mode information, reuses saved data and prevents duplicate active sessions or accidental form resets. Existing version-1 records and credentials remain compatible through validated optional additions, not deletion or reset.
- Intentional previews share a text-only CSP-restricted webview. Fixed local actions validate exact message shape, revision and concurrency; model text cannot dispatch commands. Explicit private-record export remains an intentional unsaved JSON document so it can still be saved by the user; no normal workflow opens storage/report JSON tabs.
- Short CodeLens questions, subdued decoration and on-demand review cards replace large inline annotations. Findings retain project, status, category, assistance level and document fingerprint. Re-review updates the existing unchanged-range finding, including its evidence/range, rather than stacking annotations.
- Mentor headers show development project, mode, provider and model. Existing state supplies relevant bounded decisions, outstanding tasks, findings, learning and tests without silently adding source. Conversation history and stream are not cleared by unrelated refresh; sends/deltas are project-bound and failures/cancellation remain visible.
- Tasks support source navigation and mentor discussion. Run Tests directly reuses the approved exact command, retaining configuration approval, bounded execution, cancellation, timeout, output limits and historical-project exclusion. Last outcome is readable in Home/output rather than a JSON tab.
- Automatic reviews remain opt-in. The default quiet period is 15 seconds (configurable minimum 5), plus the existing minimum two-minute interval and request cap. Shared-prefix/suffix change checks avoid treating one-character insertions as whole-file changes. Typing, dirty buffers, changed fingerprints, compiler-reported errors and ended/replaced sessions suppress premature review. Actual bounded payloads are deduplicated. Background reviews update existing state/annotations without new documents, panels, modal notifications or notification progress.
- Finish Session cancels pending observation, waits for current project work to stop, and shows recorded evidence, actual test statuses and current unresolved tasks. Preparing a journal is separately requested; exact draft approval is revision-bound. Applying documentation offers next-session, exam and optional commit actions. Learning snapshots keep new finished-session reasoning separate from later exercises.
- No new dependencies, frameworks, provider adapters or ownership/licensing changes. The official SDK and secure credential boundary are preserved. No historical source, Black-box Comparison, Marketplace publication, real branch commit/push/merge or dependency installation occurred in this iteration. Implementation and documentation remain honestly AI-assisted.

### Actual Validation

- `bun run typecheck`: passed.
- `bun test tests`: **37 passed, 0 failed, 192 assertions across 5 files**. Existing Git/path/trust/context/provider/storage tests remain; new tests cover primary-action state, incomplete/invalid setup, 0.1.0 record compatibility, factual summaries, learning snapshots, concise findings, insignificant changes, CSP/text rendering, stale/duplicate actions, form reuse and concurrent submission.
- Existing catalogue suite: **4 passed, 0 failed**, scoped to `scripts/build.test.mjs`; no historical applications or their tests executed.
- Development VS Code host: passed the integrated workflow, including actual short idle scheduling, dirty-buffer cancellation and quiet opt-in mock review.
- `bun run package`: created `fieldnotes-ai-0.1.1.vsix`. CLI installation into a fresh isolated extension directory succeeded. The installed package passed the actual VS Code host workflow, not merely unit tests or a successful CLI launch.
- Installed-host assertions exercised repeated Git Guardian/refresh without editor changes, zero generated report/context/session editor documents throughout normal workflows, separate selected/editor project contexts, incomplete/resumed setup, non-stacking mock reviews, task conversion/navigation/resolution, repeated approved-test execution without redundant consent, opt-in background review without new views/prompts, exam-mode inference rejection, cancellation/recording of a running test when finishing, factual summary and stale/duplicate journal-approval rejection.
- Test form/dialog messages were driven only inside the synthetic isolated extension context. The runtime bundle was not patched for testing. All mutations were restricted to synthetic fixture projects; test assertions do not establish exercise correctness or exam readiness.
- Live ChatGPT authentication/inference was not performed or reverified in this iteration. Existing supported authentication behavior was retained; no account tokens or other extensions' credentials were inspected. Full visual/keyboard/assistive-technology auditing is not claimed. Git Home remains an event-refreshed snapshot and the documented OS-sandbox/privacy/prompt limitations still apply.

### Upgrade

```sh
code --install-extension /home/eimin/Work/Github/fieldnotes-lab-fieldnotes-ai/projects/applications/fieldnotes-ai/fieldnotes-ai-0.1.1.vsix
```

Reload VS Code once after upgrading. Open Fieldnotes Home, select a project and use the recommended next action. No private-record reset is needed. The user's active VS Code profile was not replaced or automatically reloaded during verification; installation testing used an isolated profile.

## 2026-12-15: v0.2.0 Contextual Learning

### Scope And Preservation

Inspected the existing uncommitted 0.1.1 development in place on
`applications/fieldnotes-ai`. Existing source, tests, provider/SecretStorage
integration, Git safety and record history were extended rather than reset.
No credentials were inspected. No commits, pushes, merges or publication occurred.
No historical project, Black-box Comparison, real Python source, exercise document,
curriculum or student progress record was changed by this implementation.
Development and documentation are AI-assisted; synthetic fixtures do not represent
student achievements or exercise solutions.

### Implementation

- Deterministic exercise discovery reads actual numbered Markdown, explicit source filenames, selectors, shared contracts and recall variations. Unsupported mappings require correction, not invented interfaces. Read-only integration found all eight real Python Fundamentals exercises and their individual unittest mappings, plus the explicitly linked curriculum. First-exercise context was 5,554 characters before profile/session additions; its source was absent as expected.
- Context indexing is bounded to the selected non-historical project, conventional directories and a linked curriculum path. Excluded/generated/sensitive/symbolic paths are filtered. Mapped source/test content is read on demand. Chat and proactive analysis share exercise, source fingerprint, diagnostics, actual test evidence/freshness, profile, relevant learning notes and previous session evidence. Exact manual inputs remain previewed; the last input/local inventory are inspectable.
- Start/Continue Learning verifies project/Git context, restores or selects an exercise, retains existing manually stated objectives, auto-fills new sessions without duplication, and shows instructions and an initial conceptual action. Exercise/file associations persist independently of editor focus. The existing manual form remains optional.
- Additive validated learning records retain the supplied Java/JavaScript background, progressive-hint preference, per-exercise progress, confirmed explanations/recall, explicit mapping corrections and bounded factual events. No numeric ability scores or inferred mastery were introduced. Existing private state and authentication remain compatible.
- Local observation and proactive context-sharing consent are separate. Quiet review defaults to 25 seconds, a 60-second minimum interval and at most 12 attempts/hour/project. Retained attempt fingerprints/timestamps survive reload; pending opportunities defer to the interval rather than repeatedly polling. Source/exercise/mode/diagnostic changes cancel or invalidate responses. Provider/malformed-response failures pause analysis; routine stale cancellation does not revoke consent.
- Proactive responses require validated JSON, matching exercise/snapshot identifiers, known evidence references and checked source locations; silence is valid. Speculative CodeLens/hover questions never authorize commands/edits. Exact repeated questions retain a stable annotation and do not silently reopen resolved/dismissed issues. Semantic deduplication is not claimed.
- Exercise-specific test proposals match the actual explicit selector and a unique corresponding test definition. Commands require separate per-exercise approval, preserve bounds/cancellation and never execute Markdown snippets. Actual status/duration/output/source fingerprint is recorded. Source/context changes during execution invalidate freshness; passing tests cannot complete/master an exercise.
- Home is learning-session aware, with current exercise/objective/progress, observations, provider/mode, tests, tasks and next actions. Completion/recall require developer statements. Journals use observed evidence and still require an exact reviewed append. Exam Practice blocks all inference and hides assistance while retaining approved deterministic tests.
- Updated README, architecture, usage, security, provider and limitations documentation. No new dependencies, backend, database, provider adapter or orchestration platform was added.

### Actual Verification

- `bun run typecheck`: passed.
- `bun test tests`: **54 passed, 0 failed, 282 assertions across 6 files**, including objective preservation, stable finding updates and rejection of locations in missing source files.
- Scoped catalogue validation `node --test scripts/build.test.mjs`: **4 passed**. No historical project tests ran.
- Final end-to-end rerun passed `bun run typecheck`, `bun test tests`, `bun run build`, `xvfb-run -a bun run test:host`, `bun run package` and `xvfb-run -a bun run test:package`. Both development and installed-package hosts passed the legacy regression and synthetic Python learning slice, then a second full host launch restoring exercise, session and Exam Practice. All four hosts emitted assertion-completion markers and exited 0.
- The development host additionally delays the mock to test source changes and entering Exam Practice while inference is pending. The production package has no test-only provider API; installed tests exercise actual public commands with the deterministic mock.
- Host iterations exposed a legacy-vs-learning consent-gate regression, which was corrected and rerun. A restoration fixture initially waited for branch mismatch acknowledgement; the harness now explicitly handles that synthetic mismatch. Neither failed attempt was treated as acceptance.
- The 0.2.0 VSIX was built, installed into an isolated extensions directory and run in an actual VS Code host. Archive integrity checks passed. The ordinary user extension profile was not replaced or reloaded automatically.
- Real Python Fundamentals inspection remained read-only: eight exercises/source/test mappings resolved without writing implementations, running its exercise tests or changing progress.
- Archive validation checks the packaged version, declared commands, runtime bytes against the built bundle, required ownership notices and exclusion of source/tests/dependencies/private records. The active user extension profile remains untouched.

### Verification Boundaries And Upgrade

No interactive ChatGPT sign-in, model authorization or live request was performed.
Mock payload assertions verify retrieval/wiring, not real-model teaching quality,
correctness, schema adherence or resistance to solution leakage. These remain
separate user-authorized live checks. No full visual/accessibility audit, restricted
mode GUI audit or OS security sandbox is claimed. See `docs/LIMITATIONS.md`.

```sh
code --install-extension /home/eimin/Work/Github/fieldnotes-lab-fieldnotes-ai/projects/applications/fieldnotes-ai/fieldnotes-ai-0.2.0.vsix --force
```

Reload once, open the trusted Python worktree root, select Python Fundamentals and
click Start Learning. Local consent, provider setup and proactive sharing are
distinct decisions. Begin implementing independently; no private record reset or
exercise migration is required.
