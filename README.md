<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/banner.svg">
  <img alt="Fieldnotes Lab: the freedom to create. Benjamin's personal laboratory for ideas, craft and life." src="assets/readme/banner-light.svg" width="1200">
</picture>

# Fieldnotes Lab

**A personal laboratory, not a finished portrait.**

I'm Benjamin, a 19-year-old second-year Applied Computer Science student at HOGENT
in Belgium. Fieldnotes is where I explore software, strengthen my independent
programming abilities, investigate questions and record what I learn. I'm interested
in abstraction and interconnected systems, but also in music, craftsmanship,
collaboration and a peaceful, meaningful life.

[Visit the website](https://eiminwork.github.io/fieldnotes-lab/) ·
[About me](https://eiminwork.github.io/fieldnotes-lab/about.html) ·
[The Philosophy of Connectivity](https://eiminwork.github.io/fieldnotes-lab/philosophy.html) ·
[Laboratory](https://eiminwork.github.io/fieldnotes-lab/laboratory.html) ·
[Connect](https://eiminwork.github.io/fieldnotes-lab/connect.html)

## On The Workbench

| Work | What it represents |
| --- | --- |
| [Python and CCSA](docs/curricula/python-and-ccsa.md) | A roadmap of 54 proposed learning projects. Only [Python Fundamentals](projects/programming-languages/python-fundamentals/) is activated, with original exercises and tests, no supplied solutions and no claimed mastery. |
| [Fieldnotes AI 0.2.0](projects/applications/fieldnotes-ai/) | AI-assisted development of a contextual VS Code learning companion. Source and local build instructions, not a published VSIX or Marketplace release. Deterministic mock evidence is not live-provider verification. |
| [Black-box Comparison](projects/research/black-box-comparison/) | An ongoing investigation into observable differences, not proof of universal equivalence. |

Historical [Neaigon](projects/research/neaigon-cpp/), [Oracle](projects/applications/oracle/)
and [Chronicles of the Weave](projects/game-development/chronicles-of-the-weave/)
retain their archived status, recovery logs and limitations. Static inspection is
not runtime verification. NexusBloom remains independent and is not imported here.

### Explore By Area

| Foundations | Exploration | Creation |
| --- | --- | --- |
| [Algorithms](projects/algorithms/) | [Research](projects/research/) | [Applications](projects/applications/) |
| [Programming Languages](projects/programming-languages/) | [Experiments](projects/experiments/) | [Game Development](projects/game-development/) |

Projects retain their own dependencies and documentation. **Planned**, **In progress**,
**Completed** and **Archived** describe different metadata states, not measures of
personal mastery. A category's presence does not imply it contains an active project.

## The Person And The Perspective

The maintained sources are [the personal introduction](docs/about.md) and
[The Philosophy of Connectivity](docs/philosophy/connectivity.md). The latter is a
substantial personal philosophy, not peer-reviewed research or a claim of scientific
novelty. The personal introduction was published on 16 December 2026;
the philosophy's Edition 2.0 was published on 17 December 2026.

Developed from my own reflections and discussions, with AI-assisted organization
and editorial refinement. Project-specific AI assistance and evidence boundaries
are documented alongside the work. AI use must not substitute for my understanding.

## Working Locally

Use **Node.js 22.13 or later**. The static website has no framework, backend or extra
runtime dependency. From the repository root:

```sh
npm test
npm run build
npm start
```

Preview at <http://localhost:4173/fieldnotes-lab/>; the root URL also works. To run
a second preview, use `PORT=4180 npm start`. Navigation and assets are relative for
GitHub Pages' project base path. Project-detail links lead to source on GitHub.

Edit article Markdown, not generated `dist/` HTML. Website styles and illustrations
live in `site/`; the original, self-contained README SVGs live in `assets/readme/`.
The banners have explicit light/dark variants; category headers and the closing
note adapt to the viewer's color scheme. No remote fonts, badges or image services
are needed. Keep actual project status and ownership notices visible when editing.

<details>
<summary><strong>Adding projects, categories and contributions</strong></summary>

```sh
npm run new -- category compilers "Compilers"
npm run new -- project algorithms binary-search "Binary Search"
```

Categories live in `config/lab.json`; each project needs valid `project.json` and
`README.md` files. Use globally unique lowercase hyphenated IDs. Future curriculum
entries stay planned in the roadmap until intentionally activated. Run only scoped
project tests; Python exercises deliberately fail until independently implemented.

Project branches conventionally use `<category>/<project>`, with area branches
where useful. Preserve meaningful history and user work. The personal edition was
prepared on `integration/personal-laboratory`; category, Python, extension and
portable editor work were published through separate topic PRs. See the
[integration record](docs/integration-review.md) for evidence and exclusions.

Refresh remote state, validate intended changes and follow the repository's
review/CI process before integrating into `main`. Never force-push shared history,
discard local work or publish unrelated material just because a branch exists.
The [Pages workflow](.github/workflows/pages.yml) builds and deploys merged `main`;
verify the workflow and public routes after publication.

</details>

## Ownership And Boundaries

Original eligible contributions owned by Benjamin van Dijk are **All Rights
Reserved**, subject to [the ownership policy](LICENSE). Public visibility is not a
general reuse license. No exclusive ownership is asserted where authorship or
rights are unestablished, or over established concepts and third-party work.

Third-party licenses and notices remain in force. Fieldnotes AI's authentication
SDK has a separate noncommercial license; commercial rights and service access
must not be inferred. Its build generates runtime dependency notices. No VSIX,
dependencies, credentials or private session records are committed. Course PDFs
and instructor-owned materials remain private and with their rights holders.

Technical discussions can use the existing [issue tracker](https://github.com/eiminwork/fieldnotes-lab/issues).
Contributions remain subject to the laboratory's scope and ownership boundaries.

<img src="assets/readme/footer.svg" alt="I am still learning. There is a great deal left to explore." width="1200">
