const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
try {
  const response = await fetch("./catalog.json");
  if (!response.ok) throw Error("Catalogue unavailable");
  const { projects, repository, categories } = await response.json();
  const labels = new Map(categories.map((c) => [c.id, c.label]));
  if (repository) {
    $("repo").href = `https://github.com/${repository}`;
    $("repo").hidden = false;
  }
  for (const [label, value] of [
    ["Projects", projects.length],
    ["Categories", categories.length],
    ["Archived", projects.filter((p) => p.status === "Archived").length],
  ]) {
    const n = el("div", undefined, "stat");
    n.append(el("strong", String(value)), el("span", label));
    $("stats").append(n);
  }
  for (const c of categories) {
    const opt = el("option", c.label);
    opt.value = c.id;
    $("category").append(opt);
  }
  const requestedCategory = new URLSearchParams(location.search).get("category");
  if (categories.some(c => c.id === requestedCategory)) $("category").value = requestedCategory;
  const buttons = [];
  for (const c of [{ id: "", label: "All projects" }, ...categories]) {
    const b = el(
      "button",
      `${c.label} · ${projects.filter((p) => !c.id || p.category === c.id).length}`,
      "chip",
    );
    b.type = "button";
    b.addEventListener("click", () => {
      $("category").value = c.id;
      render();
    });
    $("categories").append(b);
    buttons.push([c.id, b]);
  }
  function render() {
    const q = $("search").value.trim().toLowerCase(),
      c = $("category").value,
      s = $("status").value;
    for (const [id, b] of buttons)
      b.setAttribute("aria-pressed", String(id === c));
    const found = projects.filter(
      (p) =>
        (!c || p.category === c) &&
        (!s || p.status === s) &&
        [
          p.title,
          p.summary,
          p.question || "",
          ...p.languages,
          ...p.tags,
          labels.get(p.category),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
    if ($("sort").value === "title")
      found.sort((a, b) => a.title.localeCompare(b.title));
    $("count").textContent = `${found.length} of ${projects.length} projects`;
    $("projects").replaceChildren();
    for (const p of found) {
      const a = el("article", undefined, "project");
      const m = el("div", undefined, "meta");
      m.append(
        el("span", labels.get(p.category)),
        el("span", p.status, "status"),
      );
      const heading = el("h3");
      if (p.page) {
        const link = el("a", p.title);
        link.href = p.page;
        heading.append(link);
      } else heading.textContent = p.title;
      a.append(m, heading, el("p", p.summary));
      if (p.question) a.append(el("p", p.question, "question"));
      const tags = el("div", undefined, "tags");
      for (const t of [...p.languages, ...p.tags]) tags.append(el("span", t));
      a.append(tags);
      const links = el("div", undefined, "links");
      if (p.page) {
        const notes = el("a", "View");
        notes.href = p.page;
        notes.setAttribute("aria-label", `View ${p.title} on Fieldnotes`);
        links.append(notes);
      }
      if (p.url && !p.page) {
        const source = el("a", "View on GitHub ↗");
        source.href = p.url;
        links.append(source);
      } else if (!p.page)
        links.append(
          el(
            "span",
            "Set repository in config/lab.json to enable links.",
            "muted",
          ),
        );
      a.append(links);
      $("projects").append(a);
    }
    if (!found.length)
      $("projects").append(
        el("p", "No projects match these filters.", "empty"),
      );
  }
  for (const id of ["search", "category", "status", "sort"])
    $(id).addEventListener("input", render);
  render();
} catch (e) {
  $("projects").textContent =
    "Could not load catalogue. Run npm run build and npm start.";
}
