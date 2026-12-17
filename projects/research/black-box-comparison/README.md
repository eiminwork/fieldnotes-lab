<img src="../../../assets/readme/research.svg" alt="Fieldnotes Lab / Research: questions and investigations" width="600">

<p><sub><a href="../../../README.md">Fieldnotes Lab</a> / <a href="../">Research</a> / Project notes</sub></p>

# Black-box comparison · Research 001

**Status: planned — implementation is the research exercise.**

## Research question
Can a bounded experiment find observable differences between two deterministic, stateless black-box functions more effectively than a baseline strategy?

## Contract
Two integer inputs in [-1,000,000, 1,000,000]; integer output. Budget: 10,000 input pairs (one execution of each box per pair). No source inspection by the algorithm. Synthetic fixtures are provided; avoid tailoring the algorithm to them. A counterexample establishes a difference on that input; no observed difference is not proof of equivalence.

## Run (Node 22.13+)
`npm start` runs the starter; `npm test` runs acceptance tests. Both intentionally fail until `src/compare.ts` is implemented. No dependencies to install. Node strips TypeScript types but does not type-check them.

## Your investigation
1. Implement bounded functional comparison and report actual inputs and outputs.
2. Compare your strategy against a reproducible baseline on multiple unseen fixtures.
3. Optionally add adaptive exploration, errors, median latency and variability. Keep performance runs separate from functional tests; report warmup, sample count and environment.
4. Optionally measure artifact size or resource use only where observable; function source length is not executable size.
5. Document hypotheses, methods, results and limitations. Do not claim to infer internal causes from outputs alone.

## Evidence
No experiments or benchmark results have been produced yet. See [research log](research/LOG.md).
