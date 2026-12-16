# Usage

## Python Learning Workflow In 0.2.0

1. Upgrade with `code --install-extension /home/eimin/Work/Github/fieldnotes-lab-fieldnotes-ai/projects/applications/fieldnotes-ai/fieldnotes-ai-0.2.0.vsix --force`, then reload the window. Open the trusted repository root `/home/eimin/Work/Github/fieldnotes-lab-python`, not its project subfolder.
2. Select **Programming Languages / Python Fundamentals**. Home offers **Start Learning**. It verifies Git state without switching silently, builds a bounded local index and requests project-local observation consent once. Existing record/provider storage is retained.
3. Start Learning restores the selected exercise, or the current session's exercise, an unambiguous mapped source association, or the first unfinished exercise. It fills the objective and session context from the actual document. It does not duplicate an active session or change your mode. Repeated starts become **Continue Learning**.
4. Read the exercise view. Its first deterministic guidance asks you to explain the requirement and predict a small case before coding. **Official concept reference** opens only a curated Python URL you choose. Source is initially absent: create the displayed mapped filename yourself. No implementation is generated.
5. **Ask Mentor** now retrieves the active requirements and mapped source itself, plus relevant diagnostics, test definition/result, recent changes, confirmed profile, outstanding questions/tasks, learning documents and the relevant curriculum row. It does not follow an unrelated editor into another exercise/project. Inspect and approve the exact manual request; do not paste files that are already available.
6. If real mentoring is wanted, use **Provider Connection**, connect through the existing browser flow, grant plan usage, choose an authorized model and explicitly verify a request. Then use **Enable proactive mentoring** to approve broader context sharing once for this project. The mock remains an explicitly labeled testing choice, not a live analysis service.
7. Local events do not themselves transmit code. Authorized proactive learning reviews wait for quiet editing (default 25 seconds), require at least 60 seconds between attempts and allow at most 12 attempts/hour per project. Retained attempt fingerprints/timestamps survive reload. Existing larger interval settings remain. Dirty buffers defer analysis; source/context/mode changes cancel or invalidate pending work. A structured silent response creates no finding. Errors/malformed responses pause inference rather than repeatedly retrying.
8. Use **Run Exercise Tests**. The first run proposes the exact Python unittest executable/arguments for the active selector and asks approval. Later runs reuse only that exercise's approval. Activating exercise 2 never silently uses exercise 1's old command. Missing/ambiguous mappings give an actionable error; use **Correct Exercise Mapping** or explicitly configure a command for the active exercise. Markdown commands are never executed automatically.
9. Save before tests. Actual status, output, duration, exercise ID and source snapshot become evidence. **Last Test Outcome** checks whether the result applies to current source. Chat receives the same freshness flag. A passing process is not proof of assertions, correctness or mastery.
10. **Finish Exercise** shows observed events, actual tests and your recorded understanding/recall. Record your own explanation and the outcome of an actual independent attempt; no AI judgment marks completion or mastery. Explicit completion can be followed by **Activate next exercise** in the same session. Use **Exam Practice** for unaided recall; it cancels inference and blocks every manual/automatic model request, not deterministic tests.
11. **Finish Session** summarizes evidence and offers **Prepare Journal Draft**. Review then explicitly approve the append to `docs/LEARNING.md` for this category. No automatic source or documentation edits occur.

Home shows the exercise/objective/progress, mode/provider/observation, last actual
test, recent bounded activity, latest speculative observation and outstanding
tasks. **Learning Profile** lets you inspect/edit experience, familiar languages,
goals, style, current language, confirmed concepts, misunderstandings, practice
gaps and independent outcomes. Java/JavaScript experience and progressive-hint
preferences are initially supplied from your stated background; no understanding
or mastery is prefilled.

**Pause / Resume Observation** controls local activity tracking and cancels
in-flight learning analysis. **Automatic reviews** separately controls proactive
cloud requests. Observer mode allows local evidence without unsolicited inference.
Mentor with proactive opt-in is the Proactive Mentor workflow; it does not silently
change the existing assistance mode. Explicit test clicks still record their
results even while local observation is paused.

