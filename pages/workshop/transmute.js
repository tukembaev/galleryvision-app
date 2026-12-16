import { get, commit } from "../../assets/js/core/state.js";
import { RARITIES, RARITY_FACE, normalizeRarity, rankIndex, dupShards } from "../../assets/js/core/economy.js";
import { FAMILIES, ASPECTS, ASPECT_KEYS } from "../../assets/js/core/aspects.js";
import {
  TRANSMUTE_COUNT,
  TRANSMUTE_SHARDS,
  CATALYST_PER_STEP,
  MAGNUM_DAYS,
  treeMods,
  mainAspect,
  isShining,
  insightChance,
  insightRarity,
  transmuteStep,
  magnumReady,
  aspectWeights,
  discountMult,
  performTransmute,
} from "../../assets/js/core/workshop.js";
import { MUSEUM_PAINTINGS, museumPainting, imageUrl, metImg, IMG_W, resolveId } from "../../assets/js/catalog/index.js";
import { MUSEUM_STORE_CARDS } from "../../assets/js/catalog/museum-cards.js";
import { buildCard, RARITY, makeCardBackCanvas } from "../../assets/js/cards.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { dayKey, shiftDay, plural } from "../../assets/js/core/format.js";
import { pageHref } from "../../assets/js/core/links.js";
import { openPainting } from "../../assets/js/painting-modal.js";

const STEPS = ["common", "uncommon", "rare", "epic", "iconic", "sublime"];
const FAMILY_ORDER = ["elements", "world", "human", "spirit"];
const STORE_BY_ID = new Map(MUSEUM_STORE_CARDS.map((c) => [c.id, c]));

const IC = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  expand: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6"/></svg>',
  spark: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.2 9.6 6.4 14.8 8 9.6 9.6 8 14.8 6.4 9.6 1.2 8 6.4 6.4Z"/></svg>',
};

const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").trim();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cardWord = (n) => plural(n, "карта", "карты", "карт");
const essWord = (n) => plural(n, "эссенция", "эссенции", "эссенций");
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  step: "common",
  slots: [], // array of painting ids (length <= TRANSMUTE_COUNT[step])
  catalyst: null, // aspect key or null
  includeSingles: false,
  query: "",
  busy: false,
  reveal: null, // { res, built } | null
};

let rootEl = null;
let helpers = { toast: () => {}, syncShelf: () => {} };
let cardBackUrl = null;
let cdTimer = null;

function getCardBackUrl() {
  if (!cardBackUrl) cardBackUrl = makeCardBackCanvas().toDataURL("image/webp", 0.85);
  return cardBackUrl;
}

function nextRarityOf(r) {
  return RARITIES[rankIndex(r) + 1] || null;
}

function stepLabel(r) {
  const f1 = RARITY_FACE[r];
  const f2 = RARITY_FACE[nextRarityOf(r)];
  return f1.rank + "→" + f2.rank;
}

function magnumRemainingMs(lastMagnum, now = Date.now()) {
  if (!lastMagnum) return 0;
  const unlockKey = shiftDay(dayKey(lastMagnum), MAGNUM_DAYS);
  const [y, m, d] = unlockKey.split("-").map(Number);
  const unlockAt = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
  return Math.max(0, unlockAt - now);
}

function fmtCountdown(ms) {
  if (ms <= 0) return "готов";
  const sec = Math.floor(ms / 1000);
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return d + " д " + h + " ч " + m + " м";
  if (h > 0) return h + " ч " + m + " м";
  const s = sec % 60;
  return m + " м " + String(s).padStart(2, "0") + " с";
}

function ownedOfStep(step) {
  const owned = get().owned || {};
  const list = [];
  for (const [id, rec] of Object.entries(owned)) {
    const n = rec && rec.n ? rec.n : 0;
    if (n <= 0) continue;
    const p = museumPainting(id);
    if (!p || normalizeRarity(p.rarity) !== step) continue;
    list.push({ id, n, p, shining: isShining(p) });
  }
  list.sort((a, b) => {
    if (b.n !== a.n) return b.n - a.n;
    if (a.shining !== b.shining) return a.shining ? -1 : 1;
    return a.p.title.localeCompare(b.p.title, "ru");
  });
  return list;
}

function slotCounts() {
  const map = new Map();
  for (const id of state.slots) map.set(id, (map.get(id) || 0) + 1);
  return map;
}

function maxUsableCopies(have) {
  return state.includeSingles ? have : Math.max(0, have - 1);
}

function pruneSlots() {
  const need = TRANSMUTE_COUNT[state.step] || 0;
  const owned = get().owned || {};
  const used = new Map();
  const kept = [];
  for (const id of state.slots) {
    if (kept.length >= need) break;
    const p = museumPainting(id);
    const have = owned[id] && owned[id].n ? owned[id].n : 0;
    if (!p || normalizeRarity(p.rarity) !== state.step || have <= 0) continue;
    const cap = maxUsableCopies(have);
    const cur = used.get(id) || 0;
    if (cur >= cap) continue;
    used.set(id, cur + 1);
    kept.push(id);
  }
  state.slots = kept;
}

function selectedCards() {
  const cards = [];
  for (const id of state.slots) {
    const p = museumPainting(id);
    if (p) cards.push(p);
  }
  return cards;
}

function unownedStats(step, cards, catalyst) {
  const target = nextRarityOf(step);
  const owned = get().owned || {};
  const ofTarget = MUSEUM_PAINTINGS.filter((p) => p && normalizeRarity(p.rarity) === target);
  let bag = ofTarget;
  let scope = "на ступени " + RARITY_FACE[target].rank;

  if (catalyst) {
    const byCat = ofTarget.filter((p) => mainAspect(p) === catalyst);
    if (byCat.length) {
      bag = byCat;
      scope = "с аспектом «" + ASPECTS[catalyst].label + "»";
    }
  } else if (cards.length) {
    const w = aspectWeights(cards);
    const keys = new Set(Object.keys(w));
    if (keys.size) {
      const byW = ofTarget.filter((p) => keys.has(mainAspect(p)));
      if (byW.length) {
        bag = byW;
        scope = "по аспектам круга";
      }
    }
  }

  const unowned = bag.filter((p) => !(owned[p.id] && owned[p.id].n > 0)).length;
  return { unowned, total: bag.length, scope, target };
}

