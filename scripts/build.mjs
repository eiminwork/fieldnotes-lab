import { readdir, readFile, writeFile, cp, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const root = fileURLToPath(new URL("../", import.meta.url));
export const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const statuses = ["Planned", "In progress", "Completed", "Archived"];
export const json = async (p) => JSON.parse(await readFile(p, "utf8"));
export function validateConfig(c) {
  if (!Array.isArray(c.categories) || !c.categories.length)
    throw Error("Categories required");
  const seen = new Set();
  for (const x of c.categories) {
    if (!slug.test(x.id) || seen.has(x.id) || !x.label?.trim())
      throw Error("Invalid category: " + x.id);
    seen.add(x.id);
  }
  return c;
}
export function validate(p, id) {
  if (!slug.test(id) || p.id !== id) throw Error("Invalid project id: " + id);
  for (const k of ["title", "summary"])
    if (typeof p[k] !== "string" || !p[k].trim())
      throw Error(`${id}: ${k} required`);
  if (!statuses.includes(p.status)) throw Error(`${id}: invalid status`);
  for (const k of ["languages", "tags"])
    if (!Array.isArray(p[k]) || !p[k].every((x) => typeof x === "string"))
      throw Error(`${id}: invalid ${k}`);
  return p;
}
export async function catalogue(base = root, env = process.env) {
  const config = validateConfig(await json(path.join(base, "config/lab.json")));
  const repository = env.GITHUB_REPOSITORY || config.repository || "";
  const branch = env.GITHUB_REF_NAME || config.branch || "main";
  if (repository && !/^[\w.-]+\/[\w.-]+$/.test(repository))
    throw Error("Repository must be owner/name");
  const projects = [];
  const ids = new Set();
  for (const category of config.categories) {
    const dir = path.join(base, "projects", category.id);
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch (e) {
      if (e.code === "ENOENT") continue;
      throw e;
    }
    for (const e of entries
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = `projects/${category.id}/${e.name}`;
      const p = validate(
        await json(path.join(base, rel, "project.json")),
        e.name,
      );
      if (ids.has(p.id)) throw Error("Duplicate project id: " + p.id);
      ids.add(p.id);
      if (!(await stat(path.join(base, rel, "README.md"))).isFile())
        throw Error("README missing: " + rel);
      projects.push({
        ...p,
        category: category.id,
        path: rel,
        ...(category.id === "algorithms" ? { page: `algorithms/${p.id}.html` } : {}),
        url: repository
          ? `https://github.com/${repository}/tree/${encodeURIComponent(branch)}/${rel}`
          : null,
      });
    }
  }
  return {
    name: config.name,
    author: config.author,
    repository,
    branch,
    categories: config.categories,
    projects,
  };
}
export async function build() {
  const { buildArticles, navigation, footer } = await import("./articles.mjs");
  const { buildAlgorithmPages } = await import("./algorithm-pages.mjs");
  const data = await catalogue();
  const dest = path.join(root, "dist");
  await rm(dest, { recursive: true, force: true });
  await cp(path.join(root, "site"), dest, { recursive: true });
  // Keep the shared navigation identical across static pages without client JS.
  for (const file of (await readdir(dest)).filter((name) =>
    name.endsWith(".html"),
  )) {
    const filename = path.join(dest, file);
    const html = await readFile(filename, "utf8");
    await writeFile(
      filename,
      html.replace("<!-- navigation -->", navigation(file)).replace("<!-- footer -->", footer()),
    );
  }
  await buildArticles(root, dest);
  const algorithmLinks = await buildAlgorithmPages(root, dest, data);
  const laboratory = path.join(dest, "laboratory.html");
  await writeFile(laboratory, (await readFile(laboratory, "utf8")).replace("<!-- algorithm-links -->", algorithmLinks));
  for (const source of ["docs/about.md", "docs/philosophy/connectivity.md"]) {
    const target = path.join(dest, source);
    await cp(path.join(root, source), target, { recursive: true });
  }
  await writeFile(
    path.join(dest, "catalog.json"),
    JSON.stringify(data, null, 2),
  );
  await writeFile(path.join(dest, ".nojekyll"), "");
  console.log(
    `Built ${data.projects.length} projects across ${data.categories.length} categories`,
  );
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await build();
