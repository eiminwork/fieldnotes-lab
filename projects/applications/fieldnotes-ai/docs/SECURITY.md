# Security And Privacy

## Permissions

Only explicitly recognized trusted local Linux Fieldnotes roots are activated. Workspace Trust is also rechecked in command handlers and before inference. Untrusted/remote/virtual workspaces do not execute repository subprocesses or transmit source. Native contributions may appear before recognition, but no handlers grant unrelated-workspace access.

Automatic local metadata inspection, editor association and explicitly started session observations require no model. Creating projects/categories/branches, changing branches, commits, pushes, permanent TODO comments and configuring tests require explicit modal approval. Journal writing requires its revision-scoped Approve And Append button on the exact preview. Manual inference retains exact-context preview and approval every time. Automatic reviews require separate project authorization and an active session. Run Tests is an explicit execution action reusing the previously approved exact command, without redundant per-run modal approval; changing the command requires new authorization. Existing scripts/tests are trusted executable code, not passive data.

Exam practice blocks new inference, cancels in-flight requests and hides inline annotations. Study modes never silently escalate. Leaving exam practice is an explicit mode choice. Mentor and Teacher restrictions are instructions, not a proof against solution leakage. Use disconnected or exam mode for strict independent work.

## Files And Context

Filesystem operations resolve repository/project boundaries and reject symlink path components, traversal, `.git` access and absolute relative-path inputs. Project metadata is shallowly read; historical inventories and unrelated source are not scanned. Learning context indexes at most 100 eligible files, 60 entries per conventional directory and one nested directory level. Regular files are limited to 32 KB (64 KB for the explicitly linked curriculum). Mapped source sent to the model is capped at 6,000 characters with a full-source hash. JSON request inputs have a hard 30,000-character cap; oversized requests fail visibly rather than silently truncating requirements into malformed JSON. Existing selected-source limits remain. Manual preview shows the exact input; Inspect Learning Context retains the last exact request in memory only.

Local learning observation and proactive cloud sharing have distinct project-scoped
consents. A prior 0.1.1 source-review opt-in cannot authorize the broader learning
payload. Proactive requests require both new learning authorization and the
existing cloud gate, a selected project, active session and non-Observer/non-Exam
mode. Pause controls cancel inference. Changed source, exercise, diagnostics,
selection or relevant documents invalidate requests before findings appear.
Structured model responses must echo exercise/snapshot IDs and use valid source
locations and supplied evidence references. They cannot dispatch actions, run
tests or approve anything. A silent response is valid. Invalid responses present
no finding and pause automatic analysis conservatively.

Only explicit `File:` and `Test selector:` data are interpreted. A supported
Python unittest command is constructed from fixed arguments after matching a
unique actual test method and filename; it still requires explicit approval.
Markdown shell snippets never become executable commands. Exercise-specific
approval is separate from old project-level commands. Test evidence is tagged
with the tested source snapshot and cannot establish correctness of later edits.
Changes to an approved test script still require the user's own trust decision:
approval authorizes the command, not an immutable sandboxed test binary.

Dotfiles, environment files, private-key/database files, credential/token paths, private/discovery/inventory paths, dependency folders and recognizable credential strings are rejected deterministically. This is a conservative heuristic, not data-loss prevention. Never approve a preview containing sensitive material. Free-form notes, source and test output may contain secrets the filter cannot recognize. Safe rendering is not a guarantee of harmless advice.

All webviews have `default-src 'none'`, nonce-only scripts/styles and no local resources. Messages require exact recognized shapes and bounded text. Session fields/modes are validated; incomplete data does not grant repository permissions. Preview actions are a closed local callback registry checked against the current revision, not a model-controlled command dispatcher. Duplicate/stale approvals and concurrent form submissions are rejected. Mentor sends/stream deltas are bound to their displayed project. Responses use `textContent`, not HTML or executable Markdown. Hovers use untrusted escaped Markdown. No generated links/commands execute automatically. Logs never deliberately record tokens. Provider errors are sanitized by the official SDK.

## Git

All subprocesses use argument arrays and `shell: false`. Branch names are checked against unsafe refs/options. Git mutations are serialized within this extension process for each root. Branch changes require a clean index/worktree, no recognized merge/rebase/cherry-pick/revert/bisect/sequencer/index-lock operation, a verified local target and no other worktree holding the branch. State is rechecked immediately before switching; Git itself supplies final lock/checkout protection. Untracked files block switching. There is no implicit stash, reset, forced checkout, force push, branch deletion, history rewrite, merge or automatic fetch.

Commit preparation requires explicit paths inside the active project and refuses pre-existing staged changes. Commit/push approvals are separate. Push requires a clean named branch with an existing origin upstream. No automatic upstream creation. Git hooks and configured Git executables may run under the user's existing configuration; inspect those before approving mutations. Deletions and untracked files need careful manual review. Synchronization guidance is observational, not automatic integration.

## Execution Limits

Commands have timeouts, output limits, cancellation and a minimal environment. Test processes have a 30-second limit and 64 KiB output limit. Linux process-group termination stops ordinary descendants. A deliberately daemonized child can escape a process group. Configured tests can access OS resources, network and files with the user's permissions. Git may use user-configured hooks/helpers. A malicious local process can race path checks or Git state rechecks. Different worktrees/processes are not globally locked by this extension. **This extension is not a comprehensive operating-system security sandbox.**

No credentials are read from Kilo, Codex, other extensions or unrelated home directories. VS Code SecretStorage security depends on the desktop credential backend and VS Code's implementation. Disconnect removes this SDK's selected credentials and attempts official revocation; if revocation fails, use ChatGPT settings. Private record reset does not delete the separate provider connection. Export before reset when recovery is needed. There is no automatic migration that silently deletes older data.
