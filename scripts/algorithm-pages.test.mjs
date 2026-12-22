import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { algorithmMarkdown, buildAlgorithmPages } from "./algorithm-pages.mjs";
import { page } from "./articles.mjs";

test("README sections, fenced pseudocode and complexity tables render as semantic HTML", () => {
  const markdown = '# Example\n\n## Explanation\n\nMy **own** explanation with `state`.\n\n<!-- Fill in yourself. -->\n\n## Pseudocode\n\n```text\nfirst step\n\nif a < b:\n    next step\n```\n\n## Time Complexity\n\n| Case | Bound | Reason |\n| --- | --- | --- |\n| Best | | |\n| Worst | O(n) | At most n steps |\n';
  const result = algorithmMarkdown(markdown);
  assert.equal(result.headings.length, 3);
  assert.match(result.html, /<strong>own<\/strong>/);
  assert.match(result.html, /<code>state<\/code>/);
  assert.match(result.html, /<pre><code class="language-text">first step\n\nif a &lt; b:\n    next step<\/code><\/pre>/);
  assert.match(result.html, /<th scope="col">Bound<\/th>/);
  assert.match(result.html, /<td>Best<\/td><td><\/td><td><\/td>/);
  assert.match(result.html, /aria-label="Time Complexity table"/);
  assert.doesNotMatch(result.html, /Fill in yourself|<h1/);
});

test("README HTML is escaped and unsafe link schemes are never executable", () => {
  const { html } = algorithmMarkdown('## Safety\n\n<script>alert(1)</script>\n\n[Unsafe](javascript:alert) [Data](data:text/html,test) [External](https://docs.python.org/3/) [Section](#safety)\n\n```html\n<img src=x onerror=alert(1)>\n```');
  assert.doesNotMatch(html, /<script|<img|href="javascript:|href="data:/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /href="https:\/\/docs.python.org\/3\/"/);
  assert.match(html, /href="#safety"/);
});

test("the author's line breaks and compact trace tables survive section extraction", () => {
  const { sections, html } = algorithmMarkdown('## Contract And Assumptions\n\n### Input\n**Type**: array<br>**Conditions**: any order\n\n## Manual Trace And Examples\n\n### Example\n**Trace**:\n|#|i|value|\n|---|---|---|\n|1|0|8|\n');
  assert.match(html, /<strong>Type<\/strong>: array<br><strong>Conditions<\/strong>/);
  assert.equal(sections.length, 2);
  assert.deepEqual(sections[1].tables[0].rows, [["1", "0", "8"]]);
  assert.match(sections[1].source, /\|1\|0\|8\|/);
  const unsafe = algorithmMarkdown('## Text\n\n<br onclick="bad()"><img src=x>');
  assert.doesNotMatch(unsafe.html, /<br onclick|<img/);
});

test("duplicate headings get unique anchors and ordered/unordered lists retain their structure", () => {
  const { html, headings } = algorithmMarkdown('## Example\n\n- One\n- Two\n\n## Example\n\n1. First\n2. Second\n');
  assert.deepEqual(headings.map(h => h.id), ["example", "example-2"]);
  assert.match(html, /<ul><li>One<\/li><li>Two<\/li><\/ul>/);
  assert.match(html, /<ol><li>First<\/li><li>Second<\/li><\/ol>/);
});

test("nested algorithm pages keep navigation and stylesheet within the repository subpath", () => {
  const html = page("Example", "Description", "<p>Notes</p>", "laboratory.html", "../");
  assert.match(html, /href="\.\.\/style.css"/);
  assert.match(html, /href="\.\.\/laboratory.html" aria-current="page"/);
  assert.doesNotMatch(html, /href="[^\"]*algorithms.html"/);
  assert.match(html, /href="\.\.\/connect.html"/);
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/);
});

test("algorithm pages read the actual README on every build without copying source or reading historical projects", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "algorithm-pages-"));
  try {
    const dest = path.join(root, "dist");
    await mkdir(dest);
    const projects = ["example", "other"].map(id => ({ id, title: id, category: "algorithms", path: `projects/algorithms/${id}`, summary: "Independent study", status: "Planned", languages: ["Python"], url: `https://github.com/owner/lab/tree/area%2Falgorithms/projects/algorithms/${id}` }));
    for (const project of projects) {
      await mkdir(path.join(root, project.path), { recursive: true });
      await writeFile(path.join(root, project.path, "README.md"), "# Title\n\n## Explanation\n\nActual README content.\n\n[next](../other/README.md) [source](src/solution.py) [private](../../private/secret.txt)\n\n## Time Complexity\n\n| Case | Bound | Reason |\n| --- | --- | --- |\n| Best | O(7) | Synthetic author value |\n");
    }
    const data = { repository: "owner/lab", branch: "area/algorithms", projects: [...projects, { id: "historical", category: "research", path: "DO-NOT-READ" }] };
    const links = await buildAlgorithmPages(root, dest, data);
    assert.match(links, /href="algorithms\/example.html"/);
    assert.doesNotMatch(links, /<script|DO-NOT-READ/);
    await assert.rejects(readFile(path.join(dest, "algorithms.html")), { code: "ENOENT" });
    let html = await readFile(path.join(dest, "algorithms/example.html"), "utf8");
    assert.match(html, /Actual README content/);
    assert.match(html, /href="other.html"/);
    assert.match(html, /blob\/area%2Falgorithms\/projects\/algorithms\/example\/src\/solution.py/);
    assert.doesNotMatch(html, /href="[^\"]*secret/);
    assert.match(html, />View on GitHub /);
    assert.match(html, /complexity-overview/);
    assert.match(html, /O\(7\)/);
    assert.match(html, /Synthetic author value/);
    assert.match(html, /Recorded bounds, not independently verified/);
    assert.match(html, /src="\.\.\/algorithm.js"/);
    assert.doesNotMatch(html, /unfinished worksheet/);
    await writeFile(path.join(root, projects[0].path, "README.md"), "# Title\n\n## Explanation\n\nUpdated independently written content.\n");
    await buildAlgorithmPages(root, dest, data);
    html = await readFile(path.join(dest, "algorithms/example.html"), "utf8");
    assert.match(html, /Updated independently written content/);
    assert.doesNotMatch(html, /Actual README content/);
    await writeFile(path.join(root, projects[0].path, "README.md"), '# Title\n\n## Explanation\n\n<!-- Fill in yourself. -->\n\n## Contract And Assumptions\n\n### Input\n\n**Type**:\n<!-- Fill in yourself. -->\n\n**Conditions**:\n<!-- Fill in yourself. -->\n\n## Manual Trace And Examples\n\n### Typical Case\n\n**Start**:\n<!-- Fill in yourself. -->\n\n**Trace**:\n\n| Step | State |\n| --- | --- |\n\n**Result**:\n<!-- Fill in yourself. -->\n');
    await buildAlgorithmPages(root, dest, data);
    html = await readFile(path.join(dest, "algorithms/example.html"), "utf8");
    assert.match(html, /unfinished worksheet/);
    assert.match(html, /contract-grid/);
    await assert.rejects(readFile(path.join(dest, "algorithms/src/solution.py")));
    await rm(path.join(root, projects[0].path, "README.md"));
    await writeFile(path.join(root, "private.md"), "Private data must not be published");
    await symlink(path.join(root, "private.md"), path.join(root, projects[0].path, "README.md"));
    await assert.rejects(buildAlgorithmPages(root, dest, data), /Unsafe algorithm README/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
