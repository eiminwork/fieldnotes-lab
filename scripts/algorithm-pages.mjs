import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { escape, headingID, page } from "./articles.mjs";

function inline(text, resolveLink) {
  let html = "", end = 0;
  const tokens = /`([^`]+)`|\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|<br\s*\/?>/gi;
  for (const match of text.matchAll(tokens)) {
    html += escape(text.slice(end, match.index));
    if (match[1] !== undefined) html += `<code>${escape(match[1])}</code>`;
    else if (match[4] !== undefined) html += `<strong>${escape(match[4])}</strong>`;
    else if (/^<br/i.test(match[0])) html += "<br>";
    else {
      const target = resolveLink(match[3]);
      html += target ? `<a href="${escape(target)}">${escape(match[2])}</a>` : escape(match[2]);
    }
    end = match.index + match[0].length;
  }
  return html + escape(text.slice(end));
}

function safeWebLink(target) {
  if (/^#[a-z0-9_-]+$/i.test(target)) return target;
  try {
    const url = new URL(target);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Relative links are resolved against known project paths below. */ }
  return null;
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(s => s.trim().replace(/\\\|/g, "|"));
const tableRule = (line) => cells(line).every(cell => /^:?-{3,}:?$/.test(cell));

// Render the README's study content, never execute embedded HTML or code.
export function algorithmMarkdown(source, resolveLink = safeWebLink) {
  const lines = source.replace(/\r\n/g, "\n").split("\n"), headings = [], used = new Map(), output = [], starts = [], tables = [];
  let i = 0, tableLabel = "Algorithm notes", sectionID = "";
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || /^\s*<!--.*-->\s*$/.test(line)) { i++; continue; }
    const fence = /^\s*(`{3,}|~{3,})([^\s]*)\s*$/.exec(line);
    if (fence) {
      const code = [], marker = fence[1][0], length = fence[1].length;
      i++;
      while (i < lines.length && !new RegExp(`^\\s*${marker}{${length},}\\s*$`).test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      const text = code.join("\n");
      if (text.trim()) {
        const language = /^[a-z0-9+-]+$/i.test(fence[2]) ? ` class="language-${fence[2]}"` : "";
        output.push(`<pre><code${language}>${escape(text)}</code></pre>`);
      }
      continue;
    }
    const heading = /^(#{1,4})\s+(.+)$/.exec(line);
    if (heading) {
      i++;
      if (heading[1].length === 1) continue; // The project metadata supplies the page title.
      const text = heading[2], base = headingID(text) || "section", occurrence = (used.get(base) || 0) + 1;
      used.set(base, occurrence);
      const id = occurrence === 1 ? base : `${base}-${occurrence}`;
      if (heading[1].length === 2) {
        headings.push({ text, id }); tableLabel = text; sectionID = id;
        starts.push({ text, id, block: output.length, line: i - 1 });
      }
      output.push(`<h${heading[1].length} id="${id}">${inline(text, resolveLink)}</h${heading[1].length}>`);
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && tableRule(lines[i + 1])) {
      const headers = cells(line), rows = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) rows.push(cells(lines[i++]));
      tables.push({ sectionID, headers, rows });
      output.push(`<div class="notes-table" role="region" tabindex="0" aria-label="${escape(tableLabel)} table"><table><thead><tr>${headers.map(cell => `<th scope="col">${inline(cell, resolveLink)}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${headers.map((_, n) => `<td>${inline(row[n] || "", resolveLink)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    const list = /^\s*(?:([-*])\s+|\d+\.\s+)(.+)$/.exec(line);
    if (list) {
      const ordered = !list[1], items = [];
      while (i < lines.length) {
        const item = /^\s*(?:([-*])\s+|\d+\.\s+)(.+)$/.exec(lines[i]);
        if (!item || Boolean(item[1]) === ordered) break;
        items.push(`<li>${inline(item[2], resolveLink)}</li>`); i++;
      }
      output.push(`<${ordered ? "ol" : "ul"}>${items.join("")}</${ordered ? "ol" : "ul"}>`);
      continue;
    }
    const paragraph = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^(?:#{1,4}\s|\s*```|\s*~~~|\s*<!--|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i]) && !(lines[i].includes("|") && i + 1 < lines.length && tableRule(lines[i + 1]))) paragraph.push(lines[i++]);
    output.push(`<p>${inline(paragraph.join(" "), resolveLink)}</p>`);
  }
  const sections = starts.map((s, n) => ({
    text: s.text, id: s.id,
    html: output.slice(s.block + 1, starts[n + 1]?.block ?? output.length).join("\n"),
    source: lines.slice(s.line + 1, starts[n + 1]?.line ?? lines.length).join("\n"),
    tables: tables.filter(table => table.sectionID === s.id),
  }));
  return { html: output.join("\n"), headings, sections, preamble: output.slice(0, starts[0]?.block ?? output.length).join("\n") };
}

