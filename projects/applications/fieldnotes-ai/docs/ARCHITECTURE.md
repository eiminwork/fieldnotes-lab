# Architecture

## Boundaries

`src/extension.ts` owns the existing native VS Code composition: lifecycle, state-driven Home/project tree, commands, approvals, status bar, observation, CodeLens, hover and mentor integration. A single provider serves multiple roles, not autonomous agents. Model responses have no operational tool channel and never become commands or implementation edits.

Two small additions support 0.1.1 without replacing the core/provider architecture. `src/workflow.ts` contains pure next-action selection, bounded session-form validation, factual summaries, concise findings and meaningful-change checks. `src/views.ts` implements reusable text-only intentional previews, the single local session form and mentor presentation. CSP, escaped DOM text, strict message shapes and revision-scoped local actions prevent generated content from becoming execution instructions.

`src/repository.ts` is an independent Node-compatible deterministic core for lab discovery, metadata validation, boundary checks, structured subprocess execution, Git inspection/mutations and existing-scaffolder integration. It reads only configured categories and immediate project metadata, never recursively inventories historical source. Discovery follows the existing `config/lab.json` and `project.json` schema from `scripts/build.mjs`; creation calls `scripts/new.mjs` then completes metadata fields.

`src/core.ts` owns assistance policy, bounded context filtering, versioned state validation, atomic persistence, virtual tasks, finding fingerprints, sessions, deterministic evidence-based journal drafting and automatic-review scheduling limits. It is tested without VS Code.

`src/provider.ts` exposes a small interchangeable interface with model discovery and cancellable streaming requests. It implements the official ChatGPT-plan adapter and an explicitly labeled deterministic mock. The unmodified local SDK lives in `vendor/siwc/src/`, pinned at upstream revision `0a36fefeb913055c8c7a1a29b63d82b96b2e841a`. No API-key fallback or implicit Copilot dependency exists.

## Data Flow

0.2.0 adds four small deterministic modules, not services. `exercises.ts` parses
numbered Markdown sections, explicit file/selector mappings and recall sections;
it also holds curated official documentation references. `project-context.ts`
indexes only bounded conventional project directories and an explicitly linked
`docs/curricula/*.md`, then reads mapped source/test content on demand.
`learning.ts` owns the local profile, exercise selection/progress, bounded evidence
and resumable auto-filled sessions. `interventions.ts` validates structured mentor
output and gates duplicate snapshots, minimum intervals and rolling-hour usage.

Start Learning -> local project consent -> restore/select exercise -> auto-fill
or resume session -> show requirements -> independent source work -> local events
-> separately authorized quiet review -> bounded contextual payload -> provider
-> recheck source/mode/session/revision -> validated optional intervention.
Chat uses the same retrieval path. Unrelated editors never change exercise state.
Exercise-specific approved tests add source-snapshot evidence automatically.
The existing provider, renderer, Git guards and command permission paths remain.

User action -> trusted recognized project -> deterministic context construction -> preview and explicit approval -> recheck assistance mode/trust -> provider request -> safely rendered text -> local history / speculative finding. Automatic source review adds explicit project authorization, an active session, source save events, a meaningful-change threshold, debouncing, per-project rate and duplicate gates.

Exam practice is checked before all inference calls and again following user dialogs and completion. Mode changes abort active requests. Hidden/stale findings cannot silently decorate unrelated code. Findings use the complete document SHA-256, not an optimistic line-shift heuristic.

## Persistence

Version 1 private JSON lives in VS Code workspace extension storage, outside the Git checkout. Records are keyed by absolute project directory to isolate multiple laboratory roots with identical project IDs. It includes preferences, tasks, findings, sessions, recent conversations, exercise records, pending journal drafts and explicit test/context authorizations. Writes are serialized atomic renames with restrictive file permissions. Invalid or unknown-version state is retained and record writes are blocked until an explicit reset. Settings can open an unsaved private export. Conversations retain the latest 200 messages per project, each response capped at 16,000 characters; total storage is capped at 10 MB. No telemetry or cloud sync exists.

0.1.1 retains that shipped format. Session exercise titles, learning snapshots and finding assistance levels are validated optional fields, not a reset/migration. The selected development project uses workspace state, separately from editor association and active session records. Git snapshots and inspection promises are cached/coalesced per root; sidebar rendering never launches commands or opens documents. Git metadata/save/focus events schedule silent inspections. Optional index-refresh locks are disabled; all subscriptions and timers are disposed with the extension. Intentional previews reuse one panel, not one temporary document per action. Test results without a session are bounded host-local state; session evidence remains persisted.

0.2.0 preserves the `state-v1.json` envelope and adds optional validated
`intelligence` version 1 plus optional exercise/snapshot identifiers. Old records
load without resetting them. The initial profile reflects the user's supplied
Java/JavaScript background and progressive-hint preference; confirmed concepts,
misunderstandings and recall outcomes remain empty until explicitly recorded.
Each project retains at most 100 timeline events, exercise progress, corrected
mappings and per-exercise command approvals. Source text is not stored in these
records; only fingerprints and bounded factual event details are retained.
The local context index, exact last request and bounded recent-change excerpt
are host-local. Session history is preserved within the existing 10 MB cap.
The test-only API is exposed only in VS Code ExtensionMode.Test, never in the
normal installed extension; packaged workflow tests drive actual public commands.

Provider selection and last successful verification time use VS Code global state. The SDK owns only its own authentication directory beneath extension global storage. An AES-256-GCM key is stored exclusively in VS Code SecretStorage. Encrypted authentication records use a fresh nonce and authenticated tag. Existing unreadable credentials are preserved, not reset. No credential data reaches the webview or repository documentation.

## Build

Bun manages dependencies and runs core tests; esbuild creates one CommonJS Node bundle with `vscode` external. The generated notice inventory covers bundled npm modules. VSCE packages the bundle, resources, documentation and licenses without shipping development dependencies. The installed extension requires neither Bun, a web server, React nor an external database.
