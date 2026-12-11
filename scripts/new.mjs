import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { root, json, slug, validateConfig } from "./build.mjs";
const [kind, id, title, ...rest] = process.argv.slice(2);
const file = path.join(root, "config/lab.json");
const config = validateConfig(await json(file));
if (!slug.test(id || "") || !title?.trim())
  throw Error(
    'Usage: npm run new -- category <slug> "Label" OR npm run new -- project <category> <slug> "Title"',
  );
if (kind === "category") {
  if (config.categories.some((c) => c.id === id))
    throw Error("Category exists");
  config.categories.push({ id, label: title, description: rest.join(" ") });
  await mkdir(path.join(root, "projects", id), { recursive: true });
  await writeFile(path.join(root, "projects", id, ".gitkeep"), "");
  await writeFile(file, JSON.stringify(config, null, 2) + "\n");
  console.log("Created category " + id);
} else if (kind === "project") {
  const category = id,
    project = title,
    name = rest.join(" ");
  if (
    !config.categories.some((c) => c.id === category) ||
    !slug.test(project) ||
    !name.trim()
  )
    throw Error("Invalid category, project slug or title");
  const dir = path.join(root, "projects", category, project);
  await mkdir(path.dirname(dir), { recursive: true });
  await mkdir(dir);
  await writeFile(
    path.join(dir, "project.json"),
    JSON.stringify(
      {
        id: project,
        title: name,
        summary: "Describe the problem and your approach.",
        status: "Planned",
        languages: [],
        tags: [],
      },
      null,
      2,
    ) + "\n",
  );
  await writeFile(
    path.join(dir, "README.md"),
    `# ${name}\n\n## Problem\n\n## Approach\n\n## Run\n\n## Findings\n\n## Limitations\n`,
  );
  console.log("Created " + dir);
} else throw Error("Unknown command");