function stepMeta() {
  const s = get();
  const w = s.workshop || {};
  const mods = treeMods(w);
  const step = state.step;
  const need = TRANSMUTE_COUNT[step];
  const stepNum = transmuteStep(step);
  const baseShards = TRANSMUTE_SHARDS[step];
  const shardsCost = Math.round(baseShards * discountMult(mods.discount));
  const catCost = CATALYST_PER_STEP * stepNum;
  const catHave = state.catalyst ? ((w.ess && w.ess[state.catalyst]) || 0) : 0;
  const isMagnum = step === "sublime";
  const magnumLocked = isMagnum && !mods.magnum;
  const magnumCd = isMagnum && mods.magnum && !magnumReady(w.lastMagnum, Date.now());
  const magnumMs = magnumCd ? magnumRemainingMs(w.lastMagnum, Date.now()) : 0;
  return {
    s, w, mods, step, need, stepNum, baseShards, shardsCost, catCost, catHave,
    isMagnum, magnumLocked, magnumCd, magnumMs,
  };
}

/* ---------- Действия со слотами и катализатором ---------- */
function setStep(nextStep) {
  if (!STEPS.includes(nextStep) || state.busy) return;
  if (state.step === nextStep && !state.reveal) return;
  state.step = nextStep;
  state.slots = [];
  state.reveal = null;
  updateDynamic();
  moveStepInd();
}

export function setCatalyst(aspectKey) {
  if (state.busy) return;
  if (aspectKey && !ASPECTS[aspectKey]) return;
  state.catalyst = state.catalyst === aspectKey ? null : (aspectKey || null);
  if (rootEl) updateDynamic();
}

export function getCatalystState() {
  const meta = stepMeta();
  return {
    catalyst: state.catalyst,
    cost: meta.catCost,
  };
}

function addCardToCircle(id) {
  if (state.busy || state.reveal) return;
  const need = TRANSMUTE_COUNT[state.step];
  if (state.slots.length >= need) {
    helpers.toast("Все " + need + " слота круга уже заполнены");
    return;
  }
  const p = museumPainting(id);
  if (!p || normalizeRarity(p.rarity) !== state.step) return;
  const have = (get().owned && get().owned[id] && get().owned[id].n) || 0;
  const cap = maxUsableCopies(have);
  const cur = slotCounts().get(id) || 0;
  if (cur >= cap) {
    helpers.toast(state.includeSingles ? "Все копии этой картины уже в круге" : "Включите «Единственные копии», чтобы добавить последнюю");
    return;
  }
  state.slots.push(id);
  updateDynamic();
}

function removeOneFromCircle(id) {
  if (state.busy || state.reveal) return;
  const idx = state.slots.lastIndexOf(id);
  if (idx === -1) return;
  state.slots.splice(idx, 1);
  updateDynamic();
}

function removeSlotAt(idx) {
  if (state.busy || state.reveal) return;
  if (idx < 0 || idx >= state.slots.length) return;
  state.slots.splice(idx, 1);
  updateDynamic();
}

function fillSafeDuplicates() {
  if (state.busy || state.reveal) return;
  const need = TRANSMUTE_COUNT[state.step];
  let left = need - state.slots.length;
  if (left <= 0) return;
  const counts = slotCounts();
  let added = 0;
  for (const e of ownedOfStep(state.step)) {
    if (left <= 0) break;
    const cap = Math.max(0, e.n - 1);
    const cur = counts.get(e.id) || 0;
    const take = Math.min(cap - cur, left);
    for (let i = 0; i < take; i++) {
      state.slots.push(e.id);
      left--;
      added++;
    }
  }
  if (!added) helpers.toast("Свободных повторов этой редкости нет");
  updateDynamic();
}

function clearCircle() {
  if (state.busy || !state.slots.length) return;
  state.slots = [];
  updateDynamic();
}

export function preselectArt(rawId, { toast } = {}) {
  const cid = resolveId(rawId);
  const p = cid && museumPainting(cid);
  const say = (t) => { if (toast) toast(t); };
  if (!p) { say("Картина не найдена"); return false; }
  const rec = (get().owned || {})[cid];
  if (!rec || !(rec.n > 0)) { say("Этой картины пока нет в коллекции"); return false; }
  const rarity = normalizeRarity(p.rarity);
  if (!TRANSMUTE_COUNT[rarity]) { say("Эту ступень нельзя трансмутировать"); return false; }
  state.step = rarity;
  state.reveal = null;
  state.slots = [cid];
  if (rec.n <= 1) state.includeSingles = true;
  if (rootEl) updateDynamic();
  return true;
}

/* ---------- Раскрытие карты (та же механика, что в паке) ---------- */
function toCardInput(p) {
  const base = STORE_BY_ID.get(p.id);
  const rar = normalizeRarity(p.rarity);
  if (base) {
    return {
      ...base,
      rarity: rar,
      img: p.img ? metImg(p.img, IMG_W.card) : base.img,
    };
  }
  return {
    id: p.id,
    title: p.title,
    year: p.year || "",
    native: "",
    artist: p.artistName || "",
    artistUp: String(p.artistName || "").toUpperCase(),
    life: p.life || "",
    side: "—",
    img: p.img ? metImg(p.img, IMG_W.card) : "",
    portrait: "gen:mono:" + p.id,
    portraitCap: "МОНОГРАММА",
    portraitPos: 0.3,
    technique: p.technique || "Холст, масло",
    mov: p.movement || "renaissance",
    rarity: rar,
  };
}

function triggerStageShake(stageEl, cls) {
  if (reducedMotion() || !cls || !stageEl) return;
  stageEl.classList.remove("shaking", "shaking-hard");
  void stageEl.offsetWidth;
  stageEl.classList.add(cls);
  setTimeout(() => stageEl.classList.remove(cls), 560);
}

function addAmbientParticles(btn, rarity) {
  if (reducedMotion() || !rarity.particles) return;
  const box = document.createElement("div");
  box.className = "pcard-ambient";
  box.setAttribute("aria-hidden", "true");
  const isSparks = rarity.particles.type === "sparks";
  const count = isSparks ? 14 : 8;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement("span");
    dot.className = "pcard-dot";
    const sz = isSparks ? (3 + Math.random() * 3.5) : (10 + Math.random() * 14);
    dot.style.setProperty("--x", (8 + Math.random() * 84) + "%");
    dot.style.setProperty("--y", (Math.random() * 55) + "%");
    dot.style.setProperty("--sz", sz + "px");
    dot.style.setProperty("--dur", (isSparks ? 1.5 + Math.random() * 1.4 : 3.2 + Math.random() * 2.2) + "s");
    dot.style.setProperty("--del", (-Math.random() * 3.5) + "s");
    dot.style.setProperty("--dx", ((Math.random() - 0.5) * 26) + "px");
    dot.style.setProperty("--op", isSparks ? "0.95" : "0.34");
    dot.style.setProperty("--dot-bg", isSparks
      ? "radial-gradient(circle, #fff 0%, #f5c542 55%, transparent 72%)"
      : "radial-gradient(circle, rgba(192,132,252,0.75) 0%, rgba(168,85,247,0.18) 55%, transparent 75%)");
    box.appendChild(dot);
  }
  btn.appendChild(box);
}

