import { get, commit } from "../../assets/js/core/state.js";
import { RARITIES, RARITY_FACE, normalizeRarity, rankIndex } from "../../assets/js/core/economy.js";
import { FAMILIES, ASPECTS, ASPECT_KEYS } from "../../assets/js/core/aspects.js";
import { distillYield, performDistill, treeMods } from "../../assets/js/core/workshop.js";
import { museumPainting, imageUrl, IMG_W, resolveId } from "../../assets/js/catalog/index.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { plural } from "../../assets/js/core/format.js";
import { pageHref } from "../../assets/js/core/links.js";
import { openPainting } from "../../assets/js/painting-modal.js";

const MAX_BATCH = 20;
const FAMILY_ORDER = ["elements", "world", "human", "spirit"];

const IC = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  expand: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/></svg>',
};

const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").trim();
const cardWord = (n) => plural(n, "карта", "карты", "карт");
const essWord = (n) => plural(n, "эссенция", "эссенции", "эссенций");
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  onlyDups: true,
  rarity: "all",
  aspect: "all",
  query: "",
  sel: new Map(), // id -> count
  confirmLast: false,
  distilling: false,
  highlightId: null,
};

let rootEl = null;
let helpers = { toast: () => {}, svgDistill: () => "" };

function ownedEntries() {
  const owned = get().owned || {};
  const list = [];
  for (const [id, rec] of Object.entries(owned)) {
    const n = rec && rec.n ? rec.n : 0;
    if (n <= 0) continue;
    const p = museumPainting(id);
    if (!p) continue;
    list.push({ id, n, p, rarity: normalizeRarity(p.rarity) });
  }
  list.sort((a, b) => {
    const ad = a.rarity === "divine" ? 1 : 0;
    const bd = b.rarity === "divine" ? 1 : 0;
    if (ad !== bd) return ad - bd;
    if (b.n !== a.n) return b.n - a.n;
    const rr = rankIndex(b.rarity) - rankIndex(a.rarity);
    if (rr !== 0) return rr;
    return a.p.title.localeCompare(b.p.title, "ru");
  });
  return list;
}

function pruneSelection() {
  const owned = get().owned || {};
  let total = 0;
  for (const [id, k] of [...state.sel.entries()]) {
    const p = museumPainting(id);
    const have = owned[id] && owned[id].n ? owned[id].n : 0;
    if (!p || normalizeRarity(p.rarity) === "divine" || have <= 0) {
      state.sel.delete(id);
      continue;
    }
    const clamped = Math.min(k, have, Math.max(0, MAX_BATCH - total));
    if (clamped <= 0) state.sel.delete(id);
    else { state.sel.set(id, clamped); total += clamped; }
  }
  if (!hasLastCopy()) state.confirmLast = false;
}

function totalSelected() {
  let n = 0;
  for (const k of state.sel.values()) n += k;
  return n;
}

function hasLastCopy() {
  const owned = get().owned || {};
  for (const [id, k] of state.sel) {
    const have = owned[id] && owned[id].n ? owned[id].n : 0;
    if (have > 0 && k >= have) return true;
  }
  return false;
}

function adjust(id, delta) {
  if (state.distilling) return;
  const p = museumPainting(id);
  if (!p || normalizeRarity(p.rarity) === "divine") return;
  const have = (get().owned[id] && get().owned[id].n) || 0;
  if (have <= 0) return;
  const cur = state.sel.get(id) || 0;
  const tot = totalSelected();
  if (delta > 0 && tot >= MAX_BATCH) {
    helpers.toast("В перегонном кубе максимум " + MAX_BATCH + " карт");
    return;
  }
  const next = Math.max(0, Math.min(have, cur + delta, cur + (MAX_BATCH - tot)));
  if (next === cur) return;
  if (next <= 0) state.sel.delete(id);
  else state.sel.set(id, next);
  if (!hasLastCopy()) state.confirmLast = false;
  updateDynamic();
}

function fillExtraCopies() {
  if (state.distilling) return;
  const entries = ownedEntries();
  let left = MAX_BATCH - totalSelected();
  if (left <= 0) return;
  let added = 0;
  for (const e of entries) {
    if (left <= 0) break;
    if (e.rarity === "divine" || e.n <= 1) continue;
    const cur = state.sel.get(e.id) || 0;
    const safeCap = e.n - 1;
    if (cur >= safeCap) continue;
    const take = Math.min(safeCap - cur, left);
    state.sel.set(e.id, cur + take);
    left -= take;
    added += take;
  }
  if (!added) helpers.toast("Свободных повторов больше нет");
  updateDynamic();
}

