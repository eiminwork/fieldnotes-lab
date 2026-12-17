<p><sub><a href="https://github.com/eiminwork/fieldnotes-lab">Fieldnotes Lab</a> / <a href="https://github.com/eiminwork/fieldnotes-lab/tree/main/projects/applications">Applications</a> / Project notes</sub></p>

# Fieldnotes AI

A personal, source-visible VS Code companion for Fieldnotes Lab. It manages the work around programming and supports independent algorithm practice. It does not autonomously implement projects or establish exam readiness.

Status: **In progress**, local 0.2.0. Linux desktop VS Code only. No Marketplace publication.

## Build And Install Locally

No VSIX is published in this repository. From this directory, install development
dependencies and build a package yourself for personal, noncommercial use:

```sh
bun install --frozen-lockfile
bun run typecheck
bun test tests
bun run package
code --install-extension ./fieldnotes-ai-0.2.0.vsix
```

Open the **root** of a trusted Fieldnotes Lab Git checkout, containing `config/lab.json`, `scripts/new.mjs`, and `projects/`. Click the notebook-shaped Fieldnotes activity-bar icon. A subfolder alone is intentionally not recognized. Reload the window after granting workspace trust or adding a new workspace folder.

Upgrade in place from 0.1.1, then reload the window. Existing version-1 private records, tasks, conversations, approvals and provider credentials are retained. Learning state is a validated additive optional record, not a reset. New broader proactive learning context requires its own project consent; old source-review approval does not grant it. The selected project/exercise is separate from whichever editor tab has focus.

## Start Learning In 0.2.0

Open your Fieldnotes Lab checkout as the trusted repository root.
Select **Programming Languages / Python Fundamentals** in Home & Laboratory.
Click **Start Learning**. Confirm local project-context observation once; the
project branch is `programming-languages/python-fundamentals`; inspect any branch
mismatch before choosing to continue on an integration checkout. The numbered exercises
in `exercises/INTRO.md` are discovered without copying text or changing documents.
The first unfinished or previously selected exercise is restored, with an objective
and resumable session. Existing manual setup remains available as an advanced action.

Read **View Exercise**, explain the requirement, and create its mapped source file
yourself. Fieldnotes never writes an implementation. **Ask Mentor** automatically
retrieves the active exercise, relevant source, confirmed profile, diagnostics,
actual exercise tests, recent evidence and relevant curriculum references. Manual
requests preview the exact context. **Inspect Learning Context** shows the local
inventory, retrieval failures and last request; mappings can be corrected explicitly.

Use **Provider Connection** for the existing supported ChatGPT setup. Separately
enable project-scoped proactive mentoring when wanted. Local observation is not
cloud permission. Defaults are 25 seconds quiet, at least 60 seconds between
automatic learning reviews, maximum 12/hour per project with retained attempt history. Controls
pause local observation or proactive sharing. Structured analysis may remain
silent; speculative inline questions never establish correctness or mastery.

**Run Exercise Tests** proposes an exact exercise-specific `python3 -m unittest`
command only after matching the explicit selector and test definition. Approve
it once per exercise; no silent reuse of exercise 1's command for exercise 2.
Save source before tests. Test output is associated with its source fingerprint;
later edits make it historical evidence, not a result for the new code.

**Finish Exercise** offers evidence review, your own explanation, a recorded recall
outcome, explicit completion (not mastery), and the next exercise without a new
form. **Finish Session** retains evidence and offers a reviewable journal draft;
only an approved append changes documentation. **Exam Practice** cancels inference,
hides assistance and blocks every manual/automatic model request while retaining
approved tests. Local state restores after a host restart. See [Usage](docs/USAGE.md).

## Retained From 0.1.1

The native Home overview now shows actual project, branch, session, provider/model, observation, task, review and draft state with a recommended next action. Git inspections and project selection do not open reports or steal editor focus. Start Study / Development Session uses one resumable, optional-field form. Finish Session shows evidence and explicit journal/next-session/exam/commit actions. Intentional previews share one text-only view rather than creating JSON editor tabs. Run Tests reuses configured authorization. Automatic reviews remain opt-in, wait for a quiet save, cancel on typing, and never open review documents.

## First Study Session

1. Select an algorithm project in Home / Laboratory. The overview shows expected/actual branch and Git safety. Use its recommended branch preparation action; no editor navigation switches Git branches.
2. Choose Start Study / Development Session. One form records exercise title, objective, problem, constraints, concepts, proposed approach and assistance mode. Save incomplete information and return through Edit Session Information. Mentor is the default.
3. Use Continue Development, Open Mentor or Run Tests from Home. Root infrastructure files and other editor tabs do not clear your selected development session. Implement the exercise yourself.
4. Connect ChatGPT through Provider connection, grant **ChatGPT plan usage**, select an available model and run the explicit verification request. This requires your interactive browser authorization. No live request has been verified during development.
5. Select code and use Fieldnotes actions in the editor context menu. Every manual model request previews its exact bounded context and requires approval. The deterministic mock is available only as an explicitly labeled testing choice.
6. Discuss, dismiss or convert speculative inline questions into virtual TODOs. Their ranges become stale after source changes.
7. Configure a narrowly scoped test executable and argument array, review and approve it, then run it. Start a session to retain test evidence.
8. Finish Session to stop its observation and view actual evidence, tests and unresolved tasks. Choose Prepare Journal Draft, inspect its exact text, then explicitly approve an append to `docs/LEARNING.md` or `research/LOG.md`.
9. Enter Exam practice to cancel/block all model requests and hide inline findings. Leave it explicitly before requesting post-exercise reviews.

## Build And Test

Requires Bun for development, Node.js 22+ for tooling, and a local Linux desktop VS Code 1.110+ with a Node 22+ extension host. Bun is **not** required in the installed extension host. `node` on PATH is needed for the repository's existing project/category scaffolder.

```sh
bun install --frozen-lockfile
bun run typecheck
bun test tests
bun run build
xvfb-run -a bun run test:host
bun run package
xvfb-run -a bun run test:package
```

Open this project directory in VS Code and use `.vscode/launch.json` for extension debugging against the surrounding Fieldnotes worktree. Build before starting the debugger. See [Usage](docs/USAGE.md), [Architecture](docs/ARCHITECTURE.md), [Security](docs/SECURITY.md), [Providers](docs/PROVIDERS.md), [Limitations](docs/LIMITATIONS.md), and the [development evidence log](research/LOG.md).

## Ownership

Original eligible contributions follow the Fieldnotes Lab All Rights Reserved policy in `LICENSE`; source visibility is not an open-source license. No exclusive ownership is asserted over AI-generated material where ownership has not been established. The unmodified official authentication SDK is separately licensed under the Sign-in with ChatGPT DevKit Noncommercial License v1.0 in `vendor/siwc/LICENSE`. Its interface use does not relicense independent Fieldnotes source. Runtime dependency notices are generated into `dist/THIRD_PARTY_NOTICES.txt` and included in the VSIX. No ChatGPT logos, fonts, React, server or database are bundled.

The SDK permits redistribution only for noncommercial purposes with its license
and applicable notices preserved. It grants no commercial-use or service-access
rights. This personal learning integration publishes source, not a Marketplace
release or a prebuilt VSIX; evaluate permissions separately before commercial use.
