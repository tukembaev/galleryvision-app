// Древо автора: переключатель видов (шаг 8). Хронодерево (горизонтальное, прежнее — tree.js), вертикальное древо,
// которое «растёт» по мере прокрутки внутри своего контейнера (корень — начало творчества, ветви — периоды, листья — картины),
// и лента времени по годам. Клик по листу / карточке открывает общую модалку «Подробнее».
import { $, $$, esc, ic, lsGet, lsSet } from "../../../assets/js/core/ui.js";
import { PERIODS, WORKS, ST } from "./data.js";
import { thumb } from "./thumbs.js";
import { ORDER } from "./tree.js";

export const MODES = [["chrono", "Хронодерево"], ["vertical", "Вертикальное"], ["timeline", "Лента времени"]];
const KEY = "hg-author-treemode";
const perOf = (w) => PERIODS.find((p) => p.id === w.per);

/* ---------- переключатель ---------- */
export function modesBarHTML() {
  return '<div class="tm-bar"><div class="seg" id="tmode" role="tablist" aria-label="Вид древа">' +
    MODES.map(([k, n]) => '<button type="button" role="tab" data-tm="' + k + '" aria-selected="false">' + n + "</button>").join("") +
    '</div><span class="tm-hint mono" id="tm-hint"></span></div>';
}
const HINT = { chrono: "Ветви — периоды слева направо, узлы — картины", vertical: "Прокручивайте внутри древа — оно растёт от корня к вершине творчества", timeline: "Все работы по годам — от первых рисунков до Овера" };

/* ---------- вертикальное древо ---------- */
const VW = 760, C = VW / 2, LEAF = 54;
function bez(p0, p1, p2, p3, t) { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; }
function bezD(p0, p1, p2, p3, t) { const u = 1 - t; return [3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]), 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])]; }
function verticalLayout() {
  let y = 150; const blocks = [], leaves = [];
  PERIODS.forEach((p, i) => {
    const ws = ORDER.filter((w) => w.per === p.id); if (!ws.length) return;
    const side = i % 2 ? 1 : -1, h = 150 + ws.length * 44;
    const p0 = [C, y], p1 = [C, y + h * 0.3], p2 = [C + side * 150, y + h * 0.35], p3 = [C + side * 320, y + h * 0.82];
    ws.forEach((w, k) => {
      const t = 0.2 + (0.8 * (k + 0.5)) / ws.length, pt = bez(p0, p1, p2, p3, t), d = bezD(p0, p1, p2, p3, t), L = Math.hypot(d[0], d[1]) || 1;
      const nx = -d[1] / L, ny = d[0] / L, off = (k % 2 ? 1 : -1) * 40;
      const lx = Math.max(LEAF / 2 + 6, Math.min(VW - LEAF / 2 - 6, pt[0] + nx * off)), ly = pt[1] + ny * off;
      leaves.push({ w, p, x: lx, y: ly, bx: pt[0], by: pt[1], k, block: blocks.length });
    });
    blocks.push({ p, i, side, y, h, d: "M" + p0 + " C" + p1 + " " + p2 + " " + p3 });
    y += h + 40;
  });
  return { blocks, leaves, H: y + 110 };
}
function verticalHTML() {
  const { blocks, leaves, H } = verticalLayout(), first = ORDER[0], last = ORDER[ORDER.length - 1];
  const svg = '<svg class="vt-svg" viewBox="0 0 ' + VW + " " + H + '" width="' + VW + '" height="' + H + '" aria-hidden="true">' +
    '<path class="vt-trunk-bg" d="M' + C + " 70 L" + C + " " + (H - 70) + '"/><path class="vt-trunk" id="vt-trunk" pathLength="1" d="M' + C + " 70 L" + C + " " + (H - 70) + '"/>' +
    blocks.map((b) => '<path class="vt-br" data-b="' + b.i + '" pathLength="1" style="--c:' + b.p.col + '" d="' + b.d + '"/>').join("") +
    leaves.map((l) => '<line class="vt-tw" data-b="' + l.block + '" style="--c:' + l.p.col + ";--k:" + l.k + '" x1="' + l.bx.toFixed(1) + '" y1="' + l.by.toFixed(1) + '" x2="' + l.x.toFixed(1) + '" y2="' + l.y.toFixed(1) + '"/>').join("") +
    '<circle class="vt-root" cx="' + C + '" cy="70" r="11"/><circle class="vt-top" cx="' + C + '" cy="' + (H - 70) + '" r="9"/></svg>';
  const labels = blocks.map((b) => '<div class="vt-lab" data-b="' + b.i + '" style="top:' + (b.y - 34) + "px;" + (b.side < 0 ? "right:" + (VW - C + 16) : "left:" + (C + 16)) + "px;--c:" + b.p.col + '"><b>0' + (b.i + 1) + "</b><span>" + esc(b.p.n) + "</span><small>" + esc(b.p.y) + " · " + esc(b.p.place) + "</small></div>").join("");
  const lv = leaves.map((l) => '<button type="button" class="vt-leaf ' + (l.w.state === "none" ? "lock" : "got") + (l.w.key ? " key" : "") + '" data-open="' + l.w.id + '" data-b="' + l.block + '" style="left:' + l.x.toFixed(1) + "px;top:" + l.y.toFixed(1) + "px;--c:" + l.p.col + ";--k:" + l.k + '" title="' + esc(l.w.t) + ", " + l.w.y + " · " + ST[l.w.state] + '"><img alt="" loading="lazy" data-vth="' + l.w.id + '">' + (l.w.state === "none" ? '<i class="vt-l">' + ic("lock", 11) + "</i>" : "") + '<span class="vt-cap"><b>' + esc(l.w.t) + "</b><small>" + l.w.y + "</small></span></button>").join("");
  return '<div class="vt-vp" id="vt-vp" tabindex="0" aria-label="Вертикальное древо: прокручивайте, чтобы оно росло"><div class="vt-in" style="width:' + VW + "px;height:" + H + 'px">' + svg + labels + lv +
    '<div class="vt-cap-root" style="top:96px;left:' + C + 'px"><b>Начало пути</b><small>' + first.y + " · " + esc(perOf(first).place) + '</small></div>' +
    '<div class="vt-cap-root top" style="top:' + (H - 52) + "px;left:" + C + 'px"><b>Последние работы</b><small>' + last.y + " · " + esc(perOf(last).place) + "</small></div></div></div>" +
    '<div class="vt-ft"><span class="mono" id="vt-pct">Выросло 0%</span><span class="meter"><i id="vt-prog" style="--p:0%"></i></span><span class="mono">' + WORKS.length + " картин · " + PERIODS.length + " периодов</span></div>";
}
function initVertical(root) {
  const vp = $("#vt-vp", root), trunk = $("#vt-trunk", root);
  $$("img[data-vth]", root).forEach((im) => { const w = WORKS.find((x) => x.id === im.dataset.vth); im.src = thumb(w); });
  const blocks = new Set();
  const grow = () => {
    const max = vp.scrollHeight - vp.clientHeight, p = max > 0 ? vp.scrollTop / max : 1;
    const reach = vp.scrollTop + vp.clientHeight * 0.88;
    trunk.style.strokeDashoffset = String(1 - Math.min(1, (reach - 70) / (vp.scrollHeight - 140)));
    $$("[data-b]", root).forEach((el) => {
      const top = el.classList.contains("vt-br") || el.tagName === "line" ? null : el.offsetTop;
      if (top == null) return;
      if (top < reach) { el.classList.add("on"); blocks.add(el.dataset.b); }
    });
    $$(".vt-br,.vt-tw", root).forEach((el) => { if (blocks.has(el.dataset.b)) el.classList.add("on"); });
    const pct = Math.round(Math.max(0, Math.min(1, p)) * 100);
    $("#vt-pct", root).textContent = "Выросло " + pct + "%"; $("#vt-prog", root).style.setProperty("--p", pct + "%");
  };
  let raf = 0; vp.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; grow(); }); }, { passive: true });
  return { show: () => { vp.scrollTop = 0; root.querySelectorAll(".on").forEach((e) => e.classList.remove("on")); blocks.clear(); requestAnimationFrame(grow); } };
}