function clearSelection() {
  if (state.distilling || !state.sel.size) return;
  state.sel.clear();
  state.confirmLast = false;
  updateDynamic();
}

export function preselectArt(rawId, { toast } = {}) {
  const cid = resolveId(rawId);
  if (!cid) { if (toast) toast("Картина не найдена"); return false; }
  const p = museumPainting(cid);
  if (!p) { if (toast) toast("Картина не найдена"); return false; }
  const rec = (get().owned || {})[cid];
  if (!rec || !(rec.n > 0)) { if (toast) toast("Этой картины пока нет в коллекции"); return false; }
  if (normalizeRarity(p.rarity) === "divine") {
    if (toast) toast("Божественные картины не перегоняются");
    return false;
  }
  if (rec.n <= 1) state.onlyDups = false;
  state.sel.set(cid, 1);
  state.highlightId = cid;
  if (rootEl) updateDynamic();
  return true;
}

function previewYield() {
  const mods = treeMods(get().workshop);
  let echo = 0;
  const ess = {};
  for (const [id, k] of state.sel) {
    const p = museumPainting(id);
    const y = distillYield(p, mods);
    if (!y) continue;
    echo += y.echo * k;
    for (const [ak, v] of Object.entries(y.ess)) ess[ak] = (ess[ak] || 0) + v * k;
  }
  return { echo, ess, mods };
}

function executeDistill() {
  if (state.distilling) return;
  const count = totalSelected();
  if (!count) return;
  const last = hasLastCopy();
  if (last && !state.confirmLast) return;

  const jobs = [...state.sel.entries()];
  const runCommit = () => {
    let done = 0, gotEcho = 0;
    const gotEss = {};
    for (const [id, k] of jobs) {
      const p = museumPainting(id);
      if (!p) continue;
      for (let i = 0; i < k; i++) {
        const res = performDistill(p, { sacrificeLast: last, save: false });
        if (!res.ok) break;
        done++;
        gotEcho += res.echo || 0;
        for (const [ak, v] of Object.entries(res.ess || {})) gotEss[ak] = (gotEss[ak] || 0) + v;
      }
    }
    state.sel.clear();
    state.confirmLast = false;
    state.distilling = false;
    if (done > 0) {
      commit();
      const essSum = Object.values(gotEss).reduce((a, b) => a + b, 0);
      const essKinds = Object.keys(gotEss).length;
      helpers.toast(
        "Перегнано " + done + " " + cardWord(done) +
        " · <b>+" + fmt(gotEcho) + "</b> эха · <b>+" + fmt(essSum) + "</b> " + essWord(essSum) +
        (essKinds ? " (" + essKinds + " " + plural(essKinds, "вид", "вида", "видов") + ")" : ""),
        3400
      );
    } else {
      updateDynamic();
    }
  };

  if (reducedMotion()) {
    runCommit();
    return;
  }

  state.distilling = true;
  if (rootEl) {
    rootEl.querySelectorAll(".al-item").forEach((el) => el.classList.add("is-dissolving"));
    rootEl.querySelectorAll(".dt-tile.is-sel").forEach((el) => el.classList.add("is-dissolving"));
    const goBtn = rootEl.querySelector("#dt-go");
    if (goBtn) goBtn.disabled = true;
  }
  setTimeout(runCommit, 380);
}

/* ---------- HTML-фрагменты ---------- */
function aspectOptionsHtml() {
  return '<option value="all">Все аспекты</option>' + FAMILY_ORDER.map((fk) => {
    const fam = FAMILIES[fk];
    const opts = ASPECT_KEYS.filter((k) => ASPECTS[k].family === fk)
      .map((k) => '<option value="' + k + '">' + esc(ASPECTS[k].label) + "</option>").join("");
    return '<optgroup label="' + esc(fam.label) + '">' + opts + "</optgroup>";
  }).join("");
}

function rarityOptionsHtml() {
  return '<option value="all">Любая редкость</option>' + RARITIES.map((r) => {
    const f = RARITY_FACE[r];
    return '<option value="' + r + '">' + f.rank + " · " + esc(f.label) + "</option>";
  }).join("");
}

