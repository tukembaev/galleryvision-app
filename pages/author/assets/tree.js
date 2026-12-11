// Artist Chronotree: ветви = периоды творчества, узлы = картины в хронологическом порядке.
import { $, $$, esc, ic } from "../../../assets/js/core/ui.js";
import { PERIODS, WORKS, ST } from "./data.js";
import { thumb } from "./thumbs.js";

const NW = 196, GAP = 96, X0 = 150, H = 700, MID = 340, STEM = 40;
const rank = (w) => w.y * 100 + WORKS.indexOf(w);
export const ORDER = [...WORKS].sort((a, b) => rank(a) - rank(b));
const LAY = (() => {
  let x = X0; const segs = [], pos = {};
  PERIODS.forEach((p) => {
    const ws = ORDER.filter((w) => w.per === p.id), y = MID + p.delta, x0 = x;
    ws.forEach((w, i) => { pos[w.id] = { x: x0 + NW / 2 + i * NW, y, side: i % 2 ? "dn" : "up" }; });
    x = x0 + ws.length * NW; segs.push({ p, ws, x0, x1: x, y }); x += GAP;
  });
  return { segs, pos, W: x + 60 };
})();

export function treeHTML() {
  const { segs, pos, W } = LAY;
  const years = []; segs.forEach((s) => { const seen = new Set(); s.ws.forEach((w) => { if (!seen.has(w.y)) { seen.add(w.y); years.push([w.y, pos[w.id].x - NW / 2 + 20]); } }); });
  const trunk = `<circle class="seed" cx="64" cy="${MID}" r="9"/><text class="sdt" x="64" y="${MID + 28}" text-anchor="middle">1881</text>` + segs.map((s, i) => {
    const prev = segs[i - 1], sx = i ? prev.x1 : 64, sy = i ? prev.y : MID;
    return `<path class="br cn" pathLength="1" style="--c:${s.p.col};--d:${i * 0.9}s" d="M${sx} ${sy} C${sx + 60} ${sy} ${s.x0 - 50} ${s.y} ${s.x0} ${s.y}"/><path class="br" pathLength="1" style="--c:${s.p.col};--d:${i * 0.9 + 0.5}s" d="M${s.x0} ${s.y} L${s.x1} ${s.y}"/>`;
  }).join("");
  const stems = WORKS.map((w) => { const q = pos[w.id], d = q.side === "up" ? -STEM : STEM, col = PERIODS.find((p) => p.id === w.per).col; return `<g class="stem" data-w="${w.id}" style="--c:${col}"><line x1="${q.x}" y1="${q.y}" x2="${q.x}" y2="${q.y + d}"/><circle cx="${q.x}" cy="${q.y}" r="${w.key ? 6 : 4}"/></g>`; }).join("");
  const bands = segs.map((s, i) => `<div class="pbg" data-p="${s.p.id}" style="left:${s.x0 - GAP / 2 + (i ? 0 : 40)}px;width:${s.x1 - s.x0 + GAP}px;--c:${s.p.col}"></div><button class="pband" data-pj="${s.p.id}" style="left:${s.x0}px;width:${s.x1 - s.x0 - 10}px;--c:${s.p.col}"><b>0${i + 1}</b><span>${s.p.n}</span><small>${s.p.y} · ${s.p.place}</small></button>`).join("");
  const nodes = WORKS.map((w, i) => { const q = pos[w.id], top = q.side === "up" ? q.y - STEM : q.y + STEM; const col = PERIODS.find((p) => p.id === w.per).col;
    return `<button class="nd ${q.side} ${w.state === "none" ? "lock" : "got"} ${w.key ? "key" : ""} ${w.state}" data-open="${w.id}" data-per="${w.per}" data-y="${w.y}" style="left:${q.x}px;top:${top}px;--c:${col};--i:${ORDER.indexOf(w)}" title="${esc(w.t)}, ${w.y}"><span class="nd-t"><img data-th="${w.id}" alt="">${w.state === "none" ? `<i class="nd-l">${ic("lock", 14)}</i>` : w.state === "studied" ? `<i class="nd-b">${ic("book", 11)}</i>` : `<i class="nd-b">${ic("check", 11)}</i>`}${w.key ? `<i class="nd-k">${ic("star", 11, true)}</i>` : ""}</span><b>${esc(w.t)}</b><small>${w.y}</small></button>`; }).join("");
  const ruler = years.map(([y, x]) => `<span class="yr" style="left:${x}px">${y}</span>`).join("");
  return `<div class="tree-tb"><div class="tb-l"><div class="seg" id="tf-per"><button class="on" data-p="all">Все периоды</button>${PERIODS.map((p) => `<button data-p="${p.id}" style="--c:${p.col}"><i></i>${p.n.replace("Ранний период", "Ранний")}</button>`).join("")}</div></div>
  <div class="tb-r"><div class="seg" id="tf-col"><button class="on" data-c="all">Все</button><button data-c="got">Собранные</button><button data-c="none">Несобранные</button></div><button class="chip-t" id="tf-key" aria-pressed="false">${ic("star", 11, true)} Ключевые</button>
    <label class="yrs">Годы <select class="slct" id="tf-from">${[1881, 1882, 1883, 1884, 1885, 1886, 1887, 1888, 1889, 1890].map((y) => `<option>${y}</option>`).join("")}</select>–<select class="slct" id="tf-to">${[1881, 1882, 1883, 1884, 1885, 1886, 1887, 1888, 1889, 1890].map((y) => `<option ${y === 1890 ? "selected" : ""}>${y}</option>`).join("")}</select></label></div></div>
  <div class="tree-vp" id="tvp"><div class="tree-sz" id="tsz" style="width:${W}px;height:${H}px"><div class="tree-in" id="tin" style="width:${W}px;height:${H}px">
    ${bands}<svg class="tree-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g>${trunk}</g><g>${stems}</g></svg>${nodes}<div class="ruler" style="width:${W}px">${ruler}</div></div></div></div>
  <div class="tree-ft"><div class="legend"><span><i class="lg k"></i>Ключевая работа</span><span><i class="lg g"></i>Собрана</span><span><i class="lg n"></i>Не собрана</span><span>${ic("book", 11)} Изучена подробно</span></div>
    <div class="tree-ct"><span class="mono" id="tcount"></span><span class="meter"><i id="tprog" style="--p:0%"></i></span><button class="ibtn" id="tz-" aria-label="Меньше">${ic("minus", 13)}</button><b class="mono" id="tzv">100%</b><button class="ibtn" id="tz+" aria-label="Больше">${ic("plus", 13)}</button><button class="ibtn" id="tl" aria-label="Назад">${ic("arrow", 13).replace("<svg", "<svg style='transform:scaleX(-1)'")}</button><button class="ibtn" id="tr" aria-label="Вперёд">${ic("arrow", 13)}</button></div></div>
  <p class="disc">${ic("shield", 14)}<span>Это древо творческой жизни, а не генеалогия картин — ветви показывают периоды, а не происхождение одной работы от другой.</span></p>`;
}

