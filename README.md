<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/banner-light.svg">
    <img alt="Fieldnotes Lab: Benjamin's personal laboratory" src="assets/readme/banner.svg" width="100%">
  </picture>
</p>

# The freedom to create.

I'm Benjamin, a 19-year-old second-year Applied Computer Science student at HOGENT
in Belgium. Fieldnotes is my personal laboratory: a place to explore software,
strengthen my independent programming abilities, investigate questions and record
what I learn. I'm interested in abstraction and interconnected systems, but also
in music, craftsmanship, collaboration and a peaceful, meaningful life.

[Website](https://eiminwork.github.io/fieldnotes-lab/) ·
[About me](https://eiminwork.github.io/fieldnotes-lab/about.html) ·
[The Philosophy of Connectivity](https://eiminwork.github.io/fieldnotes-lab/philosophy.html) ·
[Laboratory](https://eiminwork.github.io/fieldnotes-lab/laboratory.html) ·
[Connect](https://eiminwork.github.io/fieldnotes-lab/connect.html)

These links target the existing public site. The personal-page edition is prepared
locally for review and is not published until explicitly approved.

## The Work

- [Python and CCSA curriculum](docs/curricula/python-and-ccsa.md): 54 proposed learning projects; only [Python Fundamentals](projects/programming-languages/python-fundamentals/) is activated. Original exercises and tests, no supplied solutions or claimed mastery.
- [Fieldnotes AI 0.2.0](projects/applications/fieldnotes-ai/): AI-assisted development of a contextual VS Code learning companion. Source and local build instructions; no published VSIX or Marketplace release. Deterministic mock evidence is not live-provider verification.
- [Black-box Comparison](projects/research/black-box-comparison/): an ongoing investigation, not proof of universal equivalence.
- Historical [Neaigon](projects/research/neaigon-cpp/), [Oracle](projects/applications/oracle/) and [Chronicles of the Weave](projects/game-development/chronicles-of-the-weave/) retain their archived status, recovery logs and limitations. Static inspection is not runtime verification.

The catalogue recognizes `algorithms`, `programming-languages`, `research`,
`experiments`, `applications` and `game-development`. Projects are independent and
retain their own dependencies. Planned, In progress, Completed and Archived are
distinct metadata states, not measures of personal mastery. NexusBloom remains
independent and is not imported here.

## Personal Writing

The maintained sources are [the personal introduction](docs/about.md) and
[The Philosophy of Connectivity](docs/philosophy/connectivity.md). The latter is
a substantial personal philosophy, not peer-reviewed research or a claim of
scientific novelty. The build generates the articles, contents and navigation
from these sources. Edit Markdown, not generated `dist/` HTML. Original diagrams
live in `site/diagrams/`.

Developed from my own reflections and discussions, with AI-assisted organization
and editorial refinement. Project-specific AI assistance and evidence boundaries
are documented alongside the work. AI use must not substitute for my understanding.

## Development

Use Node.js 22.13 or later. The static site needs no framework, backend or extra
runtime dependency. From the repository root:

```sh
npm test
npm run build
npm start
```

Preview at <http://localhost:4173/fieldnotes-lab/>. The root URL works too. All
website navigation and assets are relative so GitHub Pages' project base path is
preserved. The laboratory's source/detail links lead to project documentation on
GitHub, as before. New source links will resolve publicly only after publication.

```sh
npm run new -- category compilers "Compilers"
npm run new -- project algorithms binary-search "Binary Search"
```

Categories live in `config/lab.json`; each project needs valid `project.json` and
`README.md` files. Use globally unique lowercase hyphenated IDs. Future curriculum
entries stay planned in the roadmap until intentionally activated. Run only scoped
project tests; Python exercises deliberately fail until independently implemented.

## Integration Boundaries

See the [local integration review](docs/integration-review.md) for preview routes,
validation evidence, exclusions and the approval-gated publication sequence.

Project branches conventionally use `<category>/<project>`, with area branches
where useful. Preserve meaningful history and user work. The current dedicated
local integration branch is `integration/personal-laboratory`; `main` and the
development worktrees are not changed by its preparation. No area branch is needed
for this isolated review. Do not publish unfinished or unrelated work merely
because a local branch exists.

Only after explicit approval: refresh remote state, revalidate the integration,
use the repository's required review/CI process, then integrate into `main` without
force-pushing. `.github/workflows/pages.yml` builds and deploys `main` through GitHub
Pages. No deployment is triggered during local preparation. Before publication,
record the actual publication date in `scripts/articles.mjs` and the manuscript's
revision history, and update this pending-publication note.

## Ownership And Contributions

Original eligible contributions owned by Benjamin van Dijk are **All Rights
Reserved**, subject to [the ownership policy](LICENSE). Public visibility is not a
general reuse license. No exclusive ownership is asserted where authorship or
rights are unestablished, or over established concepts and third-party work.

Third-party licenses and notices remain in force. Fieldnotes AI's vendored
authentication SDK has a separate noncommercial license; commercial rights and
service access must not be inferred. Its build generates runtime dependency
notices; no VSIX, dependencies or private state is committed. Course PDFs,
instructor-owned materials, credentials and private session records stay out of
public source. Technical discussions can use the existing
[GitHub issue tracker](https://github.com/eiminwork/fieldnotes-lab/issues); changes
remain subject to the laboratory's scope and ownership boundaries.