function spawnRevealFx(btn, rarity, stageEl) {
  if (reducedMotion()) return;
  const rev = rarity.reveal || {};
  if (rev.vibrate && navigator.vibrate) navigator.vibrate(rev.vibrate);
  if (rev.shake) triggerStageShake(stageEl, rev.shake);
  const pageFlashEl = document.getElementById("page-flash");
  if (rev.pageFlash && pageFlashEl) {
    pageFlashEl.classList.remove("active");
    void pageFlashEl.offsetWidth;
    pageFlashEl.classList.add("active");
    setTimeout(() => pageFlashEl.classList.remove("active"), 560);
  }

  const fx = document.createElement("div");
  fx.className = "pcard-fx";
  fx.setAttribute("aria-hidden", "true");
  fx.style.setProperty("--fx-color", rarity.color || "#c4a680");

  if (rev.kind === "cloud") {
    const cl = document.createElement("div"); cl.className = "fx-cloud"; fx.appendChild(cl);
  } else if (rev.kind === "ring" || rev.kind === "ring-glints") {
    const rg = document.createElement("div"); rg.className = "fx-ring"; fx.appendChild(rg);
    if (rev.kind === "ring-glints") {
      [[18, 22, 0.05], [82, 28, 0.14], [76, 78, 0.22]].forEach(([gx, gy, gd]) => {
        const gl = document.createElement("div"); gl.className = "fx-glint";
        gl.style.setProperty("--gx", gx + "%"); gl.style.setProperty("--gy", gy + "%"); gl.style.setProperty("--gd", gd + "s");
        fx.appendChild(gl);
      });
    }
  } else if (rev.kind === "divine") {
    const fl = document.createElement("div"); fl.className = "fx-illume"; fx.appendChild(fl);
  } else if (rev.kind === "epic" || rev.kind === "legendary") {
    const fl = document.createElement("div"); fl.className = "fx-flash"; fx.appendChild(fl);
    const rg = document.createElement("div"); rg.className = "fx-ring"; fx.appendChild(rg);
    const count = rev.burst || 24;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement("span"); sp.className = "fx-spark";
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = (rev.kind === "legendary" ? 85 : 60) + Math.random() * (rev.kind === "legendary" ? 115 : 70);
      sp.style.setProperty("--tx", Math.cos(ang) * dist + "px");
      sp.style.setProperty("--ty", Math.sin(ang) * dist + "px");
      sp.style.setProperty("--s", (rev.kind === "legendary" ? 3 + Math.random() * 4.5 : 4 + Math.random() * 5) + "px");
      sp.style.setProperty("--t", (0.55 + Math.random() * 0.45) + "s");
      sp.style.setProperty("--d", (Math.random() * 0.14) + "s");
      sp.style.setProperty("--c", rev.kind === "legendary"
        ? (Math.random() > 0.35 ? "#f5c542" : "#fff7cc")
        : (Math.random() > 0.35 ? "#a855f7" : "#e9d5ff"));
      fx.appendChild(sp);
    }
  }

  btn.appendChild(fx);
  setTimeout(() => fx.remove(), 1200);
}

function mountRevealCard(stageEl, revealData) {
  const { res, built } = revealData;
  const rarKey = normalizeRarity(res.rarity);
  const rarity = RARITY[rarKey] || RARITY.common;
  const face = RARITY_FACE[rarKey] || RARITY_FACE.common;
  const asp = res.main && ASPECTS[res.main];
  const fam = asp && FAMILIES[asp.family];

  stageEl.innerHTML =
    '<div class="tm-rev-head">' +
      (res.insight ? '<span class="tm-insight-badge">' + IC.spark + "Озарение: +1 ярус</span>" : '<span class="eyebrow">Результат трансмутации</span>') +
    "</div>" +
    '<div class="tm-rev-card-slot"></div>' +
    '<div class="tm-rev-meta">' +
      '<h4>' + esc(res.card.title) + "</h4>" +
      '<p class="tm-rev-sub">' +
        esc(res.card.artistName || "") +
        ' · <span class="tm-rev-rar" style="--rc:' + face.css + '"><i aria-hidden="true"></i>' + face.rank + " · " + esc(face.label) + "</span>" +
        (asp ? ' · <span class="tm-rev-asp" style="--fc:' + fam.css + '"><i>' + asp.glyph + "</i>" + esc(asp.label) + "</span>" : "") +
      "</p>" +
      '<div class="tm-rev-acts">' +
        '<button class="btn sm" type="button" data-open="' + esc(res.card.id) + '">Открыть картину</button>' +
        '<button class="btn ghost sm" type="button" data-close-reveal="1">Новый круг</button>' +
      "</div>" +
    "</div>";

  const slot = stageEl.querySelector(".tm-rev-card-slot");
  const wrapEl = document.createElement("div");
  wrapEl.className = "pcard-wrap tm-pcard-wrap";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pcard tm-pcard";
  btn.dataset.rarity = rarKey;
  btn.setAttribute("aria-label", "Раскрыть результат трансмутации");
  if (rarity.color) btn.style.setProperty("--rarity", rarity.color);
  btn.style.setProperty("--hover-glow", rarity.hoverGlow);
  btn.style.setProperty("--flip-dur", rarity.flipDur + "s");
  if (rarity.sheenPeriod) {
    btn.dataset.sheen = "1";
    btn.style.setProperty("--sheen-dur", rarity.sheenPeriod + "s");
  }

  btn.innerHTML =
    '<div class="pcard-halo" aria-hidden="true"></div>' +
    '<div class="pcard-rays" aria-hidden="true"></div>' +
    '<div class="pcard-inner">' +
      '<div class="pcard-face pcard-back"><img src="' + getCardBackUrl() + '" alt="" draggable="false"></div>' +
      '<div class="pcard-face pcard-front">' +
        '<img src="' + built.still + '" alt="' + esc(res.card.title) + '" draggable="false">' +
        '<div class="pcard-foil" aria-hidden="true"></div>' +
        '<div class="pcard-sheen" aria-hidden="true"></div>' +
      "</div>" +
    "</div>";

  btn.addEventListener("pointermove", (e) => {
    if (reducedMotion() || e.pointerType === "touch") return;
    const r = btn.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    const maxTilt = btn.classList.contains("is-flipped") ? 6 : 8;
    btn.style.setProperty("--rx", ((0.5 - py) * 2 * maxTilt).toFixed(2) + "deg");
    btn.style.setProperty("--ry", ((px - 0.5) * 2 * maxTilt).toFixed(2) + "deg");
    btn.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
    btn.style.setProperty("--my", (py * 100).toFixed(1) + "%");
    btn.style.setProperty("--mx-n", (px - 0.5).toFixed(3));
  });
  btn.addEventListener("pointerleave", () => {
    btn.style.setProperty("--rx", "0deg");
    btn.style.setProperty("--ry", "0deg");
  });

  const doFlip = () => {
    if (btn.classList.contains("is-flipped")) {
      openPainting(res.card.id);
      return;
    }
    btn.classList.add("is-flipped");
    btn.setAttribute("aria-label", res.card.title + " — " + face.label + " (нажмите, чтобы открыть карточку)");
    wrapEl.classList.add("revealed");
    stageEl.classList.add("is-revealed");
    spawnRevealFx(btn, rarity, stageEl);
    addAmbientParticles(btn, rarity);
  };

  btn.addEventListener("click", doFlip);
  wrapEl.appendChild(btn);

  const chip = document.createElement("div");
  chip.className = "pres " + (res.dup ? "is-dup" : "is-new");
  chip.innerHTML = res.dup
    ? "<b>Повтор</b><span>+" + fmt(res.dupShards || 0) + " осколков</span>"
    : "<b>Новая в коллекции</b><span>" + face.rank + " · " + esc(face.label) + "</span>";
  wrapEl.appendChild(chip);
  slot.appendChild(wrapEl);

  if (reducedMotion()) {
    doFlip();
  } else {
    requestAnimationFrame(() => {
      wrapEl.classList.add("floating");
      setTimeout(() => {
        if (btn.isConnected && !btn.classList.contains("is-flipped")) doFlip();
      }, 280);
    });
  }
}