export function initTree(root, { open }) {
  const vp = $("#tvp", root), sz = $("#tsz", root), inn = $("#tin", root), nodes = $$(".nd", root);
  const f = { per: "all", col: "all", key: false, from: 1881, to: 1890 }; let z = 1;
  nodes.forEach((n) => { const w = WORKS.find((x) => x.id === n.dataset.open); $("img", n).src = thumb(w); });
  const apply = () => { let c = 0; nodes.forEach((n) => { const w = WORKS.find((x) => x.id === n.dataset.open); const ok = (f.per === "all" || w.per === f.per) && (f.col === "all" || (f.col === "got" ? w.state !== "none" : w.state === "none")) && (!f.key || w.key) && w.y >= f.from && w.y <= f.to; n.classList.toggle("dim", !ok); n.disabled = !ok; ok && c++; });
    $$(".stem", root).forEach((s) => { const n = nodes.find((x) => x.dataset.open === s.dataset.w); s.classList.toggle("dim", n.classList.contains("dim")); });
    $$(".pband,.pbg", root).forEach((b) => b.classList.toggle("dim", f.per !== "all" && (b.dataset.pj || b.dataset.p) !== f.per)); $("#tcount", root).textContent = "Показано " + c + " из " + nodes.length; };
  const setZ = (v) => { z = Math.max(0.6, Math.min(1.3, v)); inn.style.transform = "scale(" + z + ")"; sz.style.width = inn.offsetWidth * z + "px"; sz.style.height = H * z + "px"; $("#tzv", root).textContent = Math.round(z * 100) + "%"; };
  const toX = (x) => vp.scrollTo && vp.scrollTo({ left: Math.max(0, x * z - 120), behavior: "smooth" });
  const grow = () => { root.classList.add("grow"); };
  if (typeof IntersectionObserver !== "undefined") { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { grow(); io.disconnect(); } }), { threshold: 0.2 }); io.observe(vp); } else grow();
  $("#tf-per", root).onclick = (e) => { const b = e.target.closest("[data-p]"); if (!b) return; $$("#tf-per button", root).forEach((x) => x.classList.toggle("on", x === b)); f.per = b.dataset.p; apply(); const s = LAY.segs.find((s) => s.p.id === f.per); toX(s ? s.x0 - 40 : 0); };
  $("#tf-col", root).onclick = (e) => { const b = e.target.closest("[data-c]"); if (!b) return; $$("#tf-col button", root).forEach((x) => x.classList.toggle("on", x === b)); f.col = b.dataset.c; apply(); };
  $("#tf-key", root).onclick = (e) => { f.key = !f.key; e.currentTarget.setAttribute("aria-pressed", f.key); e.currentTarget.classList.toggle("on", f.key); apply(); };
  $("#tf-from", root).onchange = (e) => { f.from = +e.target.value; apply(); }; $("#tf-to", root).onchange = (e) => { f.to = +e.target.value; apply(); };
  $("#tz-", root).onclick = () => setZ(z - 0.15); $('[id="tz+"]', root).onclick = () => setZ(z + 0.15);
  $("#tl", root).onclick = () => vp.scrollBy && vp.scrollBy({ left: -600, behavior: "smooth" }); $("#tr", root).onclick = () => vp.scrollBy && vp.scrollBy({ left: 600, behavior: "smooth" });
  vp.addEventListener("scroll", () => $("#tprog", root).style.setProperty("--p", (vp.scrollLeft / Math.max(1, vp.scrollWidth - vp.clientWidth)) * 100 + "%"), { passive: true });
  /* перетаскивание мышью */
  let drag = null; vp.addEventListener("pointerdown", (e) => { if (e.target.closest(".nd,.pband")) return; drag = { x: e.clientX, l: vp.scrollLeft }; vp.classList.add("drag"); });
  addEventListener("pointermove", (e) => { if (drag) vp.scrollLeft = drag.l - (e.clientX - drag.x); }); addEventListener("pointerup", () => { drag = null; vp.classList.remove("drag"); });
  vp.addEventListener("click", (e) => { const n = e.target.closest("[data-open]"), p = e.target.closest("[data-pj]"); if (n) { nodes.forEach((x) => x.classList.toggle("sel", x === n)); open(n.dataset.open); } else if (p) $("#tf-per [data-p=" + p.dataset.pj + "]", root).click(); });
  apply();
  return { select: (id) => nodes.forEach((x) => x.classList.toggle("sel", x.dataset.open === id)), focus: (id) => { const q = LAY.pos[id]; q && toX(q.x - 300); } };
}
