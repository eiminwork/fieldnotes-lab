<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/readme/banner-light.svg">
    <img alt="Fieldnotes Lab — independent engineering laboratory" src="assets/readme/banner.svg" width="100%">
  </picture>
</p>

<p align="center"><a href="https://eiminwork.github.io/fieldnotes-lab/"><strong>Explore the laboratory ↗</strong></a> · <a href="#research-spotlight">Research</a> · <a href="#development-workflow">Workflow</a> · <a href="#ai-usage--transparency">Transparency</a></p>

## 01 / The laboratory

I'm Benjamin, an IT student at HOGENT interested in software architecture, technical research and unconventional problem-solving. Fieldnotes Lab is my independent engineering notebook outside [NexusBloom](https://nexusbloom.dev).

It brings together small programming exercises, original experiments, research prototypes and applications. Not every project is novel, successful or production-ready. The purpose is to learn, investigate and make the process visible.

## 02 / Areas of exploration

<p align="center">
<a href="projects/algorithms/"><img src="assets/readme/algorithms.svg" width="48%" alt="Algorithms — logic and computation"></a>
<a href="projects/research/"><img src="assets/readme/research.svg" width="48%" alt="Research — questions and evidence"></a>
<a href="projects/experiments/"><img src="assets/readme/experiments.svg" width="48%" alt="Experiments — ideas and exploration"></a>
<a href="projects/applications/"><img src="assets/readme/applications.svg" width="48%" alt="Applications — engineering and creation"></a>
</p>

New areas can be introduced as my interests evolve. Each project is independent and can use its own languages, tools and dependencies.

## Research spotlight

### R001 / Black-box comparison

**Status: Planned** · TypeScript · Differential testing · Performance

> How effectively can two opaque implementations be compared under a finite test budget?

The initial objective is to discover observable differences, not prove universal equivalence. Future investigations may cover adaptive input selection, execution time, resource consumption and behavioral inference. The starter includes fixtures, acceptance tests and a research log; the comparison algorithm is intentionally left as an exercise. No results are claimed here.

[Explore the research project →](projects/research/black-box-comparison/)

## 03 / Research principles

| Principle | Practice |
| --- | --- |
| Curiosity | Investigate unfamiliar problems and alternatives. |
| Evidence | Separate observations, hypotheses and conclusions. |
| Rigor | Record methods, baselines, environments and limitations. |
| Adaptability | Reconsider ideas when evidence contradicts them. |
| Transparency | Document negative results and failed approaches. |

A successful finite test is evidence, not proof of universal correctness.

## Development workflow

Projects originate from long-lived area branches and are developed independently. Published work is integrated into `main`, where the website discovers its metadata.

```mermaid
flowchart LR
  P[algorithms/binary-search] --> A[area/algorithms]
  Q[research/black-box-comparison] --> R[area/research]
  A --> M[main]
  R --> M
  M --> W[Published catalogue]
```

Branch names illustrate the intended workflow, not necessarily existing branches. Keep area branches synchronized with `main` and preserve meaningful project history.

| Status | Meaning |
| --- | --- |
| Planned | Awaiting implementation |
| In progress | Active development or investigation |
| Completed | Defined objectives reached |
| Archived | Development stopped or superseded |

## AI usage & transparency

AI assisted in drafting and designing this README, creating its visual assets, and scaffolding the initial catalogue and research exercise. This initial assistance reduces setup time so I can focus on developing my own technical skills and investigations.

Project-specific AI assistance will be acknowledged where relevant. Generated suggestions are not verified findings. I remain responsible for technical decisions, implementation quality and research conclusions.

## 04 / Repository guide

<details>
<summary><strong>Repository structure and local setup</strong></summary>

```text
fieldnotes-lab/
├── assets/readme/       # Visual identity
├── config/lab.json      # Category configuration
├── projects/            # Independent implementations
├── scripts/             # Catalogue tooling
├── site/                # Static website
└── .github/workflows/   # Publishing pipeline
```

Use Node.js 22.13 or later. No additional npm dependencies are needed for the starter catalogue.

```sh
npm test
npm run build
npm start
```

Open http://localhost:4173. Set `repository` in `config/lab.json` to your GitHub owner/repo for local links; GitHub Actions supplies repository and branch information automatically.

</details>

<details>
<summary><strong>Creating categories and projects</strong></summary>

```sh
npm run new -- category compilers "Compilers"
npm run new -- project algorithms binary-search "Binary Search"
```

Edit each project's `project.json` and `README.md`, then add source files. Use globally unique lowercase hyphenated project IDs. Categories are configured locally in `config/lab.json`. Rebuild to discover changes.

</details>

<details>
<summary><strong>Publishing and licensing</strong></summary>

GitHub Pages uses the included Actions workflow to validate the catalogue and publish `dist/` from `main`. Enable **Settings → Pages → Source → GitHub Actions**. Exercise tests run independently of catalogue CI because the starter exercise intentionally fails until implemented.

Original contributions owned by Benjamin van Dijk are **All Rights Reserved**, subject to [the copyright policy](LICENSE). Public visibility is not a general reuse license; applicable law and GitHub's Terms of Service still apply. Third-party notices and licenses remain in force, and no exclusive ownership is asserted where authorship or rights are unestablished.

</details>

<p align="center"><img src="assets/readme/footer.svg" width="100%" alt="Always questioning. Always exploring."></p>
