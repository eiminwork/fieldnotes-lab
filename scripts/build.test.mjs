import test from "node:test";
import assert from "node:assert/strict";
import { catalogue, validate, validateConfig, build, root } from "./build.mjs";
import { readFile, mkdtemp, mkdir, writeFile, rm, stat, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { articleMarkdown } from "./articles.mjs";
test("catalogue resolves exact GitHub directory", async () => {
  const c = await catalogue(root, {
    GITHUB_REPOSITORY: "owner/lab",
    GITHUB_REF_NAME: "main",
  });
  assert.equal(
    c.projects.find((p) => p.id === "black-box-comparison").url,
    "https://github.com/owner/lab/tree/main/projects/research/black-box-comparison",
  );
});
test("invalid project and duplicate category rejected", () => {
  assert.throws(() => validate({ id: "wrong" }, "example"));
  assert.throws(() =>
    validateConfig({
      categories: [
        { id: "a", label: "A" },
        { id: "a", label: "B" },
      ],
    }),
  );
});
test("new categories discovered without changing site", async () => {
  const d = await mkdtemp(path.join(os.tmpdir(), "lab-"));
  try {
    await mkdir(path.join(d, "config"));
    await mkdir(path.join(d, "projects/new/example"), { recursive: true });
    await writeFile(
      path.join(d, "config/lab.json"),
      JSON.stringify({ categories: [{ id: "new", label: "New" }] }),
    );
    await writeFile(
      path.join(d, "projects/new/example/project.json"),
      JSON.stringify({
        id: "example",
        title: "Example",
        summary: "Test",
        status: "Planned",
        languages: [],
        tags: [],
      }),
    );
    await writeFile(
      path.join(d, "projects/new/example/README.md"),
      "# Example",
    );
    assert.equal((await catalogue(d, {})).projects[0].category, "new");
  } finally {
    await rm(d, { recursive: true, force: true });
  }
});
test("static build emits catalogue and no execution demos", async () => {
  await build();
  const data = JSON.parse(
    await readFile(path.join(root, "dist/catalog.json"), "utf8"),
  );
  assert.ok(data.projects.length);
  assert.equal(data.projects[0].demo, undefined);
  const pages = ["index", "about", "philosophy", "laboratory", "learning", "connect"];
  for (const name of pages) {
    const html = await readFile(path.join(root, `dist/${name}.html`), "utf8");
    assert.match(html, /aria-label="Main navigation"/);
    assert.match(html, /id="content"/);
    assert.doesNotMatch(html, /<!-- navigation -->/);
    assert.doesNotMatch(html, /<!-- footer -->/);
    assert.match(html, /class="site-footer"/);
    assert.match(html, /content="#f5f2e9"/);
    assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/);
    assert.doesNotMatch(html, /href="journal\.html"/);
  }
  for (const [file, source] of [["about", "docs/about.md"], ["philosophy", "docs/philosophy/connectivity.md"]]) {
    const html = await readFile(path.join(root, `dist/${file}.html`), "utf8");
    const markdown = await readFile(path.join(root, source), "utf8");
    assert.equal(await readFile(path.join(root, "dist", source), "utf8"), markdown);
    const rendered = articleMarkdown(markdown.slice(markdown.indexOf("\n## ") + 1));
    assert.ok(html.includes(rendered.html), "All manuscript chapters must appear in generated article");
    assert.match(html, /id="article-body"/);
    assert.match(html, /class="editorial-disclosure"/);
    assert.match(html, /Developed from my own reflections and discussions/);
    for (const heading of rendered.headings) {
      assert.ok(html.includes(`href="#${heading.id}"`));
      assert.ok(html.includes(`id="${heading.id}"`));
    }
  }
});
test("article renderer groups spaced and indented Markdown list items", () => {
  const { html } = articleMarkdown("## Questions\n\n - First question?\n\n - Second question?\n\nClosing reflection.");
  assert.match(html, /<ul><li>First question\?<\/li><li>Second question\?<\/li><\/ul>/);
  assert.match(html, /<p>Closing reflection\.<\/p>/);
});
test("article renderer escapes HTML and rejects duplicate anchors", () => {
  const rendered = articleMarkdown("# Title\n\n## Chapter\n\n<script>alert(1)</script>");
  assert.match(rendered.html, /&lt;script&gt;/);
  assert.doesNotMatch(rendered.html, /<script>/);
  assert.throws(() => articleMarkdown("## Same\n\n## Same"), /Duplicate/);
});
test("README local links and images resolve from their document directories", async () => {
  const data = await catalogue();
  const files = ["README.md", ...data.projects.map((project) => `${project.path}/README.md`)];
  for (const file of files) {
    const markdown = await readFile(path.join(root, file), "utf8");
    for (const match of markdown.matchAll(/\]\(([^)]+)\)|\b(?:href|src|srcset)="([^"]+)"/g)) {
      const target = match[1] || match[2];
      if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
      await assert.doesNotReject(stat(path.resolve(root, path.dirname(file), target.split("#")[0])), `${file}: ${target}`);
    }
  }
});
test("README illustrations are accessible self-contained SVGs", async () => {
  for (const name of (await readdir(path.join(root, "assets/readme"))).filter((file) => file.endsWith(".svg"))) {
    const svg = await readFile(path.join(root, "assets/readme", name), "utf8");
    assert.match(svg, /role="img" aria-labelledby="title desc"/, name);
    assert.match(svg, /<title id="title">[^<]+<\/title>/, name);
    assert.match(svg, /<desc id="desc">[^<]+<\/desc>/, name);
    assert.doesNotMatch(svg, /<script|<foreignObject|<image\b|\bon\w+\s*=|@import|(?:href|src)=["'](?!#)/i, name);
    assert.doesNotMatch(svg, /INDEPENDENT\s+ENGINEERING\s+LAB/, name);
  }
});
