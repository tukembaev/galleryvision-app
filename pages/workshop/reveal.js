// Сцена раскрытия карт. Без привязки к старым сундукам и залам.
import { normalizeRarity, RARITY_FACE } from "../../assets/js/core/economy.js";
import { MUSEUM_STORE_CARDS } from "../../assets/js/catalog/museum-cards.js";
import { metImg, IMG_W } from "../../assets/js/catalog/index.js";
import { RARITY, makeCardBackCanvas } from "../../assets/js/cards.js";
import { fmt, esc } from "../../assets/js/core/ui.js";
import { openPainting } from "../../assets/js/painting-modal.js";

const STORE_BY_ID = new Map(MUSEUM_STORE_CARDS.map((c) => [c.id, c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let cardBackUrl = null;

export function getCardBackUrl() {
  if (!cardBackUrl) cardBackUrl = makeCardBackCanvas().toDataURL("image/webp", 0.85);
  return cardBackUrl;
}

export function toCardInput(p) {
  const base = STORE_BY_ID.get(p.id);
  const rar = normalizeRarity(p.rarity);
  if (base) return { ...base, rarity: rar, img: p.img ? metImg(p.img, IMG_W.card) : base.img };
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

export function triggerStageShake(stageEl, cls) {
  if (reducedMotion() || !cls || !stageEl) return;
  stageEl.classList.remove("shaking", "shaking-hard");
  void stageEl.offsetWidth;
  stageEl.classList.add(cls);
  setTimeout(() => stageEl.classList.remove(cls), 560);
}

export function spawnRevealFx(btn, rarity, stageEl, isTop) {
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
  if (isTop && stageEl) {
    const veil = document.createElement("div");
    veil.className = "rev-illume";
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
  } else if (rev.kind === "divine" || isTop) {
    const fl = document.createElement("div"); fl.className = "fx-illume"; fx.appendChild(fl);
    const rg = document.createElement("div"); rg.className = "fx-ring"; fx.appendChild(rg);
  } else if (rev.kind === "epic" || rev.kind === "legendary") {
    const fl = document.createElement("div"); fl.className = "fx-flash"; fx.appendChild(fl);
    const rg = document.createElement("div"); rg.className = "fx-ring"; fx.appendChild(rg);
  }
  btn.appendChild(fx);
  setTimeout(() => fx.remove(), 1250);
}

function playCeremony(stageEl, ceremony) {
  if (!stageEl || reducedMotion()) return;
  stageEl.classList.remove("rev-mark", "rev-light", "rev-smoke");
  const kind = ceremony === "angel" ? "rev-light" : ceremony === "pandora" ? "rev-smoke" : "rev-mark";
  stageEl.classList.add(kind);
  if (ceremony === "pandora") {
    for (let i = 0; i < 8; i++) {
      const puff = document.createElement("i");
      puff.className = "rev-puff";
      puff.style.setProperty("--i", String(i));
      stageEl.appendChild(puff);
      setTimeout(() => puff.remove(), 1400);
    }
  }
  if (ceremony === "angel") {
    const veil = document.createElement("div");
    veil.className = "rev-illume";
    veil.setAttribute("aria-hidden", "true");
    stageEl.appendChild(veil);
    setTimeout(() => veil.remove(), 1100);
  }
}

export function buildChestCardEl(item, idx, stageEl, onFlipChange) {
  const { card, dup, shards, built } = item;
  const rarKey = normalizeRarity(card.rarity);
  const rarity = RARITY[rarKey] || RARITY.common;
  const face = RARITY_FACE[rarKey] || RARITY_FACE.common;
  const wrapEl = document.createElement("div");
  wrapEl.className = "pcard-wrap ch-pcard-wrap" + (rarKey === "divine" ? " is-divine" : "") + (reducedMotion() ? "" : " rev-fly");
  wrapEl.style.setProperty("--float-delay", (-idx * 0.12) + "s");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "pcard ch-pcard";
  btn.dataset.rarity = rarKey;
  btn.setAttribute("aria-label", "Карта — нажмите, чтобы перевернуть");
  if (rarity.color) btn.style.setProperty("--rarity", rarity.color);
  btn.style.setProperty("--hover-glow", rarity.hoverGlow || "transparent");
  btn.style.setProperty("--flip-dur", (rarity.flipDur || 0.6) + "s");
  const still = (built && built.still) || "";
  btn.innerHTML =
    '<div class="pcard-halo" aria-hidden="true"></div>' +
    '<div class="pcard-rays" aria-hidden="true"></div>' +
    '<div class="pcard-inner">' +
      '<div class="pcard-face pcard-back"><img src="' + getCardBackUrl() + '" alt="" draggable="false"></div>' +
      '<div class="pcard-face pcard-front">' +
        '<img src="' + still + '" alt="' + esc(card.title || "") + '" draggable="false">' +
        '<div class="pcard-foil" aria-hidden="true"></div>' +
        '<div class="pcard-sheen" aria-hidden="true"></div>' +
      "</div>" +
    "</div>";
  btn.addEventListener("pointermove", (e) => {
    if (reducedMotion() || e.pointerType === "touch") return;
    const r = btn.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width, 0, 1);
    const py = clamp((e.clientY - r.top) / r.height, 0, 1);
    btn.style.setProperty("--rx", ((0.5 - py) * 12).toFixed(2) + "deg");
    btn.style.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
  });
  btn.addEventListener("pointerleave", () => {
    btn.style.setProperty("--rx", "0deg");
    btn.style.setProperty("--ry", "0deg");
  });
  const doFlip = () => {
    if (btn.classList.contains("is-flipped")) { openPainting(card.id); return; }
    btn.classList.add("is-flipped");
    btn.setAttribute("aria-label", (card.title || "Карта") + " — " + face.label);
    wrapEl.classList.add("revealed");
    spawnRevealFx(btn, rarity, stageEl, rarKey === "divine" || rarKey === "legendary");
    if (onFlipChange) onFlipChange();
  };
  btn.addEventListener("click", doFlip);
  wrapEl.appendChild(btn);
  const chip = document.createElement("div");
  chip.className = "pres " + (dup ? "is-dup" : "is-new");
  chip.innerHTML = dup
    ? "<b>Повтор</b><span>+" + fmt(shards || 0) + " оск.</span>"
    : "<b>Новая · " + face.rank + "</b><span>" + esc(face.label) + "</span>";
  wrapEl.appendChild(chip);
  return { wrapEl, btn, doFlip };
}

export function mountChestStage(stageEl, stageData) {
  const items = (stageData && stageData.items) || [];
  const ceremony = (stageData && stageData.ceremony) || "plain";
  stageEl.classList.add("ch-stage");
  stageEl.innerHTML =
    '<div class="ch-stage-h">' +
      (stageData && stageData.eyebrow ? '<span class="eyebrow">' + esc(stageData.eyebrow) + "</span>" : "") +
      "<h3>" + ((stageData && stageData.heading) || (items.length > 1 ? "Нажмите на карты, чтобы <em>раскрыть</em>" : "Раскройте <em>картину</em>")) + "</h3>" +
      (stageData && stageData.note ? "<p>" + stageData.note + "</p>" : "") +
    "</div>" +
    '<div class="ch-cards' + (items.length === 1 ? " is-single" : "") + '"></div>' +
    '<div class="ch-stage-acts">' +
      (items.length ? '<button class="btn sm" type="button" id="ch-flip-all">' + (items.length > 1 ? "Перевернуть все" : "Раскрыть карту") + "</button>" : "") +
      '<button class="btn ghost sm" type="button" data-ch-close="1">Закрыть</button>' +
    "</div>";
  playCeremony(stageEl, ceremony);
  const cardsBox = stageEl.querySelector(".ch-cards");
  const flipBtn = stageEl.querySelector("#ch-flip-all");
  const updateFlipBtn = () => {
    if (!flipBtn) return;
    const rest = cardsBox.querySelectorAll(".pcard:not(.is-flipped)").length;
    flipBtn.hidden = rest === 0;
    if (rest > 1) flipBtn.textContent = "Перевернуть все (" + rest + ")";
  };
  const builtEls = items.map((it, i) => {
    const el = buildChestCardEl(it, i, stageEl, updateFlipBtn);
    cardsBox.appendChild(el.wrapEl);
    return el;
  });
  if (flipBtn) {
    flipBtn.addEventListener("click", () => {
      builtEls.filter((x) => !x.btn.classList.contains("is-flipped")).forEach((x, i) => {
        setTimeout(() => x.doFlip(), reducedMotion() ? 0 : i * 180);
      });
    });
  }
  const closeBtn = stageEl.querySelector("[data-ch-close]");
  if (closeBtn && stageData && stageData.onClose) closeBtn.addEventListener("click", stageData.onClose);
  if (reducedMotion()) builtEls.forEach((x) => x.doFlip());
  updateFlipBtn();
}
