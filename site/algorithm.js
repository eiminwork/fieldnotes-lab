// Progressive enhancements for published README notes; no algorithm is executed.
import { sequence, mapping, relationships, latestCell, arrayView, graphView, mappingView, matrixView, factView } from "./algorithm-visuals.js";
for (const pre of document.querySelectorAll(".algorithm-notes pre")) {
  const code = pre.querySelector("code");
  if (!code || pre.closest(".code-study")) continue;
  const original = code.textContent, wrapper = document.createElement("div");
  wrapper.className = "code-study";
  const toolbar = document.createElement("div");
  toolbar.className = "code-toolbar";
  const label = document.createElement("span");
  label.textContent = "PSEUDOCODE / README";
  const button = document.createElement("button");
  button.type = "button"; button.textContent = "Copy"; button.setAttribute("aria-label", "Copy code from the README");
  const feedback = document.createElement("span");
  feedback.className = "code-feedback"; feedback.setAttribute("role", "status");
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(original); feedback.textContent = "Copied"; }
    catch { feedback.textContent = "Select the code to copy it."; }
  });
  toolbar.append(label, feedback, button);
  pre.replaceWith(wrapper); wrapper.append(toolbar, pre);
  const lines = original.split("\n");
  code.replaceChildren(...lines.map((text, index) => {
    const line = document.createElement("span");
    line.className = "code-line"; line.dataset.line = String(index + 1);
    line.textContent = text;
    return line;
  }));
}

const family = document.querySelector(".algorithm-notes")?.dataset.algorithmFamily || "graph";
const projectID = location.pathname.split("/").at(-1)?.replace(/\.html$/, "") || "";
function writtenText(element) {
  const copy = element.cloneNode(true);
  for (const br of copy.querySelectorAll("br")) br.replaceWith("\n");
  return copy.textContent;
}
function contextBefore(region) {
  let context = "", previous = region.previousElementSibling;
  while (previous && previous.tagName !== "H3") { context = writtenText(previous) + "\n" + context; previous = previous.previousElementSibling; }
  return context;
}
function labelled(context, name) {
  return new RegExp(`\\b(?:${name})\\s*:\\s*([^\\n]+)`, "i").exec(context)?.[1]?.trim() || "";
}

// A pass list is a recorded snapshot sequence, not a new simulated sort.
if (family === "sorting") for (const paragraph of document.querySelectorAll("[data-recorded-traces] p")) {
  const passes = [...writtenText(paragraph).matchAll(/(\d+)\s+(?:iteration|pass)\s*:\s*(\[[^\n]*?\])/gi)].filter(m => sequence(m[2]));
  if (!passes.length) continue;
  const region = document.createElement("div"), table = document.createElement("table"), head = document.createElement("thead"), header = document.createElement("tr"), body = document.createElement("tbody");
  region.className = "notes-table recorded-passes"; region.setAttribute("aria-label", "Recorded pass snapshots"); region.tabIndex = 0;
  for (const title of ["Pass", "Array"]) { const cell = document.createElement("th"); cell.scope = "col"; cell.textContent = title; header.append(cell); }
  head.append(header);
  for (const pass of passes) { const row = document.createElement("tr"); for (const text of [pass[1], pass[2]]) { const cell = document.createElement("td"); cell.textContent = text; row.append(cell); } body.append(row); }
  table.append(head, body); region.append(table); paragraph.after(region);
}

