# Personal Laboratory Integration Record

Publication edition: 16 December 2026. Local preparation was reviewed first;
the owner subsequently authorized topic-branch pushes and PR-based publication.
This records source integration and validation, not student mastery, scientific
novelty or live-model teaching quality.

## Topic Publication

| Topic branch | Source commits | Pull request |
| --- | --- | --- |
| `chore/programming-languages-category` | `5ea8316` | [#9](https://github.com/eiminwork/fieldnotes-lab/pull/9) |
| `programming-languages/python-fundamentals` | `cd697f7`, `c67e782` | [#10](https://github.com/eiminwork/fieldnotes-lab/pull/10) |
| `applications/fieldnotes-ai` | `f95dd7e`, `3586c27` | [#11](https://github.com/eiminwork/fieldnotes-lab/pull/11) |
| `chore/portable-editor-config` | `6e88eb6` | [#12](https://github.com/eiminwork/fieldnotes-lab/pull/12) |

These four PRs were merged in order before final personal-site publication.
The existing local `integration/personal-laboratory` history was preserved,
including `4eca919`, `f002262`, `7b4d85b`, `a5ce3f9`, `d6a1f57` and `c08b6ae`.
The owner's later edits were recorded in `cebcc7b`. The topic PR history was then
merged back into the integration branch non-destructively in `5883bc5`.
Equivalent source copies reconciled without conflicting implementation changes.
The final integration branch is published and brought to main through its own PR,
not a direct main push. The final main SHA and actual Pages workflow result must
be read from GitHub after that PR merges, not inferred from a local build.

Baseline main before publication was
`3840270f1e809f134755c4473c162a0d1645cd0c`. Effective author and committer were
verified as `eiminwork` using the existing configured personal email; Git identity
configuration was not changed. No force-push, destructive reset or bypass of
branch protections was used. GitHub reported main unprotected with no required
status checks; scoped validation was still performed before merges.

## Website And Writing

The site retains its dark green visual language, static build, searchable
catalogue and GitHub project-detail convention. There is no new framework,
backend, CMS or website dependency. Its six pages are Home, About, Philosophy,
Laboratory, Learning and Connect. Journal was removed at the owner's request;
public project logs remain alongside their source and are linked from Learning.

The maintained writing sources are `docs/about.md` and
`docs/philosophy/connectivity.md`. The latter contains the preface, seventeen
chapters, closing reflection, working-definition caveats and revision history.
Two original SVG illustrations clarify relationship distinctions and structural
reachability without propagating influence; they are not empirical findings.
Contents, chapter-return links, HTML and downloadable Markdown copies are built
from the sources. The small renderer escapes raw HTML and handles the owner's
spaced, indented question list. It is not a general-purpose Markdown engine.

The owner's biographical correction, personal wording, revised project
descriptions, public contact email and learning-record cleanup are preserved.
Contact wording was made consistent with that explicitly supplied email. No
phone number or invented professional profile was added. Editorial assistance is
disclosed, and the publication date is 16 December 2026. No fabricated citations
or academic literature review were introduced.

## Validation

The final site checks were rerun after the owner's revisions, Journal removal
and topic reconciliation. Commands are scoped to the catalogue/site or the
extension, not recursive discovery through historical projects.

| Check | Result |
| --- | --- |
| Root `npm test` | 6 passed: metadata/category tests, static article integrity, escaping/duplicate anchors and spaced/indented list rendering |
| `npm run build` | Passed; 6 actual projects across all 6 configured categories |
| Article integrity | Complete renderer output present; downloadable copies match Markdown bytes; contents anchors have targets |
| Browser rendering | All 6 pages at 1440, 390 and 320 CSS pixels; no horizontal overflow or JavaScript page errors |
| Accessibility | 18 axe-core WCAG A/AA page/viewport checks, zero detected violations |
| Interaction | Skip-to-content focus, philosophy chapter/contents links, Python filtering, search and Archived filtering passed |
| Links | 62 collected targets checked; local links/assets returned 200, fragment targets exist, GitHub source URLs returned 200; owner-supplied mailto syntax checked |
| GitHub Pages base path | Navigation, assets, catalogue fetch and article links exercised under `/fieldnotes-lab/` |
| Extension `bun run typecheck` | Passed |
| Extension `bun test tests` | 54 passed, 0 failed, 282 assertions across 6 files |
| Extension `bun run build` | Passed; actual runtime dependency notices generated |
| `xvfb-run -a bun run test:host` | Both isolated VS Code hosts exited 0 with workflow and full restart-restoration completion markers |
| Portable CMake setting | Valid JSON and existing `CMakeLists.txt` target verified |
| Source preservation | Extension implementation/tests/vendor and Python exercise/test source unchanged |
| Authored whitespace | Passed; full branch check flags existing whitespace in unmodified vendored third-party notices, deliberately preserved byte-for-byte |
| Historical projects | No implementation or status changes to Black-box Comparison, Neaigon, Oracle or Chronicles of the Weave |

The source-topic catalogue builds also passed their original four scoped tests
before publication. An earlier eager article-module import broke the extension
scaffolder fixture; loading presentation code only inside the website build fixed
that separation, and the full relevant suites were rerun. The earlier inline-link
accessibility issue was corrected with an underline. The final navigation has no
links to the removed Journal page.

Browser automation and screenshots are temporary local tooling under `/tmp/kilo`,
not repository dependencies or release artifacts. Installed Chromium was used
because the integrated browser's configured Chrome was unavailable. Automated
accessibility and emulated viewports are not physical-device or full screen-reader
testing. VS Code emitted environment, GPU and deprecation warnings; assertion
markers and successful host exits establish the scoped result.

No Python acceptance tests were run: implementations remain intentionally absent.
No missing exercise was generated, no learning attempt fabricated and no mastery
claimed. The 54-project curriculum remains seven supplemental Python projects and
47 course-derived algorithm projects, with only Python Fundamentals activated.
Future course-derived entries still require their existing private-specification
verification; inaccessible private material was not newly certified.

No live provider sign-in, authorization, inference or real-model teaching quality
was verified. No complete prompt-injection defense or OS sandbox is claimed.
No new VSIX was packaged, installed or distributed during this publication;
historical installed-package evidence remains dated in the extension's log.

## Ownership And Exclusions

Root ownership and project notices remain intact. The SDK's unmodified provenance,
noncommercial license and third-party notices remain present. No commercial-use,
plan-eligibility or service-access permission is inferred. The runtime bundle's
dependency closure includes OpenAI (Apache-2.0), jose and proper-lockfile (MIT),
graceful-fs (BlueOak-1.0.0), retry (MIT) and signal-exit (ISC); the build includes
their actual license/notice texts. Source publication is not commercial legal
clearance or a binary release.

No credentials, provider/session exports, private course PDFs, instructor-owned
materials, `node_modules`, generated bundles, caches or VSIX files are added.
The debugger `launch.json` is intentional portable source configuration.
The CMake setting is published as `${workspaceFolder}/projects/research/neaigon-cpp`,
not conflicting absolute paths from different checkouts. Original absolute-path
editor overrides remain local. NexusBloom remains independent and unimported.

Original Python and extension preparation is retained in their first source
commits, with public setup refinements and the owner's learning-template cleanup
in separate commits. Earlier local preparation evidence is available in Git
history. No real student journal entries were removed.

## Worktrees And Preview

The primary, category, Python, extension and integration worktrees remain in
place, along with three clean detached pooled worktrees. A separate temporary
tooling worktree hosts `chore/portable-editor-config`; no ongoing worktree was
removed or cleaned. Source that was previously untracked in Python and the
extension is now committed and published. Original local editor overrides and
ignored validation artifacts are not public source. A named targeted stash
temporarily protects the integration editor override while upstream settings
are reconciled; it is restored after source publication.

From a checkout, run `npm test`, `npm run build`, then `npm start` and visit
http://localhost:4173/fieldnotes-lab/. Review changes from the original baseline
with `git diff 3840270...integration/personal-laboratory`.

Public routes:

- https://eiminwork.github.io/fieldnotes-lab/
- https://eiminwork.github.io/fieldnotes-lab/about.html
- https://eiminwork.github.io/fieldnotes-lab/philosophy.html
- https://eiminwork.github.io/fieldnotes-lab/laboratory.html
- https://eiminwork.github.io/fieldnotes-lab/learning.html
- https://eiminwork.github.io/fieldnotes-lab/connect.html

The existing `Publish lab` workflow deploys merged main. Its actual final run and
live routes are checked after the final merge; this source record does not claim
that a pending workflow has already succeeded. An employer will discover a
developing student, personal values, substantial philosophical writing and
inspectable work with explicit status and evidence boundaries, not a fictional
senior identity or a claim that AI-assisted output demonstrates personal mastery.
