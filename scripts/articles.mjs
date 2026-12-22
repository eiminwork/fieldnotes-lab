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

export function navigation(current, prefix = "") {
  return `<a class="skip" href="#content">Skip to content</a>
    <header class="site-header"><a class="brand" href="${prefix || './'}" aria-label="Fieldnotes Lab home"><span class="brand-mark" aria-hidden="true">f.</span><span class="brand-name">Fieldnotes<small>Lab</small></span></a>
    <nav aria-label="Main navigation">${[
      ["index.html", "Home"],
      ["about.html", "About"],
      ["philosophy.html", "Philosophy"],
      ["laboratory.html", "Laboratory"],
      ["connect.html", "Connect"],
    ]
      .map(
        ([href, label]) =>
          `<a href="${prefix}${href}"${href === current ? ' aria-current="page"' : ""}>${label}</a>`,
      )
      .join("")}</nav></header>`;
}

export function page(title, description, body, current, prefix = "") {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${escape(description)}"><meta name="theme-color" content="#f5f2e9">
<title>${escape(title)} / Fieldnotes Lab</title><link rel="stylesheet" href="${prefix}style.css"></head>
<body><div class="shell">${navigation(current, prefix)}<main id="content" tabindex="-1">${body}</main>
${footer(prefix)}</div></body></html>`;
}

export function footer(prefix = "") {
  return `<footer class="site-footer"><div class="footer-brand">Fieldnotes</div><span>A personal laboratory by Benjamin.<br>Curiosity, craft and a life worth living.</span><nav aria-label="Footer navigation"><a href="https://github.com/eiminwork/fieldnotes-lab">GitHub</a><a href="${prefix}connect.html">Connect</a><a href="#content">Back to top</a></nav></footer>`;
}

// Deliberately small Markdown subset for the two maintained, repository-owned articles.
// Raw HTML is escaped; links resolve only to declared local sources or anchors.
export function articleMarkdown(source) {
  const headings = [],
    used = new Set();
  const inline = (text) =>
    escape(text).replace(
      /`([^`]+)`|\[([^\]]+)\]\((#[a-z0-9-]+|\.\.\/\.\.\/(?:LICENSE|README\.md|projects\/[a-z0-9-]+\/[a-z0-9-]+\/README\.md))\)/g,
      (_, code, label, target) => {
        if (code !== undefined) return `<code>${code}</code>`;
        const href = target.startsWith("#") ? target : `https://github.com/eiminwork/fieldnotes-lab/blob/main/${target.slice(6)}`;
        return `<a href="${href}">${label}</a>`;
      },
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
        /^!\[([^\]]+)\]\(\.\.\/\.\.\/site\/diagrams\/(relationships|propagation|ecosystem)\.svg\)$/.exec(
          block,
        );
      if (image) {
        const chain = image[2] === "ecosystem";
        return `<figure><img src="diagrams/${image[2]}.svg" alt="${escape(image[1])}"${chain ? ' class="game-chain"' : ""} width="${chain ? 480 : 720}" height="${chain ? 480 : 360}" loading="lazy"><figcaption>Illustration, not an empirical finding. ${escape(image[1])} <a href="diagrams/${image[2]}.svg">Open full-size diagram</a></figcaption></figure>`;
      }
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
    const philosophy = article.file === "philosophy.html";
    const edition = philosophy ? /^Edition: (\d+\.\d+)$/m.exec(source)?.[1] : "1.0";
    const published = philosophy ? /^Published: (\d{4}-\d{2}-\d{2})\./m.exec(source)?.[1] : null;
    if (philosophy && (!edition || !published || Number.isNaN(Date.parse(published)))) throw Error("Philosophy edition and publication date are required");
    const publishedLabel = philosophy ? new Date(`${published}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
    // Title, subtitle and byline are presented in the article header.
    const firstChapter = source.indexOf("\n## ");
    if (firstChapter < 0) throw Error(`Missing article chapters: ${article.source}`);
    const { html, headings } = articleMarkdown(source.slice(firstChapter + 1));
    const byline = philosophy
      ? `By Benjamin · Edition ${edition}<br>Published <time datetime="${published}">${publishedLabel}</time>`
      : 'By Benjamin · Edition 1.0<br>Publication date: <time datetime="2026-12-16">16 December 2026</time>';
    const body = `<section class="article-intro"><p class="eyebrow">${article.type}</p><h1>${article.title}</h1><p class="lede">${article.subtitle}</p>
      <div class="article-toolbar"><p class="byline">${byline}</p><nav class="article-actions" aria-label="Article actions"><a href="#article-body" class="start-reading">Start reading</a><a href="${article.source}" download>Markdown source</a></nav></div>
      <details class="editorial-disclosure"><summary>AI-assisted editorial refinement / A note on this text</summary><p>${philosophy ? "Developed from my own reflections and discussions, with AI-assisted questioning, counterexamples, organization and editorial refinement." : "Developed from my own reflections and discussions, with AI-assisted organization and editorial refinement."}</p>
      ${philosophy ? '<p>A personal perspective, not peer-reviewed research. Working definitions are used as reasoning tools, not as a validated taxonomy or a claim of originality.</p>' : ""}</details></section>
      <div class="reading-layout${philosophy ? " philosophy-reading" : ""}"><aside class="article-sidebar"><details class="contents${philosophy ? " chapter-index" : ""}" id="contents" open><summary>In this article / ${headings.length} sections</summary><ol tabindex="0" aria-label="Article chapters">${headings.map(({ text, id }) => `<li><a href="#${id}">${escape(text)}</a></li>`).join("")}</ol></details><p class="margin-note">Working notes.<br>Open to revision.</p></aside>
      <article class="prose" id="article-body" tabindex="-1" aria-label="${article.title}">${html}
      ${article.file === "about.html" ? '<section class="article-note"><h2 id="editorial-history">Editorial history</h2><p>Edition 1.0, prepared 16 December 2026. Based on my supplied personal manuscript. Eligible original contributions follow the <a href="https://github.com/eiminwork/fieldnotes-lab/blob/main/LICENSE">ownership policy</a>; no exclusive ownership is asserted where rights are unestablished.</p></section>' : ""}
      <p class="article-note"><a href="#contents">Return to contents</a> · <a href="${article.file === "about.html" ? "philosophy.html" : "about.html"}">${article.file === "about.html" ? "Read the Philosophy of Connectivity" : "Meet the person behind the perspective"}</a></p></article></div>`;
    await writeFile(
      path.join(dest, article.file),
      page(philosophy ? `${article.title} / Edition ${edition}` : article.title, philosophy ? `${article.subtitle} Edition ${edition}, a personal philosophy and evolving engineering perspective.` : article.subtitle, body, article.file),
    );
  }
}