function populated(section) {
  if (!section) return false;
  const prose = section.source.replace(/<!--[^]*?-->/g, "").split("\n").filter(line => !/^\s*(?:\||#{1,4}\s|`{3,}|~{3,})/.test(line)).map(line => line.replace(/^\s*\*\*[^*]+\*\*\s*:\s*(?:<br\s*\/?>)?\s*$/i, "")).join("").trim();
  return Boolean(prose || section.tables.some(table => table.rows.some(row => row.slice(1).some(cell => cell.trim()))));
}

function contractCards(html) {
  const fields = [...html.matchAll(/<h3 id="([^"]+)">([^]*?)<\/h3>([^]*?)(?=<h3 |$)/g)];
  if (!fields.length) return html;
  return html.slice(0, fields[0].index) + `<div class="contract-grid">${fields.map(f => `<section class="contract-field"><h3 id="${f[1]}">${f[2]}</h3>${f[3]}</section>`).join("")}</div>`;
}

export function algorithmFamily(project) {
  const id = project.id;
  if (project.tags?.includes("theory")) return "theory";
  if (id.endsWith("-sort")) return "sorting";
  if (["linear-search", "binary-search"].includes(id)) return "array-search";
  if (["balanced-parentheses", "postfix-evaluation", "infix-to-postfix"].includes(id)) return "expressions";
  if (id.includes("linked-list") || ["stack", "queue"].includes(id)) return "linked";
  if (id.startsWith("hash-") || id === "associative-array-applications") return "hash";
  if (id.includes("tree") && !["tree-based-search"].includes(id) || id === "binary-heap") return "tree";
  if (["state-space-search", "tree-based-search", "graph-based-search", "depth-limited-search", "iterative-deepening-search", "uniform-cost-search", "greedy-best-first-search", "a-star-search", "heuristic-design", "pattern-databases"].includes(id)) return "state-space";
  return "graph";
}

function complexityOverview(sections, family) {
  if (family === "theory") return `<aside class="complexity-overview"><p class="eyebrow">Study outline</p><h2>Theory notes</h2><ul class="theory-outline">${sections.filter(s => ["definitions", "claims-and-arguments", "worked-examples", "practice-questions"].includes(s.id)).map(s => `<li><a href="#${s.id}">${escape(s.text)}</a></li>`).join("")}</ul><p class="complexity-caption">Definitions and arguments require manual review, not an implementation benchmark.</p></aside>`;
  const time = sections.find(s => s.id === "time-complexity")?.tables[0];
  const space = sections.find(s => s.id === "space-complexity")?.tables[0];
  const entry = (table, name) => table?.rows.find(row => row[0].trim().toLowerCase() === name) || [];
  const bound = value => inline(value || "Not recorded", safeWebLink);
  const variants = space?.rows || [];
  const spaceHTML = variants.map(row => `<div><dt>${escape(row[0])}</dt><dd>${bound(row[1])}</dd></div>`).join("");
  if (time && !time.headers.some(h => h.trim().toLowerCase() === "case")) {
    const column = time.headers.findIndex(h => /worst|time|bound/i.test(h));
    return `<aside class="complexity-overview"><p class="eyebrow">At a glance / Author's analysis</p><h2>${family === "linked" || family === "hash" || family === "tree" ? "Operation costs" : "Analysis"}</h2><dl class="operation-overview">${time.rows.slice(0, 6).map(row => `<div><dt>${escape(row[0])}</dt><dd>${bound(row[column < 0 ? 1 : column])}</dd></div>`).join("")}</dl><dl class="space-overview">${spaceHTML}</dl><p class="complexity-caption">Recorded bounds depend on the assumptions in the notes.</p></aside>`;
  }
  return `<aside class="complexity-overview" aria-label="Complexity recorded in the README"><p class="eyebrow">At a glance / Author's analysis</p><h2>Complexity</h2><div class="complexity-cases">${["best", "average", "worst"].map(name => {
    const row = entry(time, name);
    return `<details class="complexity-case"><summary><span>${name[0].toUpperCase() + name.slice(1)} case</span><strong>${bound(row[1])}</strong></summary><p>${inline(row[2] || "No reasoning recorded yet.", safeWebLink)}</p></details>`;
  }).join("")}</div><dl class="space-overview">${spaceHTML}</dl><p class="complexity-caption">Recorded bounds, not independently verified results.</p></aside>`;
}

function readingSection(section, number) {
  const empty = !populated(section), exercise = section.id === "independent-exercise";
  const title = `<span class="note-number" aria-hidden="true">${String(number).padStart(2, "0")}</span>${escape(section.text)}`;
  if (exercise) return `<section class="note-section exercise-section" data-note-section id="${section.id}"><details><summary><span>${title}</span><small>Interface and tests</small></summary><div class="note-body">${section.html}</div></details></section>`;
  return `<section class="note-section${empty ? " unwritten" : ""}" data-note-section id="${section.id}"${/manual-trace|worked-examples/.test(section.id) ? ' data-recorded-traces' : ""}><header class="note-section-header"><h2>${title}</h2>${empty ? '<span class="note-state">Not written yet</span>' : ""}</header><div class="note-body">${section.id === "contract-and-assumptions" ? contractCards(section.html) : section.html}</div></section>`;
}

export function resolveProjectLink(target, project, data, byReadme) {
  const web = safeWebLink(target);
  if (web) return web;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|\\)/i.test(target) || target.includes("\\")) return null;
  const [file, fragment] = target.split("#"), resolved = path.posix.normalize(path.posix.join(project.path, file));
  const other = byReadme.get(resolved);
  if (other) return `${other.id}.html${fragment && /^[a-z0-9_-]+$/i.test(fragment) ? "#" + fragment : ""}`;
  // Only public source/test links within this project; never publish arbitrary local files.
  const relative = resolved.slice(project.path.length + 1);
  if (!resolved.startsWith(project.path + "/") || !/^(?:src|tests)\/[a-z0-9_/-]+\.py$/i.test(relative)) return null;
  if (!/^[\w.-]+\/[\w.-]+$/.test(data.repository || "")) return null;
  return `https://github.com/${data.repository}/blob/${encodeURIComponent(data.branch)}/${resolved}`;
}