async function executeTransmute() {
  if (state.busy) return;
  const meta = stepMeta();
  const cards = selectedCards();
  if (cards.length !== meta.need) return;
  if (meta.magnumLocked || meta.magnumCd) return;
  if ((meta.s.shards || 0) < meta.shardsCost) return;
  if (state.catalyst && meta.catHave < meta.catCost) return;

  state.busy = true;
  if (rootEl) {
    const circle = rootEl.querySelector(".tm-circle");
    if (circle) circle.classList.add("is-firing");
    const goBtn = rootEl.querySelector("#tm-go");
    if (goBtn) { goBtn.disabled = true; goBtn.textContent = "Синтез…"; }
  }

  const wait = reducedMotion() ? 0 : 380;
  const res = performTransmute(cards, {
    pool: MUSEUM_PAINTINGS,
    catalyst: state.catalyst,
    save: false,
  });

  if (!res.ok) {
    state.busy = false;
    helpers.toast("Не удалось выполнить трансмутацию: " + esc(res.error || "ошибка"));
    updateDynamic();
    return;
  }

  const cardPromise = buildCard(toCardInput(res.card)).catch(() => ({
    still: imageUrl(res.card.id, IMG_W.card) || "",
  }));
  const [built] = await Promise.all([
    cardPromise,
    new Promise((r) => setTimeout(r, wait)),
  ]);

  state.slots = [];
  state.busy = false;
  state.reveal = { res, built };
  commit();

  const face = RARITY_FACE[normalizeRarity(res.rarity)] || RARITY_FACE.common;
  helpers.toast(
    (res.insight ? "<b>Озарение: +1 ярус</b> · " : "Трансмутация · ") +
    esc(res.card.title) + " (" + face.rank + " · " + esc(face.label) + ")" +
    (res.dup ? " · повтор +" + fmt(res.dupShards) + " оск." : ""),
    3600
  );
}

/* ---------- HTML-рендер ---------- */
function renderSteps(meta) {
  const btns = STEPS.map((r) => {
    const on = r === state.step;
    const f1 = RARITY_FACE[r];
    const f2 = RARITY_FACE[nextRarityOf(r)];
    const locked = r === "sublime" && !meta.mods.magnum;
    const onCd = r === "sublime" && meta.mods.magnum && !magnumReady(meta.w.lastMagnum, Date.now());
    const tip = locked
      ? "Заблокировано до узла «Magnum opus» (ветвь Духа, узел 7)"
      : onCd
        ? "Magnum opus на перезарядке: " + fmtCountdown(magnumRemainingMs(meta.w.lastMagnum))
        : f1.label + " → " + f2.label + " (" + TRANSMUTE_COUNT[r] + " карт)";
    return '<button class="tm-step' + (locked ? " is-locked" : "") + (onCd ? " is-cd" : "") + '" type="button" role="tab" aria-selected="' + on + '" data-step="' + r + '" title="' + esc(tip) + '">' +
      (locked ? '<span class="tm-step-ic">' + IC.lock + "</span>" : onCd ? '<span class="tm-step-ic">' + IC.clock + "</span>" : '<i class="tm-rdot" style="--rc:' + f2.css + '" aria-hidden="true"></i>') +
      "<span>" + f1.rank + "→" + f2.rank + "</span>" +
    "</button>";
  }).join("");
  return '<div class="tm-steps" role="tablist" aria-label="Ступень трансмутации">' + btns + '<span class="tm-step-ind" aria-hidden="true"></span></div>';
}

function moveStepInd() {
  if (!rootEl) return;
  const on = rootEl.querySelector('.tm-step[aria-selected="true"]');
  const ind = rootEl.querySelector(".tm-step-ind");
  if (!on || !ind) return;
  ind.style.width = on.offsetWidth + "px";
  ind.style.transform = "translateX(" + on.offsetLeft + "px)";
}

function renderCircleSvg(need, cards, meta) {
  const cx = 180, cy = 180, rOuter = 148, rRing = 122, rInner = 48;
  let ticks = "";
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 - 90) * Math.PI / 180;
    const major = i % 5 === 0;
    const r1 = major ? rOuter - 8 : rOuter - 4;
    const x1 = (cx + Math.cos(a) * r1).toFixed(1), y1 = (cy + Math.sin(a) * r1).toFixed(1);
    const x2 = (cx + Math.cos(a) * rOuter).toFixed(1), y2 = (cy + Math.sin(a) * rOuter).toFixed(1);
    ticks += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (major ? "var(--text-dim)" : "var(--border-strong)") + '" stroke-width="' + (major ? "1.1" : "0.85") + '"/>';
  }

  let spokes = "";
  for (let i = 0; i < need; i++) {
    const a = (-Math.PI / 2) + (Math.PI * 2 * i) / need;
    const x1 = (cx + Math.cos(a) * (rInner + 6)).toFixed(1);
    const y1 = (cy + Math.sin(a) * (rInner + 6)).toFixed(1);
    const x2 = (cx + Math.cos(a) * (rRing - 26)).toFixed(1);
    const y2 = (cy + Math.sin(a) * (rRing - 26)).toFixed(1);
    const filled = !!cards[i];
    const ma = filled ? mainAspect(cards[i]) : null;
    const fam = ma && ASPECTS[ma] ? FAMILIES[ASPECTS[ma].family] : null;
    const stroke = filled ? (fam ? fam.css : "var(--text)") : "var(--border)";
    spokes += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + (filled ? "1.35" : "1") + '"' + (filled ? "" : ' stroke-dasharray="3 3"') + "/>";
  }

  const catFam = state.catalyst && ASPECTS[state.catalyst] ? FAMILIES[ASPECTS[state.catalyst].family] : null;
  const targetFace = RARITY_FACE[nextRarityOf(state.step)];
  const ready = cards.length === need && !meta.magnumLocked && !meta.magnumCd;

  return '<svg class="tm-svg" viewBox="0 0 360 360" fill="none" aria-hidden="true">' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + rOuter + '" stroke="var(--border-strong)" stroke-width="1"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + rRing + '" stroke="' + (ready ? targetFace.css : "var(--border)") + '" stroke-width="1" stroke-dasharray="2 4"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + rInner + '" stroke="' + (catFam ? catFam.css : "var(--text-dim)") + '" stroke-width="1.15"/>' +
    ticks +
    spokes +
  "</svg>";
}

