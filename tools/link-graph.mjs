// Статический граф ссылок между страницами (шаг 7). Запуск: node tools/link-graph.mjs [корень приложения]
// Узлы — html-страницы. Рёбра: href в html, строки-ссылки "….html" в модулях страницы (включая общие), пункты меню core/nav.js (если страница подключает nav.js).
// Проверка: с любой страницы на любую другую ≤ 2 кликов (hub.html — служебная, в проверку не входит); нет ссылок на несуществующие страницы.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] || path.join(here, ".."));
const SERVICE = new Set(["hub.html"]);
const rel = (p) => path.relative(ROOT, p).split(path.sep).join("/");
const pages = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { if (f === "docs" || f === "tools" || f === "assets" && d === ROOT) continue; const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) walk(p); else if (f.endsWith(".html")) pages.push(p); } })(ROOT);
const read = (p) => fs.readFileSync(p, "utf8");

// модули страницы: <script type="module" src> и их статические импорты
function modulesOf(html) {
  const seen = new Set(); const dir = path.dirname(html);
  const add = (p) => { if (seen.has(p) || !fs.existsSync(p)) return; seen.add(p); const t = read(p);
    for (const m of t.matchAll(/(?:import|export)\b[^;"']*?\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g)) { const s = m[1] || m[2] || m[3]; if (s && s.startsWith(".")) add(path.resolve(path.dirname(p), s)); } };
  for (const m of read(html).matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)) add(path.resolve(dir, m[1]));
  return [...seen];
}
const { PAGES } = await import(pathToFileURL(path.join(ROOT, "assets/js/core/links.js")).href);
const navKeys = Object.values(PAGES);
const edges = new Map(); const problems = []; const hasNav = new Set();
const target = (from, ref, base) => { const u = ref.split("#")[0].split("?")[0]; if (!u || /^(https?:|mailto:|data:|javascript:)/.test(u) || !u.endsWith(".html")) return null; return path.resolve(base, u); };
for (const html of pages) {
  const out = new Set(); const dir = path.dirname(html); const text = read(html);
  const add = (t, what) => { if (!t) return; if (!fs.existsSync(t)) { problems.push(rel(html) + " → " + rel(t) + " (" + what + ")"); return; } out.add(rel(t)); };
  for (const m of text.matchAll(/\bhref\s*=\s*"([^"]*)"/g)) add(target(html, m[1], dir), "html");
  const mods = modulesOf(html);
  for (const mp of mods) {
    if (rel(mp) === "assets/js/core/nav.js") { hasNav.add(rel(html)); }
    if (rel(mp) === "assets/js/core/links.js") continue; // PAGES — корневые пути, учитываются через меню
    for (const m of read(mp).matchAll(/["'`]((?:\.{1,2}\/)?[^"'`\s<>(){}\\$]*\.html)(?:[?#][^"'`\s]*)?["'`]/g)) {
      if (/^[A-Za-z]+:\/\//.test(m[1])) continue;
      const t = [dir, path.dirname(mp)].map((b) => path.resolve(b, m[1])).find((x) => fs.existsSync(x)); if (t) out.add(rel(t));
    }
  }
  if (hasNav.has(rel(html))) for (const k of navKeys) { const t = path.join(ROOT, k); if (fs.existsSync(t)) out.add(rel(t)); else problems.push(rel(html) + " → " + k + " (меню)"); }
  out.delete(rel(html)); edges.set(rel(html), out);
}
// BFS
const nodes = [...edges.keys()].filter((n) => !SERVICE.has(n));
const dist = (a) => { const d = new Map([[a, 0]]); const q = [a]; while (q.length) { const x = q.shift(); for (const y of edges.get(x) || []) if (!d.has(y)) { d.set(y, d.get(x) + 1); q.push(y); } } return d; };
let worst = 0; const far = [];
for (const a of nodes) { const d = dist(a); for (const b of nodes) { if (a === b) continue; const k = d.get(b); if (k === undefined || k > 2) far.push(a + " → " + b + " : " + (k === undefined ? "недостижима" : k + " клика")); else worst = Math.max(worst, k); } }
console.log("Страниц: " + nodes.length + "; страниц с меню разделов: " + [...hasNav].filter((n) => !SERVICE.has(n)).length);
console.log("Без меню: " + (nodes.filter((n) => !hasNav.has(n)).join(", ") || "—"));
console.log("Максимум кликов между любыми двумя страницами: " + worst);
if (problems.length) { console.log("\nССЫЛКИ НА НЕСУЩЕСТВУЮЩИЕ СТРАНИЦЫ (" + problems.length + "):"); problems.forEach((p) => console.log("  " + p)); }
if (far.length) { console.log("\nДАЛЬШЕ 2 КЛИКОВ (" + far.length + "):"); far.slice(0, 30).forEach((p) => console.log("  " + p)); }
if (problems.length || far.length) process.exit(1);
console.log("\nOK: все пары страниц связаны не более чем 2 кликами, битых ссылок на страницы нет");