function renderTile(e) {
  const { id, n, p, rarity } = e;
  const face = RARITY_FACE[rarity] || RARITY_FACE.common;
  const chosen = state.sel.get(id) || 0;
  const tot = totalSelected();
  const isDiv = rarity === "divine";
  const isLast = chosen > 0 && chosen >= n;
  const src = imageUrl(id, IMG_W.tile);
  const pRank = rankIndex(rarity);

  const asps = (p.aspects || []).map((row) => {
    if (!Array.isArray(row) || !ASPECTS[row[0]]) return "";
    const a = ASPECTS[row[0]];
    const fam = FAMILIES[a.family];
    const aFace = RARITY_FACE[normalizeRarity(row[1])] || RARITY_FACE.common;
    const isMain = row[2] === 1 || row[2] === true;
    const shine = rankIndex(row[1]) > pRank;
    const tip = a.label + " (" + aFace.rank + " · " + aFace.label + ")" + (isMain ? " — главный аспект ×2" : "") + (shine ? " · сияющий" : "");
    return '<span class="dt-asp' + (isMain ? " is-main" : "") + (shine ? " is-shine" : "") + '" style="--fc:' + fam.css + '" title="' + esc(tip) + '">' + a.glyph + "</span>";
  }).join("");

  const foot = isDiv
    ? '<div class="dt-lock" title="Божественные картины не перегоняются">' + IC.lock + "<span>Не перегоняется</span></div>"
    : chosen > 0
      ? '<div class="dt-step" data-stop="1">' +
          '<button type="button" data-adj="-1" data-id="' + esc(id) + '" aria-label="Убрать копию">−</button>' +
          "<span>" + chosen + " из " + n + "</span>" +
          '<button type="button" data-adj="1" data-id="' + esc(id) + '" aria-label="Добавить копию"' + (chosen >= n || tot >= MAX_BATCH ? " disabled" : "") + ">+</button>" +
        "</div>"
      : '<button class="dt-add" type="button" data-adj="1" data-id="' + esc(id) + '">В куб</button>';

  const cls = "dt-tile" + (chosen > 0 ? " is-sel" : "") + (isDiv ? " is-divine" : "") + (state.highlightId === id ? " is-hl" : "");
  return '<article class="' + cls + '" data-tile="' + esc(id) + '"' + (isDiv ? ' title="Божественные картины не перегоняются"' : "") + ">" +
    '<button class="dt-pic" type="button" data-open="' + esc(id) + '" aria-label="Подробнее: ' + esc(p.title) + '">' +
      (src ? '<img src="' + esc(src) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async">' : '<span class="dt-pic-ph">' + esc(face.rank) + "</span>") +
      '<span class="dt-rar" data-r="' + rarity + '" style="--rc:' + face.css + '"><i aria-hidden="true"></i>' + face.rank + "</span>" +
      '<span class="dt-qty">×' + n + "</span>" +
      (isLast ? '<span class="dt-last-tag">последняя</span>' : "") +
      '<span class="dt-pic-open" aria-hidden="true">' + IC.expand + "</span>" +
    "</button>" +
    '<div class="dt-body" data-pick="' + esc(id) + '">' +
      '<div class="dt-title" title="' + esc(p.title) + '">' + esc(p.title) + "</div>" +
      '<div class="dt-artist">' + esc(p.artistName || "") + "</div>" +
      '<div class="dt-asps">' + asps + "</div>" +
      '<div class="dt-foot">' + foot + "</div>" +
    "</div>" +
  "</article>";
}

function renderEmptyDups(hasAnyOwned) {
  return '<div class="lab-empty">' +
    '<div class="lab-art">' + helpers.svgDistill() + "</div>" +
    '<div class="lab-copy">' +
      '<p class="eyebrow">Нет повторов</p>' +
      "<h3>Повторы появляются <em>из паков</em></h3>" +
      "<p>Когда в коллекции собирается больше одной копии картины, лишние можно растворить в эссенции аспектов и Эхо — сохранив оригинал в музее.</p>" +
      '<div class="lab-acts">' +
        '<a class="btn" href="' + pageHref("store", "tab=packs") + '">Открыть паки в Магазине</a>' +
        (hasAnyOwned ? '<button class="btn ghost" type="button" data-show-all="1">Показать всю коллекцию</button>' : "") +
      "</div>" +
    "</div>" +
  "</div>";
}

function renderAlembic(entries) {
  const tot = totalSelected();
  const owned = get().owned || {};
  const extraAvail = entries.reduce((acc, e) => acc + (e.rarity === "divine" ? 0 : Math.max(0, e.n - 1)), 0);
  const { echo, ess, mods } = previewYield();
  const last = hasLastCopy();
  const essEntries = Object.entries(ess).sort((a, b) => b[1] - a[1]);

  let body = "";
  if (!tot) {
    body = '<div class="al-empty">' +
      helpers.svgDistill() +
      "<span>Выберите до " + MAX_BATCH + " карт в коллекции слева — здесь появится расчёт Эха и эссенций.</span>" +
    "</div>";
  } else {
    const items = [...state.sel.entries()].map(([id, k]) => {
      const p = museumPainting(id);
      if (!p) return "";
      const have = (owned[id] && owned[id].n) || 0;
      const isLast = k >= have;
      const src = imageUrl(id, IMG_W.tile);
      const face = RARITY_FACE[normalizeRarity(p.rarity)] || RARITY_FACE.common;
      return '<div class="al-item' + (isLast ? " is-last" : "") + '">' +
        (src ? '<img class="al-thumb" src="' + esc(src) + '" alt="" loading="lazy">' : '<span class="al-thumb"></span>') +
        '<div class="al-name"><b>' + esc(p.title) + "</b><small>" + face.rank + (isLast ? " · последняя копия" : " · останется " + (have - k)) + "</small></div>" +
        '<span class="al-cnt">×' + k + "</span>" +
        '<button class="al-rm" type="button" data-rm="' + esc(id) + '" aria-label="Убрать из куба">×</button>' +
      "</div>";
    }).join("");

    const essHtml = essEntries.map(([ak, v]) => {
      const a = ASPECTS[ak];
      const fam = FAMILIES[a.family];
      return '<span class="al-epill" style="--fc:' + fam.css + '" title="' + esc(a.label) + '"><i>' + a.glyph + "</i>" + esc(a.label) + " <b>+" + fmt(v) + "</b></span>";
    }).join("");

    const bonusParts = [];
    if (mods.seals > 0) bonusParts.push("Печать ×" + mods.seals + " (+" + Math.round((Math.pow(1.05, mods.seals) - 1) * 100) + "%)");
    const essBoosts = FAMILY_ORDER.filter((f) => mods.essenceNodes[f] > 0).map((f) => FAMILIES[f].label + " +" + Math.round((Math.pow(1.1, mods.essenceNodes[f]) - 1) * 100) + "%");
    if (essBoosts.length) bonusParts.push("Древо: " + essBoosts.join(", "));

    body = '<div class="al-list">' + items + "</div>" +
      '<div class="al-yield">' +
        '<div class="al-echo"><span class="al-echo-l"><i class="ic-echo" aria-hidden="true"></i>Эхо</span><b>+' + fmt(echo) + "</b></div>" +
        (essHtml ? '<div class="al-ess">' + essHtml + "</div>" : "") +
        (bonusParts.length ? '<div class="al-bonus">' + esc(bonusParts.join(" · ")) + "</div>" : "") +
      "</div>" +
      (last
        ? '<label class="al-warn"><input type="checkbox" id="dt-confirm-last"' + (state.confirmLast ? " checked" : "") + '><span>Среди выбранных есть <b>последняя копия</b> — картина исчезнет из коллекции. Подтверждаю перегонку.</span></label>'
        : "");
  }

  const canGo = tot > 0 && (!last || state.confirmLast) && !state.distilling;
  return '<div class="al-head">' +
      '<div><p class="eyebrow">Реторта</p><h3>Перегонный <em>куб</em></h3></div>' +
      '<span class="al-cap"><b>' + tot + "</b> / " + MAX_BATCH + "</span>" +
    "</div>" +
    '<div class="al-quick">' +
      '<button class="al-qbtn" type="button" data-fill-dups="1"' + (extraAvail === 0 || tot >= MAX_BATCH ? " disabled" : "") + ">Все лишние (" + Math.min(extraAvail, MAX_BATCH) + ")</button>" +
      '<button class="al-qbtn" type="button" data-clear-sel="1"' + (tot === 0 ? " disabled" : "") + ">Очистить</button>" +
    "</div>" +
    body +
    '<button class="btn al-go" id="dt-go" type="button"' + (canGo ? "" : " disabled") + ">" +
      (tot ? "Перегнать · " + tot + " " + cardWord(tot) : "Выберите карты") +
    "</button>";
}

function fmtTime(t) {
  if (!t) return "—";
  const d = new Date(t);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function renderLog() {
  const ws = get().workshop || {};
  const rows = (ws.log || []).filter((r) => r && r.kind === "distill").slice(-10).reverse();
  if (!rows.length) return "";
  const items = rows.map((r) => {
    const p = museumPainting(r.id);
    const title = p ? p.title : r.id;
    const essHtml = Object.entries(r.ess || {}).map(([ak, v]) => {
      const a = ASPECTS[ak]; if (!a) return "";
      const fam = FAMILIES[a.family];
      return '<span class="dt-log-g" style="--fc:' + fam.css + '" title="' + esc(a.label + " +" + fmt(v)) + '"><i>' + a.glyph + "</i>+" + fmt(v) + "</span>";
    }).join("");
    return '<li class="dt-log-row">' +
      '<span class="dt-log-t">' + fmtTime(r.t) + "</span>" +
      '<button class="dt-log-name" type="button" data-open="' + esc(r.id) + '">' + esc(title) + "</button>" +
      '<span class="dt-log-res"><i class="ic-echo" aria-hidden="true"></i>+' + fmt(r.echo || 0) + " " + essHtml + "</span>" +
    "</li>";
  }).join("");
  return '<div class="dt-log">' +
    '<div class="dt-log-h"><span class="eyebrow">Журнал перегонок</span><span class="dt-count">последние ' + rows.length + "</span></div>" +
    '<ul class="dt-log-list">' + items + "</ul>" +
  "</div>";
}

function updateDynamic() {
  if (!rootEl) return;
  pruneSelection();
  const entries = ownedEntries();
  const extraCopies = entries.reduce((acc, e) => acc + Math.max(0, e.n - 1), 0);
  const dupCards = entries.filter((e) => e.n > 1);

  const sideNum = rootEl.querySelector("#dt-side-num");
  if (sideNum) sideNum.textContent = fmt(extraCopies);

  const dupBtn = rootEl.querySelector("#dt-dups");
  if (dupBtn) dupBtn.setAttribute("aria-pressed", String(state.onlyDups));
  const rarSel = rootEl.querySelector("#dt-rar");
  if (rarSel && rarSel.value !== state.rarity) rarSel.value = state.rarity;
  const aspSel = rootEl.querySelector("#dt-asp");
  if (aspSel && aspSel.value !== state.aspect) aspSel.value = state.aspect;
  const qInp = rootEl.querySelector("#dt-q");
  if (qInp && document.activeElement !== qInp && qInp.value !== state.query) qInp.value = state.query;

  const q = norm(state.query);
  const base = state.onlyDups ? dupCards : entries;
  const filtered = base.filter((e) => {
    if (state.rarity !== "all" && e.rarity !== state.rarity) return false;
    if (state.aspect !== "all" && !(e.p.aspects || []).some((a) => a && a[0] === state.aspect)) return false;
    if (q && !norm(e.p.title).includes(q) && !norm(e.p.artistName).includes(q)) return false;
    return true;
  });

  const hasFilters = state.rarity !== "all" || state.aspect !== "all" || !!q;
  const countEl = rootEl.querySelector("#dt-count");
  if (countEl) {
    countEl.textContent = filtered.length + " из " + base.length + " " + plural(base.length, "картины", "картин", "картин") +
      (state.onlyDups ? " с повторами" : " в коллекции");
  }
  const resetBtn = rootEl.querySelector("#dt-reset");
  if (resetBtn) resetBtn.hidden = !hasFilters;

  const gridWrap = rootEl.querySelector("#dt-grid-wrap");
  if (gridWrap) {
    if (state.onlyDups && dupCards.length === 0) {
      gridWrap.innerHTML = renderEmptyDups(entries.length > 0);
    } else if (!entries.length) {
      gridWrap.innerHTML = renderEmptyDups(false);
    } else if (!filtered.length) {
      gridWrap.innerHTML = '<div class="dt-none">' +
        "<span>По выбранным фильтрам картин не нашлось.</span>" +
        '<button class="btn ghost sm" type="button" data-reset-filters="1">Сбросить фильтры</button>' +
      "</div>";
    } else {
      gridWrap.innerHTML = '<div class="dt-grid">' + filtered.map(renderTile).join("") + "</div>";
    }
  }

  const alEl = rootEl.querySelector("#dt-alembic");
  if (alEl) alEl.innerHTML = renderAlembic(entries);

  const logEl = rootEl.querySelector("#dt-log-wrap");
  if (logEl) logEl.innerHTML = renderLog();

  if (state.highlightId) {
    const hl = rootEl.querySelector('[data-tile="' + CSS.escape(state.highlightId) + '"]');
    if (hl) hl.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
    state.highlightId = null;
  }
}

function bindEvents(container) {
  container.addEventListener("input", (e) => {
    if (e.target.id === "dt-q") {
      state.query = e.target.value;
      updateDynamic();
    }
  });
  container.addEventListener("change", (e) => {
    if (e.target.id === "dt-rar") { state.rarity = e.target.value; updateDynamic(); }
    else if (e.target.id === "dt-asp") { state.aspect = e.target.value; updateDynamic(); }
    else if (e.target.id === "dt-confirm-last") {
      state.confirmLast = e.target.checked;
      const go = container.querySelector("#dt-go");
      if (go) go.disabled = !(totalSelected() > 0 && state.confirmLast && !state.distilling);
    }
  });
  container.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open]");
    if (openBtn) { openPainting(openBtn.dataset.open); return; }

    const adjBtn = e.target.closest("[data-adj]");
    if (adjBtn) { adjust(adjBtn.dataset.id, Number(adjBtn.dataset.adj)); return; }

    const rmBtn = e.target.closest("[data-rm]");
    if (rmBtn) {
      if (state.distilling) return;
      state.sel.delete(rmBtn.dataset.rm);
      if (!hasLastCopy()) state.confirmLast = false;
      updateDynamic();
      return;
    }

    if (e.target.closest("#dt-dups")) {
      state.onlyDups = !state.onlyDups;
      updateDynamic();
      return;
    }
    if (e.target.closest("[data-show-all]")) {
      state.onlyDups = false;
      updateDynamic();
      return;
    }
    if (e.target.closest("#dt-reset") || e.target.closest("[data-reset-filters]")) {
      state.rarity = "all";
      state.aspect = "all";
      state.query = "";
      updateDynamic();
      return;
    }
    if (e.target.closest("[data-fill-dups]")) { fillExtraCopies(); return; }
    if (e.target.closest("[data-clear-sel]")) { clearSelection(); return; }
    if (e.target.closest("#dt-go")) { executeDistill(); return; }

    if (e.target.closest("[data-stop]")) return;
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const id = pick.dataset.pick;
      const cur = state.sel.get(id) || 0;
      const have = (get().owned[id] && get().owned[id].n) || 0;
      if (cur > 0 && have <= 1) adjust(id, -1);
      else adjust(id, 1);
    }
  });
}