function renderCircleStage(cards, meta) {
  const need = meta.need;
  const targetR = nextRarityOf(state.step);
  const targetFace = RARITY_FACE[targetR];
  const owned = get().owned || {};
  const counts = slotCounts();
  const catAsp = state.catalyst ? ASPECTS[state.catalyst] : null;
  const catFam = catAsp ? FAMILIES[catAsp.family] : null;

  let slotHtml = "";
  const seen = new Map();
  for (let i = 0; i < need; i++) {
    const a = (-Math.PI / 2) + (Math.PI * 2 * i) / need;
    const leftPct = (50 + Math.cos(a) * 33.9).toFixed(2);
    const topPct = (50 + Math.sin(a) * 33.9).toFixed(2);
    const p = cards[i];
    if (p) {
      const src = imageUrl(p.id, IMG_W.tile);
      const have = (owned[p.id] && owned[p.id].n) || 0;
      const ord = (seen.get(p.id) || 0) + 1;
      seen.set(p.id, ord);
      const isLast = (counts.get(p.id) || 0) >= have && ord === counts.get(p.id);
      const shine = isShining(p);
      slotHtml += '<button class="tm-slot is-filled' + (shine ? " is-shine" : "") + (isLast ? " is-last" : "") + '" type="button" data-rm-slot="' + i + '" style="left:' + leftPct + "%;top:" + topPct + '%" title="' + esc(p.title) + ' — клик, чтобы убрать">' +
        (src ? '<img src="' + esc(src) + '" alt="' + esc(p.title) + '">' : '<span>' + RARITY_FACE[state.step].rank + "</span>") +
        '<span class="tm-slot-x" aria-hidden="true">×</span>' +
        (shine ? '<span class="tm-slot-sp" title="Сияющая карта (+2% к Озарению)">' + IC.spark + "</span>" : "") +
      "</button>";
    } else {
      slotHtml += '<div class="tm-slot is-empty" style="left:' + leftPct + "%;top:" + topPct + '%" aria-label="Пустой слот ' + (i + 1) + '">' +
        "<span>0" + (i + 1) + "</span>" +
      "</div>";
    }
  }

  const center = '<div class="tm-center" style="--rc:' + targetFace.css + (catFam ? ";--fc:" + catFam.css : "") + '">' +
    '<span class="tm-q" aria-hidden="true">?</span>' +
    '<span class="tm-c-rar">' + targetFace.rank + " · " + esc(targetFace.label) + "</span>" +
    (catAsp ? '<span class="tm-c-cat" title="Катализатор: ' + esc(catAsp.label) + '"><i>' + catAsp.glyph + "</i>" + esc(catAsp.label) + "</span>" : "") +
  "</div>";

  const full = cards.length === need;
  return '<div class="tm-circle' + (full ? " is-full" : "") + (meta.magnumLocked || meta.magnumCd ? " is-dim" : "") + '">' +
    renderCircleSvg(need, cards, meta) +
    slotHtml +
    center +
  "</div>" +
  '<div class="tm-circle-foot">' +
    '<span class="tm-slot-stat">Слоты: <b>' + cards.length + "</b> / " + need + "</span>" +
    '<div class="al-quick">' +
      '<button class="al-qbtn" type="button" data-tm-fill="1"' + (full ? " disabled" : "") + ">Заполнить повторами</button>" +
      '<button class="al-qbtn" type="button" data-tm-clear="1"' + (!cards.length ? " disabled" : "") + ">Очистить</button>" +
    "</div>" +
  "</div>";
}

function renderCatalystBlock(cards, meta) {
  const cat = state.catalyst;
  const asp = cat ? ASPECTS[cat] : null;
  const fam = asp ? FAMILIES[asp.family] : null;
  const short = !!(cat && meta.catHave < meta.catCost);

  const selectOpts = '<option value="">Без катализатора (по картам)</option>' + FAMILY_ORDER.map((fk) => {
    const f = FAMILIES[fk];
    const ess = meta.w.ess || {};
    const opts = ASPECT_KEYS.filter((k) => ASPECTS[k].family === fk).map((k) => {
      const have = ess[k] || 0;
      return '<option value="' + k + '"' + (k === cat ? " selected" : "") + ">" + esc(ASPECTS[k].label) + " (" + fmt(have) + ")</option>";
    }).join("");
    return '<optgroup label="' + esc(f.label) + '">' + opts + "</optgroup>";
  }).join("");

  let body = "";
  if (asp) {
    body = '<div class="tm-cat-picked' + (short ? " is-short" : "") + '" style="--fc:' + fam.css + '">' +
      '<span class="tm-cat-g">' + asp.glyph + "</span>" +
      '<div class="tm-cat-info">' +
        "<b>" + esc(asp.label) + "</b>" +
        "<small>Цена: " + fmt(meta.catCost) + " · в наличии: " + fmt(meta.catHave) + (short ? " (не хватает)" : "") + "</small>" +
      "</div>" +
      '<button class="al-rm" type="button" data-cat-clear="1" aria-label="Убрать катализатор">×</button>' +
    "</div>";
  } else {
    const weights = aspectWeights(cards);
    const entries = Object.entries(weights).sort((a, b) => b[1] - a[1]);
    const totalW = entries.reduce((acc, [, v]) => acc + v, 0);
    let chart = "";
    if (totalW > 0) {
      const bar = entries.map(([ak, v]) => {
        const a = ASPECTS[ak];
        const f = FAMILIES[a.family];
        const pct = (v / totalW) * 100;
        return '<span class="tm-wseg" style="width:' + pct.toFixed(2) + "%;--fc:" + f.css + '" title="' + esc(a.label + " — " + Math.round(pct) + "%") + '"></span>';
      }).join("");
      const pills = entries.map(([ak, v]) => {
        const a = ASPECTS[ak];
        const f = FAMILIES[a.family];
        const pct = Math.round((v / totalW) * 100);
        return '<span class="tm-wpill" style="--fc:' + f.css + '"><i>' + a.glyph + "</i>" + esc(a.label) + " <b>" + pct + "%</b></span>";
      }).join("");
      chart = '<div class="tm-wbar" aria-label="Веса аспектов входных карт">' + bar + "</div>" +
        '<div class="tm-wlist">' + pills + "</div>";
    } else {
      chart = '<div class="tm-wempty">Поместите карты в круг — здесь появятся доли их аспектов.</div>';
    }
    body = '<p class="tm-cat-note">Главный аспект — по входным картам</p>' + chart;
  }

  return '<div class="tm-box">' +
    '<div class="tm-box-h">' +
      '<span class="eyebrow">Катализатор</span>' +
      '<span class="tm-price-tag">' + fmt(meta.catCost) + " " + essWord(meta.catCost) + "</span>" +
    "</div>" +
    body +
    '<div class="tm-cat-pick">' +
      '<select class="dt-sel tm-cat-sel" id="tm-cat-sel" aria-label="Выбор аспекта-катализатора">' + selectOpts + "</select>" +
      '<span class="tm-cat-hint">или клик по колбе на «Полке эссенций» выше</span>' +
    "</div>" +
  "</div>";
}

