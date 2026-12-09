# FIELDNOTES / LAB

> Ideas are only the beginning. Evidence is what makes them useful.

An independent engineering notebook by Benjamin: a growing collection of algorithms, experiments, applications and software research outside NexusBloom. Some work is practice. Some is exploratory. Some may fail. The goal is to make the reasoning, implementation and evidence visible, not to claim that every idea is novel.

## Explore

| Area | Purpose |
| --- | --- |
| [Algorithms](projects/algorithms/) | Fundamentals and implementation practice |
| [Research](projects/research/) | Questions, hypotheses and reproducible experiments |
| [Experiments](projects/experiments/) | Prototypes and unconventional approaches |
| [Applications](projects/applications/) | Independent tools and software |

### Research 001 — [Black-box comparison](projects/research/black-box-comparison/)

**Planned.** Investigate how two opaque programs can be compared under a finite test budget. The exercise includes synthetic fixtures, a TypeScript starter interface, acceptance tests and a research log. The comparison algorithm is intentionally unimplemented. No results are claimed.

## Catalogue website

A static, dependency-free project browser with search, category and status filters, sorting and links to the exact GitHub directory. It does not execute projects. Each project can use its own language and dependencies.

```sh
npm test
npm run build
npm start
```

Open http://localhost:4173. Use Node.js 22.13 or later for the exercise. No npm install is needed for the starter. For local GitHub links, set `repository` to your actual `owner/repo` in `config/lab.json`. GitHub Actions supplies the repository and branch automatically.

## Add categories and projects

```sh
npm run new -- category systems "Systems engineering" "Infrastructure and distributed systems"
npm run new -- project systems message-queue "Message queue experiment"
```

Edit the generated `project.json` and README; add source files. Rebuild the catalogue. You can also edit `config/lab.json` and create directories manually. The category folder determines the category. Use globally unique lowercase hyphenated project IDs. Each project must have `project.json` and `README.md`. Supported statuses: Planned, In progress, Completed, Archived. Category creation happens locally in the repository, not through a public website editor.

## Research standards

Record the problem, assumptions, alternatives, method, baseline, environment, findings and limitations. Separate observations from hypotheses. Report negative results and failed approaches. Link relevant sources and acknowledge assistance where used. A successful finite test is evidence, not proof of universal correctness.

## Publish

Create an empty public GitHub repository, push this folder to `main`, then select **Settings → Pages → Source → GitHub Actions**. The included workflow validates the catalogue and publishes `dist/`. Exercise acceptance tests are separate from the website CI because they intentionally fail until the exercise is solved.

## Repository map

- `config/lab.json` — categories and repository settings
- `projects/<category>/<project>/` — independent projects
- `site/` — static catalogue interface
- `scripts/` — discovery, scaffolding, tests and local preview
- `.github/workflows/pages.yml` — publishing pipeline

## Licensing

No blanket open-source license has been selected. Choose a license before publishing if you want to grant reuse rights. Individual projects may have their own licensing requirements.
