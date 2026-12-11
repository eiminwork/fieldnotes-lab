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
    ["Completed", projects.filter((p) => p.status === "Completed").length],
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
      a.append(m, el("h3", p.title), el("p", p.summary));
      if (p.question) a.append(el("p", p.question, "question"));
      const tags = el("div", undefined, "tags");
      for (const t of [...p.languages, ...p.tags]) tags.append(el("span", t));
      a.append(tags);
      const links = el("div", undefined, "links");
      if (p.url) {
        const source = el("a", "View on GitHub ↗");
        source.href = p.url;
        links.append(source);
      } else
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