**Inspect Learning Context** shows eligible local paths, retrieval failures and
the last exact request in memory. **Refresh Learning Context** reindexes after
external changes. Correct a detected mapping once rather than repeatedly supplying
it in chat. Unsupported Markdown can use the manual session form; numbered
`## 1. Title` sections with explicit `File:` and `Test selector:` are supported
without migrating the real exercise documents. Prose requirements are kept intact,
not transformed into invented input/output constraints. Oversized requirements
fail visibly rather than being silently omitted.

## Home And Next Action

Home is the native sidebar overview, not a generated report. It displays the selected development project, active editor project, repository, expected/actual branch, Git status, provider and model, assistance mode, active session objective, observation status, test outcome, open tasks, pending reviews and pending journal draft. Empty state is explicit, never inferred progress. The status bar and view-title play button invoke the same recommended next action: select a project, prepare its branch, start/resume development or review pending documentation. Direct mentor, tests, finish, setup, exam and commit actions remain available where relevant.

Selected development context persists separately from editor focus. Root files, extension guides, a mentor panel or a source file in another project do not silently replace it or discard an active session. Selected-code actions are explicit and use the selected source's own project. Selecting another development project is intentional. Context belonging to another project is never silently added as source to chat.

## Laboratory

Open one or more local Fieldnotes repository-root workspace folders. Recognition requires the existing Git root, `config/lab.json` name/schema and project directory structure. Multiple recognized roots are shown in one native category tree; records are isolated by project path. Project tooltips show title, summary, category, status, languages, tags, expected `<category>/<id>` branch and location. Invalid metadata is skipped; duplicate identifiers within one lab or invalid categories reject that lab. Refresh after external metadata/branch changes. Missing metadata and files from a different checked-out branch are not invented as projects.

Active editor paths determine only the editor-project indicator, including nested source. Root infrastructure and unrelated files have no editor project, while the development project/session remains selected. Project activation resolves metadata and inspects branch/identity silently, then updates Home. It does not open metadata, a README or a report. Use Open Project Source or Documentation when navigation is wanted; Continue Development can restore the session's most recently saved source file when available, otherwise it reveals the project folder.

Create project collects title, slug, existing category, language, description and status, previews metadata and asks approval. Before scaffolding makes the worktree dirty, it offers separately approved expected-branch creation/switching, or explicitly keeping the current branch. It reuses the repository's Node scaffolder and refuses collisions/traversal. New categories are previewed and explicitly appended through the existing configuration mechanism. No historical project is restructured or imported.

## Git Guardian

The Guardian reports effective identity, local and remote refs, worktree/index cleanliness, recognized conflicting operations and all worktree branch assignments. The expected project branch is conventional, not inferred from arbitrary source. Create/switch operations require approval and clean state. Optional `fieldnotes.autoSwitchBranch` applies **only** on explicit project activation, never editor focus. It switches verified existing local branches only; create branches separately. When unsafe, commit intentionally, resolve the conflicting operation or use another worktree manually. No silent stashing occurs.

Routine inspection never opens an editor, report view, output panel or modal. Home shows cached inspection results updated by debounced saves, Git metadata changes, window/view focus and explicit refresh. Git Guardian is an intentional action picker with current status, not a report generator. Prepare Expected Branch offers a protected switch/create or an explicit choice to keep the current branch; keeping it acknowledges the mismatch for the current host lifetime without relabeling it as correct. Raw technical state is available only through Git Diagnostics in the Fieldnotes AI output channel. Optional Git index refresh writes are disabled to avoid inspection/watcher feedback.

Commit preparation is deterministic: inspect status, enter an explicit JSON array of repository-relative project file paths, review diff and enter a message. The operation refuses existing staged changes. Untracked content is not present in `git diff`; inspect it separately. Commit and push need separate approvals. Push requires an existing origin upstream. Sync guidance never automatically integrates remote changes.

## Mentoring And Findings

Choose a per-project mode: Observer, Mentor (default), Teacher, Architect, Collaborator or Exam practice. Observer has no unsolicited advice; explicit questions still work. Mentor gives guiding questions/small conceptual hints without finished implementations. Teacher explains concepts without solving the exercise. Architect discusses decomposition and requested pseudocode. Collaborator permits requested targeted code discussion, never automatic edits. Restrictions are not guaranteed against solution leakage.

Open Mentor for per-project local conversations with the active exercise in the header. Learning chat retrieves its authorized mapped source and actual test evidence automatically; non-learning chat retains the existing bounded project/session metadata. Selected-code actions add an explicit saved-file selection. Context is previewed before every manual transmission; cancellation is available in the view, progress notification or command palette. No selected code is automatically replaced.