if (family !== "theory") for (const table of document.querySelectorAll("[data-recorded-traces] table")) {
  if (table.closest(".trace-player")) continue;
  const rows = [...table.querySelectorAll("tbody tr")].filter(row => [...row.cells].some(cell => cell.textContent.trim()));
  if (!rows.length) continue;
  const region = table.closest(".notes-table"), context = contextBefore(region), headers = [...table.querySelectorAll("thead th")].map(h => h.textContent.trim());
  const names = headers.map(h => h.toLowerCase()), records = rows.map(row => [...row.cells].map(cell => cell.textContent.trim()));
  const wrapper = document.createElement("div"); wrapper.className = "trace-player";
  const controls = document.createElement("div"); controls.className = "trace-controls";
  const status = document.createElement("p"); status.setAttribute("role", "status");
  const buttons = document.createElement("div"); buttons.className = "trace-buttons";
  const makeButton = (text, action) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.addEventListener("click", action); return b; };
  let current = 0;
  const back = makeButton("Previous", () => { current--; update(); }), next = makeButton("Next", () => { current++; update(); }), reset = makeButton("Reset", () => { current = 0; update(); });
  buttons.append(back, next, reset); controls.append(status, buttons);
  const visual = document.createElement("div"); visual.className = "trace-visual";
  region.replaceWith(wrapper); wrapper.append(controls, visual, region);
  const caption = document.createElement("p"); caption.className = "trace-caption";
  caption.textContent = "Recorded rows only. Blank cells do not execute or fill in missing steps; earlier snapshots are labelled."; wrapper.append(caption);
  function update() {
    current = Math.max(0, Math.min(current, rows.length - 1));
    status.textContent = `Recorded ${region.classList.contains("recorded-passes") ? "pass" : "step"} ${current + 1} of ${rows.length}`;
    rows.forEach((row, i) => { row.classList.toggle("trace-current", i === current); if (i === current) row.setAttribute("aria-current", "step"); else row.removeAttribute("aria-current"); });
    const record = records[current], value = key => record[names.indexOf(key)] || "";
    const priorities = projectID === "binary-search" ? ["m", ...(value("l") === value("r") ? ["l"] : [])] : projectID === "insertion-sort" ? ["j", "i"] : projectID === "merge-sort" ? ["k", "i", "j"] : ["j", "position", "positie", "i", "current index", "index"];
    const active = priorities.map(value).find(text => /^\d+$/.test(text));
    const range = /^\d+$/.test(value("l")) && /^\d+$/.test(value("r")) ? [Number(value("l")), Number(value("r"))] : null;
    visual.replaceChildren();
    const snapshot = latestCell(names, records, current, n => /^(?:array|row|values|heap|slots(?: \/ buckets)?|buckets)$/.test(n));
    const initial = labelled(context, "row|array|values|heap");
    const data = sequence(snapshot?.text || initial);
    if (data) {
      const label = snapshot ? `${snapshot.name}: recorded on row ${snapshot.row + 1}` : "Input array (not a simulated current state)";
      visual.append(arrayView(data, { label, active: active === undefined ? [] : [Number(active)], range }));
      if (names.includes("heap")) {
        const nodes = data.map((v, i) => ({ id: String(i), label: String(v) })), edges = data.slice(1).map((_, i) => ({ from: String(Math.floor(i / 2)), to: String(i + 1), directed: true }));
        visual.append(graphView({ nodes, edges }, { tree: true, current: active || "" }));
      }
    }
    const buffer = latestCell(names, records, current, n => /^(?:tempa|buffer|temporary)$/.test(n));
    if (buffer && sequence(buffer.text)) visual.append(arrayView(sequence(buffer.text), { label: `${buffer.name}: recorded on row ${buffer.row + 1}`, active: /^\d+$/.test(value("k")) ? [Number(value("k"))] : [] }));
    for (let i = 0; i < names.length; i++) if (/stack|frontier|explored|visited|output/.test(names[i]) && sequence(record[i])) visual.append(arrayView(sequence(record[i]), { label: headers[i] }));
    for (let i = 0; i < names.length; i++) if (/counts|distances|mapping|cache|adjacency/.test(names[i]) && mapping(record[i])) visual.append(mappingView(mapping(record[i]), headers[i]));
    const matrix = latestCell(names, records, current, n => n === "matrix");
    if (matrix) { const cells = sequence(matrix.text); if (cells?.every(Array.isArray)) visual.append(matrixView(cells, sequence(value("vertices")) || [])); }
    const nodes = latestCell(names, records, current, n => /^(?:nodes|vertices)$/.test(n));
    const edges = latestCell(names, records, current, n => /^(?:edges|links)$/.test(n));
    const edgeText = edges?.text || labelled(context, "edges|links");
    const graph = edgeText ? relationships(nodes?.text || labelled(context, "nodes|vertices"), edgeText) : null;
    if (graph) {
      const label = document.createElement("p"); label.className = "snapshot-label"; label.textContent = "Last recorded nodes and relationships"; visual.append(label);
      visual.append(graphView(graph, { tree: family === "tree", current: value("current"), visited: sequence(value("visited") || value("explored"))?.map(String) || [] }));
    }
    visual.append(factView(headers, record));
    back.disabled = current === 0; next.disabled = current === rows.length - 1;
  }
  update();
}

const links = [...document.querySelectorAll(".algorithm-sidebar .contents a")];
const sections = [...document.querySelectorAll("[data-note-section]")];
let pending = false;
function markSection() {
  pending = false;
  let current = sections[0];
  for (const section of sections) if (section.getBoundingClientRect().top <= 180) current = section;
  for (const link of links) {
    if (link.hash === "#" + current?.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", () => { if (!pending) { pending = true; requestAnimationFrame(markSection); } }, { passive: true });
markSection();