export async function buildAlgorithmPages(root, dest, data) {
  const projects = data.projects.filter(p => p.category === "algorithms");
  const byReadme = new Map(projects.map(p => [`${p.path}/README.md`, p]));
  await mkdir(path.join(dest, "algorithms"), { recursive: true });
  const allowedRoot = path.join(await realpath(root), "projects/algorithms") + path.sep;
  for (const project of projects) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.id) || project.path !== `projects/algorithms/${project.id}`) throw Error("Invalid algorithm page identity");
    const file = path.join(root, project.path, "README.md"), info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink() || !(await realpath(file)).startsWith(allowedRoot)) throw Error(`Unsafe algorithm README: ${project.id}`);
    const source = await readFile(file, "utf8");
    const rendered = algorithmMarkdown(source, target => resolveProjectLink(target, project, data, byReadme));
    const family = algorithmFamily(project);
    const explanation = rendered.sections.find(s => s.id === "explanation");
    const notes = rendered.sections.filter(s => s !== explanation);
    const readingOrder = explanation ? [explanation, ...notes] : notes;
    const authored = rendered.sections.some(s => s.id !== "independent-exercise" && populated(s));
    const body = `<header class="algorithm-hero"><div class="algorithm-heading"><p class="eyebrow"><a href="../laboratory.html?category=algorithms">Laboratory</a> / Algorithm notes</p><h1>${escape(project.title)}</h1><div class="algorithm-meta"><span>${escape(project.status)}</span><span>${escape(project.languages.join(" / ") || "Theory")}</span><span>README.md</span></div><section class="algorithm-overview prose" data-note-section id="${explanation?.id || "overview"}"><h2>${explanation ? escape(explanation.text) : "Overview"}</h2>${populated(explanation) ? explanation.html : `<p>${escape(project.summary)}</p>`}</section><nav class="algorithm-actions" aria-label="Algorithm actions">${project.url ? `<a class="github-action" href="${escape(project.url)}">View on GitHub <span aria-hidden="true">&nearr;</span></a>` : ""}<a href="#algorithm-notes">Read the notes <span aria-hidden="true">&darr;</span></a></nav>${!authored ? '<p class="worksheet-notice">This is an unfinished worksheet. Explanations and analysis have not been written yet.</p>' : ""}</div>${complexityOverview(rendered.sections, family)}</header>
      <div class="reading-layout algorithm-reading"><aside class="article-sidebar algorithm-sidebar"><details class="contents" id="contents" open><summary>On this page</summary><ol>${readingOrder.map((h, n) => `<li><a href="#${h.id}"><span class="contents-number" aria-hidden="true">${String(n + 1).padStart(2, "0")}</span>${escape(h.text)}</a></li>`).join("")}</ol></details><p class="margin-note">One README.<br>The author's own notes.</p><a class="back-to-lab" href="../laboratory.html?category=algorithms">Back to the laboratory</a></aside><article class="prose algorithm-notes" id="algorithm-notes" tabindex="-1" aria-label="${escape(project.title)} notes">${rendered.preamble ? `<div class="note-preamble">${rendered.preamble}</div>` : ""}${notes.map((s, n) => readingSection(s, n + (explanation ? 2 : 1))).join("\n")}<p class="article-note"><a href="../laboratory.html?category=algorithms">Back to the laboratory</a></p></article></div><script type="module" src="../algorithm.js"></script>`;
    await writeFile(path.join(dest, "algorithms", `${project.id}.html`), page(project.title, project.summary, body, "laboratory.html", "../").replace('<article class="prose algorithm-notes"', `<article data-algorithm-family="${family}" class="prose algorithm-notes"`));
  }
  return projects.length ? `<ul aria-label="Algorithm projects">${projects.map(p => `<li><a href="algorithms/${p.id}.html">${escape(p.title)}</a> (${escape(p.status)})</li>`).join("")}</ul>` : "";
}