Review observations are deliberately speculative, not VS Code diagnostics. A stable ID, assistance level when recorded, category/severity, range, full-document fingerprint, explanation, hint and evidence are retained. A short CodeLens question and subdued underline replace large inline labels. Only one finding is presented on a source line; repeated manual review of the same unchanged range updates its existing observation. The review card provides discussion, hint, further explanation, TODO conversion, dismissal and resolution. A source change invalidates the finding instead of silently shifting it to unrelated code. Exam mode hides annotations, although old local evidence remains inspectable.

Virtual TODOs support title, description, completion criteria, source location, finding origin, discussion and Open/In progress/Resolved/Dismissed states. Create them from Home tasks, selections, findings or Settings. The task picker can navigate to source, discuss it with the mentor, record your own note or change status. Source changes never resolve tasks automatically. A permanent single-line TODO comment still requires a supported language, exact preview and approval. The document version is rechecked; virtual task locations do not semantically relocate across edits.

## Optional Manual Sessions

Start Study / Development Session opens one local form. All fields are optional; algorithms expose problem and constraints, and all projects can record title, objective, concepts, approach and mode. Save incomplete information and use Edit Session Information later. An already active session is resumed rather than duplicated. Reopening its unsaved form preserves input; save or close it before setting up another project. Previously saved project learning and the last objective prefill a new session.

Only an active session records saved project file paths, branch observations, confirmed decisions, created/updated tasks, findings and test process evidence. No keystroke history, unrelated laptop activity or productivity score is collected. Finish Session cancels pending automatic work and waits for cancellation of any running project request/test, then displays a human-readable summary including real test output and unresolved tasks. Prepare Journal Draft is a separate authorized action. Its preview offers an explicit Approve And Append button, regeneration from current evidence, and later next-session/exam/commit actions. Pending drafts persist privately and Home recommends their review. No model is needed for this draft. New sessions snapshot their developer-recorded learning at finish; old 0.1.0 sessions without snapshots retain their existing per-project fallback. Decisions and motivations are not inferred.

Study mode records a problem, constraints, proposed reasoning, concepts, self-confirmed understanding and hint count. Discuss correctness through your own invariant; derive time/space complexity before requesting conceptual feedback. Tasks and unresolved questions indicate topics for further practice, not competence scores or a curriculum. Enter Exam practice for independent attempts. Switch explicitly to another mode before a post-exercise review.

For projects without an active discovered exercise, Run Tests retains the approved project-level command workflow. Learning projects use the exercise-specific workflow above. Configuration remains available for changing/re-reviewing commands. Dependencies are not installed and archived/historical-recovery projects are blocked. Narrow commands are your responsibility; the runner is not an OS sandbox. Cancellation, 30-second timeout, 64 KiB output limit, exit code and duration remain enforced. Results appear in the output channel without taking keyboard focus. Start a session for session evidence; explicit exercise results also persist with exercise state. Process success does not establish assertion coverage or algorithm correctness.

## Automatic Reviews And Storage

Disabled by default. Learning observation/scheduling follows the 0.2.0 workflow above. Legacy non-learning source reviews retain the first-save baseline, 80-character meaningful-change threshold, two-minute interval floor and five requests per host lifetime. `fieldnotes.reviewIdleSeconds` now defaults to 25 seconds (minimum 5 for deliberate customization). Typing cancels pending work; dirty buffers and finished/replaced sessions suppress review. Legacy review additionally skips compiler errors; learning reviews may contextualize diagnostics. Neither pathway opens context/review documents or notification progress automatically. Errors pause inference and log a concise reason. Settings revoke authorization; provider disconnect pauses automatic reviews.

Only the selected development project's active session is eligible for automatic AI review. Changing selection cancels pending review; routine editor tabs do not switch exercise context. Automatic requests update existing annotations and status without opening panels. Legacy counters reset with the host; learning attempts retain bounded timestamps/fingerprints across reload. Persisted opt-in remains until paused/revoked.

Private state is outside Git in VS Code extension storage. Settings opens a private export or explicitly resets workspace records; corrupted records block edits and are preserved until reset. Save exports in an appropriate private location, never into public lab documentation. ChatGPT disconnect is separate from workspace record deletion. No telemetry/cloud synchronization is implemented.
