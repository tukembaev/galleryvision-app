// Боковая панель произведения.
import { $, esc, ic, toast, lsGet, lsSet } from "../../../assets/js/core/ui.js";
import { WORKS, PERIODS, ST } from "./data.js";
import { thumb } from "./thumbs.js";
import { ORDER } from "./tree.js";

const P = (id) => PERIODS.find((p) => p.id === id);
let cur = null, hooks = {};
export function initPanel(h) {
  hooks = h; const d = $("#drawer"); $("#dsc").onclick = () => closePanel();
  d.addEventListener("click", (e) => {
    const t = e.target; if (t.closest("[data-dclose]")) return closePanel();
    const nx = t.closest("[data-pn]"); if (nx) return openPanel(nx.dataset.pn);
    const a = t.closest("[data-act]"); if (!a) return; const w = WORKS.find((x) => x.id === cur);
    if (a.dataset.act === "open") { if (w.link) location.href = w.link; else toast("Картина откроется в музее — здесь демо-режим"); }
    else if (a.dataset.act === "deep") { if (w.link) location.href = w.link; else toast("Глубокое изучение этой картины скоро появится"); }
    else if (a.dataset.act === "add") { lsSet("hg-author-add-" + w.id, 1); toast("«" + w.t + "» добавлена в коллекцию (демо)"); a.disabled = true; a.textContent = "В коллекции"; }
    else if (a.dataset.act === "tree") { closePanel(); hooks.onTree && hooks.onTree(w.id); }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && cur) closePanel(); });
}
export function openPanel(id) {
  const w = WORKS.find((x) => x.id === id); if (!w) return; cur = id;
  const i = ORDER.findIndex((x) => x.id === id), pv = ORDER[i - 1], nx = ORDER[i + 1], p = P(w.per), own = w.state !== "none" || lsGet("hg-author-add-" + id, 0);
  const d = $("#drawer"); d.classList.add("open"); d.setAttribute("aria-hidden", "false");
  $("#dr-in").innerHTML = `<div class="dr-top"><span class="chip dark" style="--c:${p.col}"><i class="dot" style="background:${p.col}"></i>${p.n}</span><button class="ibtn" data-dclose aria-label="Закрыть">${ic("x", 14)}</button></div>
  <div class="dr-img ${w.state === "none" ? "lock" : ""}"><img src="${thumb(w)}" alt="">${w.state === "none" ? `<span class="lk">${ic("lock", 22)}<small>Ещё не собрана</small></span>` : ""}${w.key ? `<i class="nd-k big">${ic("star", 13, true)} Ключевая</i>` : ""}</div>
  <h3 class="dr-h">${esc(w.t)}</h3><p class="mono dr-m">${w.y} · ${p.place}</p>
  <div class="chips-l"><span class="chip">${w.mv}</span><span class="chip st-${w.state}">${ST[w.state]}</span><span class="chip">${p.y}</span></div>
  <p class="dr-n">${w.note}</p>
  <div class="dr-a"><button class="btn big" data-act="open">${ic("frame", 14)} Открыть картину</button><button class="btn ghost" data-act="deep">${ic("brush", 14)} Глубокое изучение</button>${own ? "" : `<button class="btn ghost" data-act="add">${ic("plus", 14)} В коллекцию</button>`}<button class="txt-btn" data-act="tree">${ic("compass", 12)} Показать на древе</button></div>
  <div class="dr-nav"><button ${pv ? `data-pn="${pv.id}"` : "disabled"}>${ic("arrow", 12).replace("<svg", "<svg style='transform:scaleX(-1)'")}<span><small>Раньше</small>${pv ? esc(pv.t) : "—"}</span></button><button ${nx ? `data-pn="${nx.id}"` : "disabled"}><span><small>Позже</small>${nx ? esc(nx.t) : "—"}</span>${ic("arrow", 12)}</button></div>`;
  hooks.onSelect && hooks.onSelect(id);
}
export function closePanel() { cur = null; const d = $("#drawer"); d.classList.remove("open"); d.setAttribute("aria-hidden", "true"); hooks.onSelect && hooks.onSelect(null); }