/* ---------- лента времени ---------- */
function timelineHTML() {
  const years = [...new Set(ORDER.map((w) => w.y))];
  return '<ol class="tl-y">' + years.map((y, i) => {
    const ws = ORDER.filter((w) => w.y === y), p = perOf(ws[0]);
    return '<li style="--c:' + p.col + ";--i:" + i + '"><div class="tl-yr"><b class="mono">' + y + "</b><small>" + esc(p.n) + "</small></div><i class=\"tl-dot\"></i>" +
      '<div class="tl-ws">' + ws.map((w) => '<button type="button" class="tl-w ' + (w.state === "none" ? "lock" : "") + '" data-open="' + w.id + '" title="' + esc(w.t) + " · " + ST[w.state] + '"><img alt="" loading="lazy" data-tth="' + w.id + '"><span><b>' + esc(w.t) + "</b><small>" + ST[w.state] + (w.key ? " · ключевая" : "") + "</small></span></button>").join("") + "</div></li>";
  }).join("") + "</ol>";
}

/* ---------- инициализация ---------- */
export function initTreeModes(sec, { open }) {
  const chrono = $("#treeroot", sec), vt = $("#vtree", sec), tl = $("#ttl", sec);
  let vtCtl = null, tlDone = false;
  const set = (m) => {
    if (!MODES.some(([k]) => k === m)) m = "chrono";
    $$("[data-tm]", sec).forEach((b) => { const on = b.dataset.tm === m; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    chrono.hidden = m !== "chrono"; vt.hidden = m !== "vertical"; tl.hidden = m !== "timeline";
    if (m === "vertical") { if (!vtCtl) { vt.innerHTML = verticalHTML(); vtCtl = initVertical(vt); } vtCtl.show(); }
    if (m === "timeline" && !tlDone) { tl.innerHTML = timelineHTML(); $$("img[data-tth]", tl).forEach((im) => { im.src = thumb(WORKS.find((x) => x.id === im.dataset.tth)); }); tlDone = true; }
    $("#tm-hint", sec).textContent = HINT[m]; lsSet(KEY, m);
  };
  $("#tmode", sec).addEventListener("click", (e) => { const b = e.target.closest("[data-tm]"); if (b) set(b.dataset.tm); });
  [vt, tl].forEach((box) => box.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) open(b.dataset.open); }));
  set(new URLSearchParams(location.search).get("tree") || lsGet(KEY, "chrono"));
  return { set };
}
