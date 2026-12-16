import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const escape = (text) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
export const headingID = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function navigation(current) {
  return `<a class="skip" href="#content">Skip to content</a>
    <header><a class="brand" href="./">FIELDNOTES<span class="accent"> / LAB</span></a>
    <nav aria-label="Main navigation">${[
      ["index.html", "Home"],
      ["about.html", "About"],
      ["philosophy.html", "Philosophy"],
      ["laboratory.html", "Laboratory"],
      ["connect.html", "Connect"],
    ]
      .map(
        ([href, label]) =>
          `<a href="${href}"${href === current ? ' aria-current="page"' : ""}>${label}</a>`,
      )
      .join("")}</nav></header>`;
}

export function page(title, description, body, current) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${escape(description)}"><meta name="theme-color" content="#101716">
<title>${escape(title)} / Fieldnotes Lab</title><link rel="stylesheet" href="style.css"></head>
<body><div class="shell">${navigation(current)}<main id="content" tabindex="-1">${body}</main>
<footer>FIELDNOTES / LAB <span>Curiosity, craft and a life worth living.</span><a href="connect.html">Connect with Benjamin</a></footer></div></body></html>`;
}

// Deliberately small Markdown subset for the two maintained, repository-owned articles.
// Raw HTML is escaped; only the declared diagrams and ownership link are resolved.
export function articleMarkdown(source) {
  const headings = [],
    used = new Set();
  const inline = (text) =>
    escape(text).replace(
      /\[([^\]]+)\]\(\.\.\/\.\.\/LICENSE\)/g,
      '<a href="https://github.com/eiminwork/fieldnotes-lab/blob/main/LICENSE">$1</a>',
    );
  const html = source
    .trim()
    .replace(/(^[ \t]*- .+)\n\s*\n(?=[ \t]*- )/gm, "$1\n")
    .split(/\n\s*\n/)
    .map((rawBlock) => {
      const block = rawBlock.trim();
      const heading = /^(#{1,3}) (.+)$/.exec(block);
      if (heading) {
        const [, marks, text] = heading;
        if (marks.length === 1) return "";
        const id = headingID(text);
        if (used.has(id)) throw Error(`Duplicate article heading: ${id}`);
        used.add(id);
        if (marks.length === 2) headings.push({ text, id });
        return `<h${marks.length} id="${id}">${escape(text)}</h${marks.length}>${marks.length === 2 ? '<a class="chapter-return" href="#contents">Contents</a>' : ""}`;
      }
      const image =
        /^!\[([^\]]+)\]\(\.\.\/\.\.\/site\/diagrams\/(relationships|propagation)\.svg\)$/.exec(
          block,
        );
      if (image)
        return `<figure><img src="diagrams/${image[2]}.svg" alt="${escape(image[1])}" width="720" height="360" loading="lazy"><figcaption>Illustration, not an empirical finding. ${escape(image[1])}</figcaption></figure>`;
      if (block.startsWith("- "))
        return `<ul>${block
          .split("\n")
          .map((line) => `<li>${inline(line.replace(/^\s*- /, ""))}</li>`)
          .join("")}</ul>`;
      return `<p>${inline(block.replace(/\n/g, " "))}</p>`;
    })
    .join("\n");
  return { html, headings };
}

export async function buildArticles(root, dest) {
  for (const article of [
    {
      source: "docs/about.md",
      file: "about.html",
      title: "The person behind Fieldnotes",
      subtitle: "Creation, craftsmanship and the engineer I am becoming.",
      type: "Personal introduction",
    },
    {
      source: "docs/philosophy/connectivity.md",
      file: "philosophy.html",
      title: "The Philosophy of Connectivity",
      subtitle:
        "On relationships, abstraction, influence and the nature of interconnected systems.",
      type: "Personal philosophy / evolving engineering perspective",
    },
  ]) {
    const source = await readFile(path.join(root, article.source), "utf8");
    const { html, headings } = articleMarkdown(source);
    const body = `<section class="article-intro"><p class="eyebrow">${article.type}</p><h1>${article.title}</h1><p class="lede">${article.subtitle}</p>
      <p class="byline">By Benjamin · Edition 1.0<br>Publication date: <time datetime="2026-12-16">16 December 2026</time></p>
      <p class="editorial">Developed from my own reflections and discussions, with AI-assisted organization and editorial refinement.</p>
      ${article.file === "philosophy.html" ? '<p class="editorial">A personal perspective, not peer-reviewed research. Working definitions are used as reasoning tools, not as a validated taxonomy or a claim of originality.</p>' : ""}
      <a href="${article.source}" download>Read the Markdown source</a></section>
      <div class="reading-layout"><aside class="contents" id="contents"><h2>Contents</h2><ol>${headings.map(({ text, id }) => `<li><a href="#${id}">${escape(text)}</a></li>`).join("")}</ol></aside>
      <article class="prose" aria-label="${article.title}">${html}
      ${article.file === "about.html" ? '<section class="article-note"><h2 id="editorial-history">Editorial history</h2><p>Edition 1.0, prepared 16 December 2026. Based on my supplied personal manuscript. Eligible original contributions follow the <a href="https://github.com/eiminwork/fieldnotes-lab/blob/main/LICENSE">ownership policy</a>; no exclusive ownership is asserted where rights are unestablished.</p></section>' : ""}
      <p class="article-note"><a href="#contents">Return to contents</a> · <a href="${article.file === "about.html" ? "philosophy.html" : "about.html"}">${article.file === "about.html" ? "Read the Philosophy of Connectivity" : "Meet the person behind the perspective"}</a></p></article></div>`;
    await writeFile(
      path.join(dest, article.file),
      page(article.title, article.subtitle, body, article.file),
    );
  }
}