function renderSidebar(cards, meta) {
  const targetR = nextRarityOf(state.step);
  const targetFace = RARITY_FACE[targetR];
  const shardsHave = meta.s.shards || 0;
  const shardsShort = shardsHave < meta.shardsCost;
  const up = insightRarity(state.step);
  const upFace = up ? RARITY_FACE[up] : null;
  const chancePct = Math.round(insightChance(cards) * 100);
  const shineN = cards.filter(isShining).length;
  const stats = unownedStats(state.step, cards, state.catalyst);
  const catShort = !!(state.catalyst && meta.catHave < meta.catCost);

  let disableReason = "";
  if (meta.magnumLocked) disableReason = "Нужен узел «Magnum opus»";
  else if (meta.magnumCd) disableReason = "Откат " + fmtCountdown(meta.magnumMs);
  else if (cards.length < meta.need) disableReason = "Выберите ещё " + (meta.need - cards.length) + " " + cardWord(meta.need - cards.length);
  else if (shardsShort) disableReason = "Не хватает " + fmt(meta.shardsCost - shardsHave) + " осколков";
  else if (catShort) disableReason = "Не хватает эссенции «" + ASPECTS[state.catalyst].label + "»";

  const canGo = !disableReason && !state.busy && !state.reveal;

  return '<div class="al-head">' +
      '<div><p class="eyebrow">Предпросмотр</p><h3>Синтез <em>' + stepLabel(state.step) + "</em></h3></div>" +
      '<span class="al-cap" style="border-color:color-mix(in oklab,' + targetFace.css + ' 40%,var(--border))"><b>' + targetFace.rank + "</b> · " + esc(targetFace.label) + "</span>" +
    "</div>" +
    renderCatalystBlock(cards, meta) +
    '<div class="al-yield tm-prev">' +
      '<div class="tm-row' + (shardsShort ? " is-short" : "") + '">' +
        '<span class="tm-row-l"><i class="ic-shard" aria-hidden="true"></i>Плата осколками</span>' +
        '<span class="tm-row-v">' +
          (meta.mods.discount > 0 ? '<s class="tm-old">' + fmt(meta.baseShards) + "</s> " : "") +
          "<b>" + fmt(meta.shardsCost) + "</b>" +
        "</span>" +
      "</div>" +
      '<div class="tm-row">' +
        '<span class="tm-row-l">Шанс Озарения</span>' +
        '<span class="tm-row-v">' +
          (upFace
            ? '<b>' + chancePct + "%</b> <small>→ " + upFace.rank + (shineN ? " · " + shineN + " сияющ." : "") + "</small>"
            : "<small>недоступно</small>") +
        "</span>" +
      "</div>" +
      '<div class="tm-row">' +
        '<span class="tm-row-l">Нет в коллекции</span>' +
        '<span class="tm-row-v">' +
          (stats.unowned > 0
            ? "<b>" + stats.unowned + "</b> <small>из " + stats.total + " · " + esc(stats.scope) + "</small>"
            : "<small>все " + stats.total + " есть · повтор +" + fmt(dupShards(targetR) || 0) + " оск.</small>") +
        "</span>" +
      "</div>" +
      (meta.mods.discount > 0
        ? '<div class="al-bonus">Древо Эха: скидка −' + Math.round((1 - discountMult(meta.mods.discount)) * 100) + "% на осколки</div>"
        : "") +
    "</div>" +
    '<button class="btn al-go" id="tm-go" type="button"' + (canGo ? "" : " disabled") + ">" +
      (canGo ? "Трансмутировать · " + stepLabel(state.step) : esc(disableReason || "Готово")) +
    "</button>";
}

