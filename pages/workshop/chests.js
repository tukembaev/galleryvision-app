import { get, commit } from "../../assets/js/core/state.js";
import { RARITY_FACE, normalizeRarity, dupShards } from "../../assets/js/core/economy.js";
import { FAMILIES, ASPECTS } from "../../assets/js/core/aspects.js";
import {
  ECHO_CHEST_ESSENCE,
  REVELATION_PITY,
  sealMult,
  openNextChest,
} from "../../assets/js/core/workshop.js";
import { MUSEUM_PAINTINGS, imageUrl, metImg, IMG_W } from "../../assets/js/catalog/index.js";
import { MUSEUM_STORE_CARDS } from "../../assets/js/catalog/museum-cards.js";
import { buildCard, RARITY, makeCardBackCanvas } from "../../assets/js/cards.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { plural } from "../../assets/js/core/format.js";
import { openPainting } from "../../assets/js/painting-modal.js";

const STORE_BY_ID = new Map(MUSEUM_STORE_CARDS.map((c) => [c.id, c]));
const DIVINE_POOL = MUSEUM_PAINTINGS.filter((p) => normalizeRarity(p.rarity) === "divine");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const state = {
  opening: false,
  stage: null, // { res, items: [{ card, dup, shards, featured, divine, built }], meta }
};

let rootEl = null;
let helpers = { toast: () => {}, svgChest: () => "" };
let cardBackUrl = null;

function getCardBackUrl() {
  if (!cardBackUrl) cardBackUrl = makeCardBackCanvas().toDataURL("image/webp", 0.85);
  return cardBackUrl;
}

