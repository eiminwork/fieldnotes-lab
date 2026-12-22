// Parse recorded notation only. Never evaluate code or run a study algorithm.
export function sequence(text) {
  if (typeof text !== "string" || text.length > 6000) return null;
  text = text.trim();
  if (!text.startsWith("[") || !text.endsWith("]")) return null;
  try {
    const value = JSON.parse(text);
    const valid = (v, depth = 0) => Array.isArray(v) && depth < 2 && v.length <= 64 && v.every(x => x === null || ["string", "number", "boolean"].includes(typeof x) || valid(x, depth + 1));
    return valid(value) ? value : null;
  } catch {
    if (/['"]/.test(text)) return null;
    const parts = text.slice(1, -1).split(",").map(x => x.trim());
    if (parts.length <= 64 && parts.every(x => /^[\w\s.+'"−—-]+$/u.test(x))) return parts.map(x => x.replace(/^['"]|['"]$/g, ""));
    return null;
  }
}

export function mapping(text) {
  if (typeof text !== "string" || text.length > 6000) return null;
  try {
    const value = JSON.parse(text);
    if (!value || Array.isArray(value) || typeof value !== "object") return null;
    const entries = Object.entries(value);
    if (entries.length > 64 || entries.some(([k, v]) => ["__proto__", "constructor", "prototype"].includes(k) || v !== null && !["string", "number", "boolean"].includes(typeof v) && !sequence(JSON.stringify(v)))) return null;
    return entries;
  } catch { return null; }
}

export function relationships(nodeText, edgeText) {
  if (!nodeText || nodeText.length > 3000 || (edgeText || "").length > 6000) return null;
  const object = mapping(nodeText), list = sequence(nodeText);
  const nodes = object ? object.map(([id, value]) => ({ id, label: String(value) })) : (list || nodeText.split(",")).map(value => {
    const [id, ...rest] = String(value).trim().split(":");
    return { id: id.trim(), label: rest.length ? rest.join(":").trim() : id.trim() };
  });
  if (!nodes.length || nodes.length > 32 || nodes.some(n => !/^[\w-]{1,32}$/.test(n.id)) || new Set(nodes.map(n => n.id)).size !== nodes.length) return null;
  const ids = new Set(nodes.map(n => n.id)), edges = [];
  const recordedEdges = /^(?:\[\]|none|empty)$/i.test((edgeText || "").trim()) ? "" : edgeText || "";
  for (const token of recordedEdges.split(",").map(s => s.trim()).filter(Boolean)) {
    const m = /^([\w-]+)\s*([>~])\s*([\w-]+)(?::(.{1,40}))?$/.exec(token);
    if (!m || !ids.has(m[1]) || !ids.has(m[3]) || edges.length >= 96) return null;
    edges.push({ from: m[1], to: m[3], directed: m[2] === ">", weight: m[4]?.trim() });
  }
  return { nodes, edges };
}

export function latestCell(headers, rows, current, match) {
  const index = headers.findIndex(match);
  if (index < 0) return null;
  for (let i = current; i >= 0; i--) if (rows[i][index]?.trim()) return { text: rows[i][index].trim(), row: i, name: headers[index] };
  return null;
}

function node(tag, text, cls) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}

export function arrayView(values, { label = "Recorded array", active = [], range = null } = {}) {
  const section = node("div", undefined, "snapshot-array"), title = node("p", label, "snapshot-label");
  const list = node("ol", undefined, "trace-array"); list.setAttribute("aria-label", label);
  values.forEach((value, index) => {
    const cell = node("li"), text = Array.isArray(value) ? (value.length ? value.join(" → ") : "empty") : value === null ? "empty" : String(value);
    cell.append(node("span", text), node("small", String(index)));
    cell.setAttribute("aria-label", `Index ${index}: ${text}`);
    if (active.includes(index)) cell.classList.add("trace-current");
    if (range && index >= range[0] && index <= range[1]) cell.classList.add("in-search-range");
    list.append(cell);
  });
  if (!values.length) list.append(node("li", "Empty"));
  section.append(title, list); return section;
}

let diagramID = 0;
export function graphView(graph, { tree = false, current = "", visited = [] } = {}) {
  const wrapper = node("div", undefined, "recorded-graph"), ns = "http://www.w3.org/2000/svg";
  const svgNode = (tag, attributes = {}) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, String(v)); return e; };
  const { nodes, edges } = graph;
  // Layout is only a projection of recorded relationships, not algorithm execution.
  const levels = new Map(nodes.map(n => [n.id, 0]));
  let cyclic = false;
  if (tree) for (let pass = 0; pass <= nodes.length; pass++) {
    let changed = false;
    for (const edge of edges) if (levels.get(edge.to) <= levels.get(edge.from)) { levels.set(edge.to, levels.get(edge.from) + 1); changed = true; }
    if (!changed) break;
    if (pass === nodes.length) cyclic = true;
  }
  const height = tree && !cyclic ? Math.max(260, (Math.max(...levels.values()) + 1) * 90) : 360;
  const positions = new Map();
  for (let i = 0; i < nodes.length; i++) {
    let x, y;
    if (tree && !cyclic) {
      const level = levels.get(nodes[i].id), peers = nodes.filter(n => levels.get(n.id) === level);
      x = 640 * (peers.findIndex(n => n.id === nodes[i].id) + 1) / (peers.length + 1); y = 45 + level * 90;
    } else { const angle = 2 * Math.PI * i / nodes.length - Math.PI / 2; x = 320 + 235 * Math.cos(angle); y = 180 + 125 * Math.sin(angle); }
    positions.set(nodes[i].id, { x, y });
  }
  const svg = svgNode("svg", { viewBox: `0 0 640 ${height}`, role: "img", "aria-label": "Recorded nodes and relationships" });
  const markerName = `trace-arrow-${++diagramID}`, defs = svgNode("defs"), marker = svgNode("marker", { id: markerName, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
  marker.append(svgNode("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: "currentColor" })); defs.append(marker); svg.append(defs);
  for (const edge of edges) {
    const a = positions.get(edge.from), b = positions.get(edge.to), distance = Math.hypot(b.x - a.x, b.y - a.y) || 1, dx = (b.x - a.x) / distance, dy = (b.y - a.y) / distance;
    const side = a.x > 450 ? -1 : 1;
    const line = edge.from === edge.to ? svgNode("path", { d: `M ${a.x + side * 20} ${a.y - 12} C ${a.x + side * 90} ${a.y - 55}, ${a.x + side * 90} ${a.y + 55}, ${a.x + side * 20} ${a.y + 12}`, class: "graph-edge" }) : svgNode("line", { x1: a.x + dx * 23, y1: a.y + dy * 23, x2: b.x - dx * 25, y2: b.y - dy * 25, class: "graph-edge" });
    if (edge.directed) line.setAttribute("marker-end", `url(#${markerName})`);
    svg.append(line);
    if (edge.weight) { const text = svgNode("text", { x: edge.from === edge.to ? a.x + side * 68 : (a.x + b.x) / 2 - dy * 12, y: edge.from === edge.to ? a.y : (a.y + b.y) / 2 + dx * 12, class: "graph-weight" }); text.textContent = edge.weight; svg.append(text); }
  }
  for (const n of nodes) {
    const p = positions.get(n.id), group = svgNode("g", { class: `graph-node${n.id === current ? " is-current" : ""}${visited.includes(n.id) ? " is-visited" : ""}` });
    const title = svgNode("title"); title.textContent = `${n.id}: ${n.label}`; group.append(title, svgNode("circle", { cx: p.x, cy: p.y, r: 23 }));
    const label = svgNode("text", { x: p.x, y: p.y + 4, "text-anchor": "middle" }); label.textContent = n.id; group.append(label);
    if (n.label !== n.id) { const value = svgNode("text", { x: p.x, y: p.y + 43, "text-anchor": "middle", class: "graph-value" }); value.textContent = n.label.slice(0, 24); group.append(value); }
    svg.append(group);
  }
  wrapper.append(svg); wrapper.tabIndex = 0; wrapper.setAttribute("aria-label", "Scrollable recorded diagram"); return wrapper;
}

export function mappingView(entries, label) {
  const section = node("div", undefined, "snapshot-map"), heading = node("p", label, "snapshot-label"), list = node("dl");
  for (const [key, value] of entries) { const pair = node("div"); pair.append(node("dt", key), node("dd", Array.isArray(value) ? value.join(", ") : String(value))); list.append(pair); }
  section.append(heading, list); return section;
}

export function matrixView(values, labels = []) {
  const region = node("div", undefined, "notes-table snapshot-matrix"), table = node("table"), head = node("thead"), header = node("tr");
  region.tabIndex = 0; region.setAttribute("role", "region"); region.setAttribute("aria-label", "Recorded matrix");
  header.append(node("th", ""));
  const width = Math.max(0, ...values.map(row => Array.isArray(row) ? row.length : 0));
  for (let i = 0; i < width; i++) { const cell = node("th", String(labels[i] ?? i)); cell.scope = "col"; header.append(cell); }
  head.append(header); table.append(head);
  const body = node("tbody");
  values.forEach((value, i) => { const row = node("tr"), label = node("th", String(labels[i] ?? i)); label.scope = "row"; row.append(label); for (const cell of value) row.append(node("td", String(cell))); body.append(row); });
  table.append(body); region.append(table); return region;
}

export function factView(headers, row) {
  const list = node("dl", undefined, "trace-facts");
  headers.forEach((name, i) => {
    const text = row[i]?.trim();
    if (!text || text.length > 160 || /^(?:#|step|array|row|heap|nodes|vertices|edges|links|slots|buckets|matrix)$/i.test(name)) return;
    const pair = node("div"); pair.append(node("dt", name), node("dd", text)); list.append(pair);
  });
  return list;
}