function renderCardTile(e, counts, need) {
  const { id, n, p, shining } = e;
  const face = RARITY_FACE[state.step];
  const used = counts.get(id) || 0;
  const cap = maxUsableCopies(n);
  const full = state.slots.length >= need;
  const isLast = used > 0 && used >= n;
  const src = imageUrl(id, IMG_W.tile);
  const pRank = rankIndex(state.step);

  const asps = (p.aspects || []).map((row) => {
    if (!Array.isArray(row) || !ASPECTS[row[0]]) return "";
    const a = ASPECTS[row[0]];
    const fam = FAMILIES[a.family];
    const aFace = RARITY_FACE[normalizeRarity(row[1])] || RARITY_FACE.common;
    const isMain = row[2] === 1 || row[2] === true;
    const shine = rankIndex(row[1]) > pRank;
    const tip = a.label + " (" + aFace.rank + " · " + aFace.label + ")" + (isMain ? " — главный" : "") + (shine ? " · сияющий (+2% Озарения)" : "");
    return '<span class="dt-asp' + (isMain ? " is-main" : "") + (shine ? " is-shine" : "") + '" style="--fc:' + fam.css + '" title="' + esc(tip) + '">' + a.glyph + "</span>";
  }).join("");

  const foot = used > 0
    ? '<div class="dt-step" data-stop="1">' +
        '<button type="button" data-tm-rm="' + esc(id) + '" aria-label="Убрать из круга">−</button>' +
        "<span>" + used + " в круге</span>" +
        '<button type="button" data-tm-add="' + esc(id) + '" aria-label="Добавить в круг"' + (used >= cap || full ? " disabled" : "") + ">+</button>" +
      "</div>"
    : '<button class="dt-add" type="button" data-tm-add="' + esc(id) + '"' + (full || cap <= 0 ? " disabled" : "") + ">В круг</button>";

  return '<article class="dt-tile' + (used > 0 ? " is-sel" : "") + '" data-tm-tile="' + esc(id) + '">' +
    '<button class="dt-pic" type="button" data-open="' + esc(id) + '" aria-label="Подробнее: ' + esc(p.title) + '">' +
      (src ? '<img src="' + esc(src) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async">' : '<span class="dt-pic-ph">' + esc(face.rank) + "</span>") +
      '<span class="dt-rar" data-r="' + state.step + '" style="--rc:' + face.css + '"><i aria-hidden="true"></i>' + face.rank + "</span>" +
      '<span class="dt-qty">×' + n + "</span>" +
      (shining ? '<span class="tm-shine-tag" title="Сияющая карта: +2% к шансу Озарения">' + IC.spark + "</span>" : "") +
      (isLast ? '<span class="dt-last-tag">последняя</span>' : "") +
      '<span class="dt-pic-open" aria-hidden="true">' + IC.expand + "</span>" +
    "</button>" +
    '<div class="dt-body" data-tm-pick="' + esc(id) + '">' +
      '<div class="dt-title" title="' + esc(p.title) + '">' + esc(p.title) + "</div>" +
      '<div class="dt-artist">' + esc(p.artistName || "") + "</div>" +
      '<div class="dt-asps">' + asps + "</div>" +
      '<div class="dt-foot">' + foot + "</div>" +
    "</div>" +
  "</article>";
}

function fmtTime(t) {
  if (!t) return "—";
  const d = new Date(t);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function renderLog() {
  const ws = get().workshop || {};
  const rows = (ws.log || []).filter((r) => r && r.kind === "transmute").slice(-8).reverse();
  if (!rows.length) return "";
  const items = rows.map((r) => {
    const p = museumPainting(r.id);
    const title = p ? p.title : r.id;
    const f1 = RARITY_FACE[normalizeRarity(r.from)] || RARITY_FACE.common;
    const f2 = RARITY_FACE[normalizeRarity(r.to)] || RARITY_FACE.common;
    return '<li class="dt-log-row">' +
      '<span class="dt-log-t">' + fmtTime(r.t) + "</span>" +
      '<button class="dt-log-name" type="button" data-open="' + esc(r.id) + '">' + esc(title) + "</button>" +
      '<span class="dt-log-res">' +
        '<span class="tm-log-step">' + f1.rank + "→" + f2.rank + "</span>" +
        (r.insight ? '<span class="tm-log-ins">Озарение</span>' : "") +
        (r.dup ? '<span class="tm-log-dup">повтор</span>' : "") +
      "</span>" +
    "</li>";
  }).join("");
  return '<div class="dt-log">' +
    '<div class="dt-log-h"><span class="eyebrow">Журнал трансмутаций</span><span class="dt-count">последние ' + rows.length + "</span></div>" +
    '<ul class="dt-log-list">' + items + "</ul>" +
  "</div>";
}

function syncCountdownTimer(meta) {
  if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
  if (!meta.magnumCd || !rootEl) return;
  cdTimer = setInterval(() => {
    if (!rootEl || rootEl.hidden) { clearInterval(cdTimer); cdTimer = null; return; }
    const ms = magnumRemainingMs(meta.w.lastMagnum, Date.now());
    if (ms <= 0) {
      clearInterval(cdTimer); cdTimer = null;
      updateDynamic();
      return;
    }
    const cdEl = rootEl.querySelector("#tm-cd");
    if (cdEl) cdEl.textContent = fmtCountdown(ms);
    const goEl = rootEl.querySelector("#tm-go");
    if (goEl && goEl.disabled && state.step === "sublime") goEl.textContent = "Откат " + fmtCountdown(ms);
  }, 1000);
}

function updateDynamic() {
  if (!rootEl) return;
  pruneSlots();
  const meta = stepMeta();
  const cards = selectedCards();
  const entries = ownedOfStep(state.step);
  const dupEntries = entries.filter((e) => e.n > 1);
  const counts = slotCounts();

  const sideNum = rootEl.querySelector("#tm-side-num");
  if (sideNum) sideNum.textContent = stepLabel(state.step);

  const stepsWrap = rootEl.querySelector("#tm-steps-wrap");
  if (stepsWrap) {
    stepsWrap.innerHTML = renderSteps(meta);
    requestAnimationFrame(moveStepInd);
  }

  const magnumEl = rootEl.querySelector("#tm-magnum-wrap");
  if (magnumEl) {
    if (meta.magnumLocked) {
      magnumEl.innerHTML = '<div class="tm-magnum-bar">' +
        '<span class="tm-magnum-ic">' + IC.lock + "</span>" +
        '<div class="tm-magnum-copy"><b>Ступень VI → VII закрыта</b><span>Откройте узел «Magnum opus» (ветвь Духа, узел 7) в Древе Эха, чтобы синтезировать Легендарные работы раз в 7 дней.</span></div>' +
        '<button class="btn ghost sm" type="button" data-go-tab="tree">К Древу Эха</button>' +
      "</div>";
    } else if (meta.magnumCd) {
      magnumEl.innerHTML = '<div class="tm-magnum-bar is-cd">' +
        '<span class="tm-magnum-ic">' + IC.clock + "</span>" +
        '<div class="tm-magnum-copy"><b>Magnum opus на перезарядке</b><span>Следующая трансмутация VI → VII доступна через <b id="tm-cd">' + fmtCountdown(meta.magnumMs) + "</b>.</span></div>" +
      "</div>";
    } else {
      magnumEl.innerHTML = "";
    }
  }
  syncCountdownTimer(meta);

  const stageEl = rootEl.querySelector("#tm-stage");
  if (stageEl) {
    stageEl.classList.remove("is-revealed", "shaking", "shaking-hard");
    if (state.reveal) {
      stageEl.classList.add("is-reveal-mode");
      mountRevealCard(stageEl, state.reveal);
    } else {
      stageEl.classList.remove("is-reveal-mode");
      stageEl.innerHTML = renderCircleStage(cards, meta);
    }
  }

  const sideEl = rootEl.querySelector("#tm-sidebar");
  if (sideEl) sideEl.innerHTML = renderSidebar(cards, meta);

  const singleBtn = rootEl.querySelector("#tm-singles");
  if (singleBtn) singleBtn.setAttribute("aria-pressed", String(state.includeSingles));
  const warnEl = rootEl.querySelector("#tm-single-warn");
  if (warnEl) warnEl.hidden = !state.includeSingles;

  const qInp = rootEl.querySelector("#tm-q");
  if (qInp && document.activeElement !== qInp && qInp.value !== state.query) qInp.value = state.query;

  const q = norm(state.query);
  const base = state.includeSingles ? entries : dupEntries;
  const filtered = base.filter((e) => !q || norm(e.p.title).includes(q) || norm(e.p.artistName).includes(q));
  const face = RARITY_FACE[state.step];

  const countEl = rootEl.querySelector("#tm-count");
  if (countEl) {
    countEl.textContent = face.rank + " · " + face.label + " — " + filtered.length + " " + plural(filtered.length, "картина", "картины", "картин") +
      (state.includeSingles ? " (включая единственные)" : " с повторами");
  }

  const gridWrap = rootEl.querySelector("#tm-grid-wrap");
  if (gridWrap) {
    if (!entries.length) {
      gridWrap.innerHTML = '<div class="dt-none">' +
        "<span>В коллекции пока нет карт ступени " + face.rank + " (" + esc(face.label) + ").</span>" +
        '<a class="btn ghost sm" href="' + pageHref("store", "tab=packs") + '">Открыть паки в Магазине</a>' +
      "</div>";
    } else if (!state.includeSingles && !dupEntries.length) {
      gridWrap.innerHTML = '<div class="dt-none">' +
        "<span>Повторов ступени " + face.rank + " пока нет — есть " + entries.length + " " + plural(entries.length, "единственная копия", "единственные копии", "единственных копий") + ".</span>" +
        '<button class="btn ghost sm" type="button" data-enable-singles="1">Включать единственные копии</button>' +
      "</div>";
    } else if (!filtered.length) {
      gridWrap.innerHTML = '<div class="dt-none">' +
        "<span>По запросу ничего не нашлось.</span>" +
        '<button class="btn ghost sm" type="button" data-tm-clear-q="1">Сбросить поиск</button>' +
      "</div>";
    } else {
      gridWrap.innerHTML = '<div class="dt-grid">' + filtered.map((e) => renderCardTile(e, counts, meta.need)).join("") + "</div>";
    }
  }

  const logEl = rootEl.querySelector("#tm-log-wrap");
  if (logEl) logEl.innerHTML = renderLog();

  helpers.syncShelf();
}

function bindEvents(container) {
  container.addEventListener("input", (e) => {
    if (e.target.id === "tm-q") {
      state.query = e.target.value;
      updateDynamic();
    }
  });

  container.addEventListener("change", (e) => {
    if (e.target.id === "tm-cat-sel") {
      state.catalyst = e.target.value || null;
      updateDynamic();
    }
  });

  container.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-open]");
    if (openBtn) { openPainting(openBtn.dataset.open); return; }

    const stepBtn = e.target.closest("[data-step]");
    if (stepBtn) { setStep(stepBtn.dataset.step); return; }

    const rmSlot = e.target.closest("[data-rm-slot]");
    if (rmSlot) { removeSlotAt(Number(rmSlot.dataset.rmSlot)); return; }

    const addBtn = e.target.closest("[data-tm-add]");
    if (addBtn) { addCardToCircle(addBtn.dataset.tmAdd); return; }

    const rmBtn = e.target.closest("[data-tm-rm]");
    if (rmBtn) { removeOneFromCircle(rmBtn.dataset.tmRm); return; }

    if (e.target.closest("[data-cat-clear]")) { state.catalyst = null; updateDynamic(); return; }
    if (e.target.closest("[data-tm-fill]")) { fillSafeDuplicates(); return; }
    if (e.target.closest("[data-tm-clear]")) { clearCircle(); return; }
    if (e.target.closest("[data-close-reveal]")) { state.reveal = null; updateDynamic(); return; }
    if (e.target.closest("#tm-go")) { executeTransmute(); return; }

    if (e.target.closest("#tm-singles")) {
      state.includeSingles = !state.includeSingles;
      updateDynamic();
      return;
    }
    if (e.target.closest("[data-enable-singles]")) {
      state.includeSingles = true;
      updateDynamic();
      return;
    }
    if (e.target.closest("[data-tm-clear-q]")) {
      state.query = "";
      updateDynamic();
      return;
    }

    if (e.target.closest("[data-stop]")) return;
    const pick = e.target.closest("[data-tm-pick]");
    if (pick) addCardToCircle(pick.dataset.tmPick);
  });

  addEventListener("resize", moveStepInd);
}