function toCardInput(p) {
  const base = STORE_BY_ID.get(p.id);
  const rar = normalizeRarity(p.rarity);
  if (base) {
    return { ...base, rarity: rar, img: p.img ? metImg(p.img, IMG_W.card) : base.img };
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

function chestTitle(c) {
  if (c.kind === "echo") {
    const f = c.family && FAMILIES[c.family];
    return "Сундук Эха" + (f ? " · " + f.label : "");
  }
  if (c.node === "heart") return "Сундук Откровения · Сердце";
  const f = c.family && FAMILIES[c.family];
  return "Сундук Откровения" + (f ? " · " + f.label : "");
}

function chestDesc(c, seals) {
  if (c.kind === "echo") {
    const ess = Math.round(ECHO_CHEST_ESSENCE * sealMult(seals));
    const f = c.family && FAMILIES[c.family];
    return "3 картины (1 особая ≥ V) и ~" + fmt(ess) + " эссенций" + (f ? " семейства «" + f.label + "»" : "") + ".";
  }
  if (c.node === "heart") {
    return "Награда Сердца Древа: гарантированная новая Божественная картина (VIII).";
  }
  return "1 картина ≥ VI: 20% шанс Божественной, гарант на 3-м Сундуке Откровения.";
}

/* ---------- Эффекты раскрытия (язык cards.js + особое белое озарение Божественной) ---------- */
function triggerStageShake(stageEl, cls) {
  if (reducedMotion() || !cls || !stageEl) return;
  stageEl.classList.remove("shaking", "shaking-hard");
  void stageEl.offsetWidth;
  stageEl.classList.add(cls);
  setTimeout(() => stageEl.classList.remove(cls), 560);
}

function spawnRevealFx(btn, rarity, stageEl, isDivine) {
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

  if (isDivine && stageEl) {
    const veil = document.createElement("div");
    veil.className = "ch-divine-illume";
    veil.setAttribute("aria-hidden", "true");
    stageEl.appendChild(veil);
    setTimeout(() => veil.remove(), 1100);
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
  } else if (rev.kind === "divine" || isDivine) {
    const fl = document.createElement("div"); fl.className = "fx-illume"; fx.appendChild(fl);
    const rg = document.createElement("div"); rg.className = "fx-ring ch-prism-ring"; fx.appendChild(rg);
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
  setTimeout(() => fx.remove(), 1250);
}

function buildChestCardEl(item, idx, stageEl, onFlipChange) {
  const { card, dup, shards, featured, divine, built } = item;
  const rarKey = normalizeRarity(card.rarity);
  const rarity = RARITY[rarKey] || RARITY.common;
  const face = RARITY_FACE[rarKey] || RARITY_FACE.common;

  const wrapEl = document.createElement("div");
  wrapEl.className = "pcard-wrap ch-pcard-wrap" + (divine ? " is-divine" : "");
  wrapEl.style.setProperty("--float-delay", (-idx * 0.65) + "s");

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pcard ch-pcard";
  btn.dataset.rarity = rarKey;
  btn.setAttribute("aria-label", "Карта сундука — нажмите, чтобы перевернуть");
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
        '<img src="' + built.still + '" alt="' + esc(card.title) + '" draggable="false">' +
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
      openPainting(card.id);
      return;
    }
    btn.classList.add("is-flipped");
    btn.setAttribute("aria-label", card.title + " — " + face.label + " (клик — подробнее)");
    wrapEl.classList.add("revealed");
    spawnRevealFx(btn, rarity, stageEl, divine || rarKey === "divine");
    onFlipChange();
  };

  btn.addEventListener("click", doFlip);
  wrapEl.appendChild(btn);

  const chip = document.createElement("div");
  chip.className = "pres " + (divine ? "is-divine" : dup ? "is-dup" : "is-new");
  chip.innerHTML = divine
    ? "<b>Божественная · VIII</b><span>в коллекции</span>"
    : dup
      ? "<b>Повтор</b><span>+" + fmt(shards || 0) + " оск.</span>"
      : "<b>" + (featured ? "Особая · " : "Новая · ") + face.rank + "</b><span>" + esc(face.label) + "</span>";
  wrapEl.appendChild(chip);

  const cap = document.createElement("button");
  cap.type = "button";
  cap.className = "ch-card-cap";
  cap.dataset.open = card.id;
  cap.innerHTML = "<b>" + esc(card.title) + "</b><small>" + esc(card.artistName || "") + "</small>";
  wrapEl.appendChild(cap);

  return { wrapEl, btn, doFlip };
}

function mountChestStage(stageEl, stageData) {
  const { res, items, meta } = stageData;
  const remaining = ((get().workshop && get().workshop.chests) || []).length;
  const isDivine = !!res.divine;
  const isAllDivinesDone = res.chest === "revelation" && !res.card && res.echo > 0;

  stageEl.classList.toggle("is-divine-stage", isDivine);

  const essHtml = res.ess && Object.keys(res.ess).length
    ? '<div class="ch-ess-strip">' +
        '<span class="eyebrow">Эссенции из сундука</span>' +
        '<div class="al-ess">' + Object.entries(res.ess).map(([ak, v]) => {
          const a = ASPECTS[ak]; if (!a) return "";
          const fam = FAMILIES[a.family];
          return '<span class="al-epill" style="--fc:' + fam.css + '"><i>' + a.glyph + "</i>" + esc(a.label) + " <b>+" + fmt(v) + "</b></span>";
        }).join("") + "</div>" +
      "</div>"
    : "";

  if (isAllDivinesDone) {
    stageEl.innerHTML =
      '<div class="ch-stage-h">' +
        '<span class="eyebrow">' + esc(chestTitle(meta)) + "</span>" +
        "<h3>Все Божественные уже <em>собраны</em></h3>" +
        "<p>Сундук Откровения обратил повтор в чистый резонанс Древа.</p>" +
      "</div>" +
      '<div class="ch-echo-grant"><i class="ic-echo" aria-hidden="true"></i><b>+' + fmt(res.echo) + "</b><span>Эха</span></div>" +
      '<div class="ch-stage-acts">' +
        (remaining > 0 ? '<button class="btn sm" type="button" data-ch-open="0">Открыть следующий (' + remaining + ")</button>" : "") +
        '<button class="btn ghost sm" type="button" data-ch-close="1">Закрыть сцену</button>' +
      "</div>";
    return;
  }

  stageEl.innerHTML =
    '<div class="ch-burst" aria-hidden="true"></div>' +
    '<div class="ch-stage-h">' +
      (isDivine
        ? '<span class="ch-divine-tag">Божественное откровение · VIII</span>'
        : '<span class="eyebrow">' + esc(chestTitle(meta)) + "</span>") +
      "<h3>" + (isDivine ? "Явление <em>Божественной</em>" : items.length > 1 ? "Нажмите на карты, чтобы <em>раскрыть</em>" : "Раскройте <em>картину</em>") + "</h3>" +
    "</div>" +
    '<div class="ch-cards' + (items.length === 1 ? " is-single" : "") + '"></div>' +
    essHtml +
    '<div class="ch-stage-acts">' +
      '<button class="btn sm" type="button" id="ch-flip-all">' + (items.length > 1 ? "Перевернуть все" : "Раскрыть карту") + "</button>" +
      (remaining > 0 ? '<button class="btn ghost sm" type="button" data-ch-open="0">Следующий сундук (' + remaining + ")</button>" : "") +
      '<button class="btn ghost sm" type="button" data-ch-close="1">К сундукам</button>' +
    "</div>";

  const cardsBox = stageEl.querySelector(".ch-cards");
  const flipBtn = stageEl.querySelector("#ch-flip-all");

  const updateFlipBtn = () => {
    const rest = cardsBox.querySelectorAll(".pcard:not(.is-flipped)").length;
    if (!flipBtn) return;
    if (rest === 0) {
      flipBtn.hidden = true;
    } else {
      flipBtn.hidden = false;
      flipBtn.textContent = rest > 1 ? "Перевернуть все (" + rest + ")" : "Раскрыть карту";
    }
  };

  const builtEls = items.map((it, i) => {
    const el = buildChestCardEl(it, i, stageEl, updateFlipBtn);
    cardsBox.appendChild(el.wrapEl);
    return el;
  });

  if (flipBtn) {
    flipBtn.addEventListener("click", () => {
      const rest = builtEls.filter((x) => !x.btn.classList.contains("is-flipped"));
      rest.forEach((x, i) => setTimeout(() => x.doFlip(), reducedMotion() ? 0 : i * 240));
    });
  }

  if (reducedMotion()) {
    builtEls.forEach((x) => x.doFlip());
  } else {
    requestAnimationFrame(() => {
      const burst = stageEl.querySelector(".ch-burst");
      if (burst) burst.classList.add("boom");
      builtEls.forEach((x) => x.wrapEl.classList.add("floating"));
      // Для одиночной карты (Откровение / Божественная) — плавное авто-раскрытие после короткой паузы
      if (builtEls.length === 1) {
        setTimeout(() => {
          if (builtEls[0].btn.isConnected && !builtEls[0].btn.classList.contains("is-flipped")) builtEls[0].doFlip();
        }, 380);
      }
    });
  }
  updateFlipBtn();
}

async function openChestAt(index) {
  if (state.opening) return;
  const w = get().workshop || {};
  const arr = w.chests || [];
  const meta = arr[index];
  if (!meta) return;

  state.opening = true;
  if (rootEl) {
    rootEl.querySelectorAll("[data-ch-open]").forEach((b) => (b.disabled = true));
  }

  const res = openNextChest(MUSEUM_PAINTINGS, { save: false, index });
  if (!res.ok) {
    state.opening = false;
    helpers.toast("Не удалось открыть сундук: " + esc(res.error || "ошибка"));
    updateDynamic();
    return;
  }

  let rawItems = [];
  if (res.chest === "echo") {
    rawItems = (res.cards || []).map((c) => ({ ...c, divine: false }));
  } else if (res.card) {
    rawItems = [{ card: res.card, dup: res.dup, shards: res.dup ? (dupShards(res.card.rarity) || 0) : 0, featured: true, divine: !!res.divine }];
  }

  const builtList = await Promise.all(rawItems.map((it) =>
    buildCard(toCardInput(it.card)).catch(() => ({ still: imageUrl(it.card.id, IMG_W.card) || "" }))
  ));
  const items = rawItems.map((it, i) => ({ ...it, built: builtList[i] }));

  state.opening = false;
  state.stage = { res, items, meta };
  commit();

  const stageEl = rootEl && rootEl.querySelector("#ch-stage-wrap");
  if (stageEl) stageEl.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
}

/* ---------- Список сундуков ---------- */
function renderChestQueue() {
  const w = get().workshop || {};
  const arr = Array.isArray(w.chests) ? w.chests : [];
  const seals = w.seals || 0;

  if (!arr.length) {
    return '<div class="chest-grid">' +
        '<article class="chest-slot">' +
          '<div class="chest-fig">' + helpers.svgChest("echo") + "</div>" +
          '<div class="chest-body">' +
            '<div class="chest-head"><h3>Сундук <em>Эха</em></h3><span class="chest-count">0 шт.</span></div>' +
            "<p>Выдаётся на узлах 3, 5 и 7 каждой ветви Древа Эха. Внутри 3 картины (1 особая ≥ V) и эссенции семейства.</p>" +
          "</div>" +
        "</article>" +
        '<article class="chest-slot">' +
          '<div class="chest-fig">' + helpers.svgChest("revelation") + "</div>" +
          '<div class="chest-body">' +
            '<div class="chest-head"><h3>Сундук <em>Откровения</em></h3><span class="chest-count">0 шт.</span></div>' +
            "<p>Награда вершин ветвей и Сердца Древа. Единственный источник Божественных картин в Heart Gallery.</p>" +
          "</div>" +
        "</article>" +
      "</div>" +
      '<div class="chest-foot">' +
        "<span>Ожидающих сундуков сейчас нет — их открывают узлы Древа Эха.</span>" +
        '<button class="btn ghost sm" type="button" data-go-tab="tree">К Древу Эха</button>' +
      "</div>";
  }

  const cards = arr.map((c, idx) => {
    const f = c.family && FAMILIES[c.family];
    const isRev = c.kind === "revelation";
    const accent = isRev ? "var(--rar-legendary)" : (f ? f.css : "var(--asp-spirit)");
    return '<article class="chest-slot is-ready' + (isRev ? " is-rev" : "") + '" style="--fc:' + accent + '">' +
      '<div class="chest-fig">' + helpers.svgChest(c.kind) + "</div>" +
      '<div class="chest-body">' +
        '<div class="chest-head">' +
          "<h3>" + esc(chestTitle(c)) + "</h3>" +
          '<span class="chest-pill">' + (isRev ? (c.node === "heart" ? "Гарант VIII" : "Откровение") : "Эхо") + "</span>" +
        "</div>" +
        "<p>" + esc(chestDesc(c, seals)) + "</p>" +
        '<div class="chest-acts">' +
          '<button class="btn sm" type="button" data-ch-open="' + idx + '"' + (state.opening ? " disabled" : "") + ">Открыть сундук</button>" +
        "</div>" +
      "</div>" +
    "</article>";
  }).join("");

  return '<div class="chest-grid">' + cards + "</div>";
}

/* ---------- Зал Божественных ---------- */
function renderHallOfDivines() {
  const s = get();
  const owned = s.owned || {};
  const w = s.workshop || {};
  const pity = (w.pity && w.pity.rev) || 0;
  const left = Math.max(1, REVELATION_PITY - pity);

  const total = DIVINE_POOL.length;
  const haveCount = DIVINE_POOL.filter((p) => owned[p.id] && owned[p.id].n > 0).length;
  const allCollected = total > 0 && haveCount >= total;

  const pityLine = allCollected
    ? "Все Божественные картины каталога собраны в вашей коллекции."
    : "Божественная — не позже чем через <b>" + left + "</b> " + plural(left, "Сундук Откровения", "Сундука Откровения", "Сундуков Откровения");

  const sorted = [...DIVINE_POOL].sort((a, b) => {
    const ao = owned[a.id] && owned[a.id].n > 0 ? 1 : 0;
    const bo = owned[b.id] && owned[b.id].n > 0 ? 1 : 0;
    if (ao !== bo) return bo - ao;
    return a.title.localeCompare(b.title, "ru");
  });

  const tiles = sorted.map((p) => {
    const isOwned = !!(owned[p.id] && owned[p.id].n > 0);
    const src = isOwned ? imageUrl(p.id, IMG_W.thumb) : null;
    const asps = (p.aspects || []).map((row) => {
      if (!Array.isArray(row) || !ASPECTS[row[0]]) return "";
      const a = ASPECTS[row[0]];
      const f = FAMILIES[a.family];
      return '<span class="dt-asp' + (row[2] ? " is-main" : "") + '" style="--fc:' + f.css + '" title="' + esc(a.label) + '">' + a.glyph + "</span>";
    }).join("");

    if (isOwned) {
      return '<article class="dv-card is-owned">' +
        '<button class="dv-hit" type="button" data-open="' + esc(p.id) + '" aria-label="' + esc(p.title + " — " + p.artistName) + '">' +
          '<div class="dv-pic">' +
            (src ? '<img src="' + esc(src) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async">' : '<span class="dv-ph">VIII</span>') +
            '<span class="dv-prism" aria-hidden="true"></span>' +
            '<span class="dt-rar" data-r="divine" style="--rc:var(--rar-divine)"><i aria-hidden="true"></i>VIII</span>' +
          "</div>" +
          '<div class="dv-body">' +
            '<div class="dv-title" title="' + esc(p.title) + '">' + esc(p.title) + "</div>" +
            '<div class="dv-artist">' + esc(p.artistName || "") + "</div>" +
            '<div class="dt-asps">' + asps + "</div>" +
          "</div>" +
        "</button>" +
      "</article>";
    }

    // Неполученная — архитектурный силуэт-заглушка с видимым названием и автором
    return '<article class="dv-card is-unowned">' +
      '<button class="dv-hit" type="button" data-open="' + esc(p.id) + '" aria-label="Не получена: ' + esc(p.title + " — " + p.artistName) + '">' +
        '<div class="dv-pic dv-sil">' +
          '<svg viewBox="0 0 120 150" fill="none" aria-hidden="true">' +
            '<rect x="14" y="14" width="92" height="122" rx="4" stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="3 3"/>' +
            '<circle cx="60" cy="66" r="26" stroke="var(--border-strong)" stroke-width="1"/>' +
            '<path d="M60 32v68M26 66h68" stroke="var(--border)" stroke-width="0.9"/>' +
            '<path d="M60 46 72 66 60 86 48 66Z" stroke="var(--text-dim)" stroke-width="1.1"/>' +
          "</svg>" +
          '<span class="dv-rank-ghost">VIII</span>' +
        "</div>" +
        '<div class="dv-body">' +
          '<div class="dv-title" title="' + esc(p.title) + '">' + esc(p.title) + "</div>" +
          '<div class="dv-artist">' + esc(p.artistName || "") + "</div>" +
          '<div class="dv-meta-row"><div class="dt-asps">' + asps + '</div><span class="dv-unowned-tag">Откровение</span></div>' +
        "</div>" +
      "</button>" +
    "</article>";
  }).join("");

  return '<div class="sec dv-sec">' +
    '<div class="sec-h">' +
      '<p class="eyebrow">Высшая ступень · VIII</p>' +
      "<h2>Зал <em>Божественных</em></h2>" +
      '<p class="sec-d">Тринадцать вершин каталога, доступных только через Сундуки Откровения. Неполученные работы видны как ориентир коллекции.</p>' +
      '<div class="sec-side">Собрано<b>' + haveCount + " / " + total + "</b></div>" +
    "</div>" +
    '<div class="dv-pity">' +
      '<span class="dv-pity-dot" aria-hidden="true"></span>' +
      "<span>" + pityLine + "</span>" +
      (!allCollected ? '<span class="dv-pity-steps" aria-hidden="true">' + [0, 1, 2].map((i) => '<i class="' + (i < pity ? "is-on" : "") + '"></i>').join("") + "</span>" : "") +
    "</div>" +
    '<div class="dv-grid">' + tiles + "</div>" +
  "</div>";
}

function updateDynamic() {
  if (!rootEl) return;
  const w = get().workshop || {};
  const arr = Array.isArray(w.chests) ? w.chests : [];

  const sideNum = rootEl.querySelector("#ch-side-num");
  if (sideNum) sideNum.textContent = fmt(arr.length);

  const stageWrap = rootEl.querySelector("#ch-stage-wrap");
  if (stageWrap) {
    if (state.stage) {
      stageWrap.hidden = false;
      stageWrap.innerHTML = '<div class="ch-stage" id="ch-stage"></div>';
      mountChestStage(stageWrap.querySelector("#ch-stage"), state.stage);
    } else {
      stageWrap.hidden = true;
      stageWrap.innerHTML = "";
    }
  }

  const queueWrap = rootEl.querySelector("#ch-queue-wrap");
  if (queueWrap) queueWrap.innerHTML = renderChestQueue();

  const hallWrap = rootEl.querySelector("#ch-hall-wrap");
  if (hallWrap) hallWrap.innerHTML = renderHallOfDivines();
}

function bindEvents(container) {
  container.addEventListener("click", (e) => {
    const openModal = e.target.closest("[data-open]");
    if (openModal) { openPainting(openModal.dataset.open); return; }

    const openBtn = e.target.closest("[data-ch-open]");
    if (openBtn) { openChestAt(Number(openBtn.dataset.chOpen)); return; }

    if (e.target.closest("[data-ch-close]")) {
      state.stage = null;
      updateDynamic();
    }
  });
}

export function renderChestsTab(container, opts = {}) {
  helpers = { ...helpers, ...opts };
  if (rootEl !== container || !container.querySelector("#ch-queue-wrap")) {
    rootEl = container;
    container.innerHTML =
      '<div class="sec">' +
        '<div class="sec-h">' +
          '<p class="eyebrow">Награды Древа</p>' +
          "<h2>Сундуки <em>Откровения</em></h2>" +
          '<p class="sec-d">Сундуки выдаются узлами Древа Эха. Открывайте их здесь — только Сундуки Откровения приносят в коллекцию Божественные работы.</p>' +
          '<div class="sec-side">Ожидают открытия<b id="ch-side-num">0</b></div>' +
        "</div>" +
        '<div id="ch-stage-wrap" hidden></div>' +
        '<div id="ch-queue-wrap"></div>' +
      "</div>" +
      '<div id="ch-hall-wrap"></div>';
    if (!container.dataset.chBound) {
      container.dataset.chBound = "1";
      bindEvents(container);
    }
  }
  updateDynamic();
}
