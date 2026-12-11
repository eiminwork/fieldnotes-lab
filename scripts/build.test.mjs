import test from "node:test";
import assert from "node:assert/strict";
import { catalogue, validate, validateConfig, build, root } from "./build.mjs";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
test("catalogue resolves exact GitHub directory", async () => {
  const c = await catalogue(root, {
    GITHUB_REPOSITORY: "owner/lab",
    GITHUB_REF_NAME: "main",
  });
  assert.equal(
    c.projects[0].url,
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
});