export function renderTransmuteTab(container, opts = {}) {
  helpers = { ...helpers, ...opts };
  if (rootEl !== container || !container.querySelector(".tm-layout")) {
    rootEl = container;
    container.innerHTML =
      '<div class="sec">' +
        '<div class="sec-h">' +
          '<p class="eyebrow">Синтез редкости</p>' +
          "<h2>Круг <em>трансмутации</em></h2>" +
          '<p class="sec-d">Соединяйте несколько карт одной ступени, чтобы вывести работу следующей редкости. Катализатор с полки эссенций задаст её главный аспект.</p>' +
          '<div class="sec-side">Ступень<b id="tm-side-num">I→II</b></div>' +
        "</div>" +
        '<div class="tm-top">' +
          '<div id="tm-steps-wrap"></div>' +
          '<div id="tm-magnum-wrap"></div>' +
        "</div>" +
        '<div class="tm-layout">' +
          '<div class="tm-main">' +
            '<div class="tm-stage" id="tm-stage" aria-label="Круг трансмутации"></div>' +
            '<div class="tm-picker">' +
              '<div class="dt-bar" role="region" aria-label="Подходящие карты">' +
                '<label class="dt-search">' + IC.search + '<input id="tm-q" type="search" placeholder="Картина или художник…" autocomplete="off"></label>' +
                '<button class="dt-toggle" id="tm-singles" type="button" aria-pressed="false"><span class="dt-sw" aria-hidden="true"></span><span>Включать единственные копии</span></button>' +
              "</div>" +
              '<div class="al-warn tm-single-warn" id="tm-single-warn" hidden>' +
                "<span><b>Внимание:</b> включены единственные копии. Если поместить последнюю копию в круг, картина исчезнет из коллекции после трансмутации.</span>" +
              "</div>" +
              '<div class="dt-meta"><span class="dt-count" id="tm-count"></span></div>' +
              '<div id="tm-grid-wrap"></div>' +
            "</div>" +
            '<div id="tm-log-wrap"></div>' +
          "</div>" +
          '<aside class="alembic tm-sidebar" id="tm-sidebar" aria-label="Катализатор и предпросмотр"></aside>' +
        "</div>" +
      "</div>";
    if (!container.dataset.tmBound) {
      container.dataset.tmBound = "1";
      bindEvents(container);
    }
  }
  updateDynamic();
}