export function renderDistillTab(container, opts = {}) {
  helpers = { ...helpers, ...opts };
  if (rootEl !== container || !container.querySelector(".dt-layout")) {
    rootEl = container;
    container.innerHTML =
      '<div class="sec">' +
        '<div class="sec-h">' +
          '<p class="eyebrow">Извлечение эссенций</p>' +
          "<h2>Перегонка <em>картин</em></h2>" +
          '<p class="sec-d">Растворяйте лишние копии коллекции, чтобы получать эссенции их аспектов и Эхо для Древа. Клик по миниатюре открывает карточку работы.</p>' +
          '<div class="sec-side">Лишних копий<b id="dt-side-num">0</b></div>' +
        "</div>" +
        '<div class="dt-layout">' +
          '<div class="dt-main">' +
            '<div class="dt-bar" role="region" aria-label="Фильтры коллекции">' +
              '<label class="dt-search">' + IC.search + '<input id="dt-q" type="search" placeholder="Картина или художник…" autocomplete="off"></label>' +
              '<button class="dt-toggle" id="dt-dups" type="button" aria-pressed="true"><span class="dt-sw" aria-hidden="true"></span><span>Только повторы</span></button>' +
              '<select class="dt-sel" id="dt-rar" aria-label="Редкость">' + rarityOptionsHtml() + "</select>" +
              '<select class="dt-sel" id="dt-asp" aria-label="Аспект">' + aspectOptionsHtml() + "</select>" +
            "</div>" +
            '<div class="dt-meta">' +
              '<span class="dt-count" id="dt-count"></span>' +
              '<button class="dt-reset" id="dt-reset" type="button" hidden>Сбросить фильтры</button>' +
            "</div>" +
            '<div id="dt-grid-wrap"></div>' +
            '<div id="dt-log-wrap"></div>' +
          "</div>" +
          '<aside class="alembic" id="dt-alembic" aria-label="Перегонный куб"></aside>' +
        "</div>" +
      "</div>";
    if (!container.dataset.dtBound) {
      container.dataset.dtBound = "1";
      bindEvents(container);
    }
  }
  updateDynamic();
}
