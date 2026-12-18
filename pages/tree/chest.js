// Правая панель инспектора узелка (#tr-panel-slot), поповер выбора карт (.pgrid.cols),
// модалка узла-пака (.ksheet.kpack) и сцена раскрытия награды (#chestModal).
import { FAMILIES, TIER_INFO } from "./data.js";
import { RARITIES, ASPECTS, glyphSvg, CARD_BACK_URL, makePackCoverUrl } from "./mock-art.js";
import { createRewardCard, nodeReward, getNodePackPool, getOwnedCards, ownsPainting, grantPainting, consumePaintings, requiredSectorLevel, sectorLevelOf, LEVEL_ROMAN, collectionShelf } from "./collection.js";
import { openPainting } from "../../assets/js/painting-modal.js";

export const MAX_ACTIVE = 3;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pctTxt = (v) => (v < 1 ? v.toFixed(1) : v.toFixed(v % 1 ? 1 : 0)) + "%";

function pluralCards(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "картина";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "картины";
  return "картин";
}

// Базовые шансы пака для Узлов (notable, 3 карты) и Печатей (keystone, 5 карт) по редкости узла
const PACK_ODDS_BY_RARITY = {
  3: { 1: 42, 2: 30, 3: 17, 4: 7.5, 5: 2.5, 6: 0.8, 7: 0.2 },
  4: { 1: 30, 2: 28, 3: 22, 4: 12.5, 5: 5, 6: 1.9, 7: 0.6 },
  5: { 1: 20, 2: 24, 3: 24, 4: 17, 5: 9.5, 6: 4, 7: 1.5 },
  6: { 1: 12, 2: 18, 3: 24, 4: 22, 5: 14, 6: 7, 7: 3 },
  7: { 1: 6, 2: 12, 3: 20, 4: 24, 5: 19, 6: 12, 7: 7 },
};

function effPackOdds(node, pool) {
  const base = PACK_ODDS_BY_RARITY[Math.min(7, Math.max(3, node.rarity || 3))] || PACK_ODDS_BY_RARITY[3];
  const present = new Set(pool.map((c) => c.rarity));
  const out = {};
  let carry = 0;
  for (let lv = 1; lv <= 7; lv++) {
    const v = (base[lv] || 0) + carry;
    if (present.has(lv)) {
      out[lv] = v;
      carry = 0;
    } else {
      out[lv] = 0;
      carry = v;
    }
  }
  if (carry > 0) {
    for (let lv = 7; lv >= 1; lv--) {
      if (present.has(lv)) { out[lv] += carry; break; }
    }
  }
  return out;
}

function rollRarityFromOdds(odds, minLevel = 1) {
  const levels = [1, 2, 3, 4, 5, 6, 7].filter((lv) => lv >= minLevel && (odds[lv] || 0) > 0);
  if (!levels.length) return minLevel;
  const total = levels.reduce((s, lv) => s + odds[lv], 0);
  let r = Math.random() * total;
  for (const lv of levels) {
    r -= odds[lv];
    if (r <= 0) return lv;
  }
  return levels[levels.length - 1];
}

function pickCardFromPool(pool, targetRarity) {
  const exact = pool.filter((c) => c.rarity === targetRarity);
  if (exact.length) return exact[Math.floor(Math.random() * exact.length)];
  const sorted = pool.slice().sort((a, b) => Math.abs(a.rarity - targetRarity) - Math.abs(b.rarity - targetRarity));
  return sorted[0];
}

export function createChestSystem({
  state,
  byId,
  areaById,
  inspEl,
  popoverEl,
  modalEl,
  packSheetEl,
  stageEl,
  nodeState,
  familyCounts,
  onStateChange,
  onCompleteNode,
  showToast,
}) {
  let selectedNodeId = null;
  let activeSlot = null;
  let pickerSeg = "mine";
  let pickerSort = "new";
  let pickerRar = "all";
  let revealState = null; // { node, cards: [{ card, flipped }], isDivine, title, eyebrow }
  let packState = null; // { node, pool, odds, mode, f, hiddenRars: Set, sort: "asc"|"desc", built }

  const cardById = (cid) => getOwnedCards().find((c) => c.id === cid) || null;
  const activeFor = (nodeId) => state.active.find((a) => a.nodeId === nodeId) || null;

  function reservedCounts() {
    const map = new Map();
    for (const ch of state.active) {
      for (const cid of ch.slots) {
        if (cid) map.set(cid, (map.get(cid) || 0) + 1);
      }
    }
    return map;
  }

  function cardFitReason(card, cond, reservedMap) {
    if ((reservedMap.get(card.id) || 0) >= (card.count || 1)) return "Уже вставлена в слот";
    if (card.rarity < cond.minRarity) {
      const mr = RARITIES[cond.minRarity] || RARITIES[1];
      return `Нужна от ${mr.rank} · ${mr.ru}`;
    }
    if (!card.aspects.includes(cond.aspect)) {
      return `Нет «${ASPECTS[cond.aspect]?.name || cond.aspect}»`;
    }
    return "";
  }

  /* ---------- Правая панель узелка (#tr-panel-slot) ---------- */
  function renderInspector() {
    if (!selectedNodeId || !byId[selectedNodeId]) {
      inspEl.hidden = true;
      inspEl.innerHTML = "";
      stageEl.classList.remove("has-insp");
      renderPopover();
      return;
    }

    const node = byId[selectedNodeId];
    const counts = familyCounts();
    const st = nodeState(node, counts);
    const ch = activeFor(node.id);
    const fam = FAMILIES[node.family];
    const rar = RARITIES[node.rarity] || RARITIES[1];
    const tierLbl = TIER_INFO[node.tier] || "Ларец";
    const needLv = requiredSectorLevel(node);
    const haveLv = sectorLevelOf(node.family);
    const lackLevel = haveLv < needLv;

    // Блок требований / врат / божественного ядра
    let reqHtml = "";
    if (node.kind === "gate" && node.threshold) {
      const rows = Object.entries(node.threshold).map(([fId, need]) => {
        const cur = counts[fId] || 0;
        const ok = cur >= need;
        return `<li class="${ok ? "ok" : ""}" style="--fc:${FAMILIES[fId].color}"><i></i><span>${esc(FAMILIES[fId].name)}: <b>${cur}/${need}</b></span></li>`;
      }).join("");
      reqHtml = `<div class="sk-block"><p class="eyebrow">Порог врат</p><ul class="sk-req">${rows}</ul></div>`;
    } else if (node.kind === "divine_core") {
      const area = areaById[node.areaId];
      const doneN = area ? area.nodeIds.filter((id) => state.completed.has(id)).length : 0;
      const totN = area?.nodeIds.length || 9;
      reqHtml = `<div class="sk-block"><p class="eyebrow">Область</p><p class="sk-note">Пройдите все точки «${esc(area?.name || "")}»: <b>${doneN}/${totN}</b></p></div>`;
    }

    // Основное действие / слоты
    let actsHtml = "";
    if (node.kind === "divine_core") {
      actsHtml = st === "done"
        ? `<div class="sk-done-box">Божественная карта получена в коллекцию.</div>`
        : `<p class="sk-lock">Откроется автоматически после прохождения всех точек этой области.</p>`;
    } else if (st === "done") {
      actsHtml = `<div class="sk-done-box">Пройдено · награда получена.</div>`;
    } else if (st === "locked") {
      actsHtml = `<p class="sk-lock"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>${node.kind === "gate" ? "Пройдите нужное число точек указанных семей." : "Сначала пройдите соседнюю точку на древе."}</p>`;
    } else if (st === "avail") {
      const full = state.active.length >= MAX_ACTIVE;
      const activeChips = full
        ? `<div class="sk-active-jump"><span class="eyebrow">Активные сундуки (${state.active.length}/${MAX_ACTIVE}):</span><div class="sk-jump-row">${state.active.map((a) => {
            const an = byId[a.nodeId];
            return `<button type="button" class="sk-jump-chip" data-ch-jump="${esc(a.nodeId)}">${esc(an?.name || a.nodeId)}</button>`;
          }).join("")}</div></div>`
        : "";
      actsHtml = `
        <button class="btn sk-cta" type="button" data-ch-buy="${esc(node.id)}" ${full || lackLevel ? "disabled" : ""}>
          ${lackLevel ? `Нужен уровень ${LEVEL_ROMAN[needLv]}` : node.kind === "small" ? "Открыть ларец" : "Открыть"}
        </button>
        ${full ? `<p class="sk-note">Уже ${MAX_ACTIVE} активных сундука. Откройте один из них.</p>${activeChips}`
          : lackLevel ? `<p class="sk-note">Сектор «${esc(fam.name)}»: сейчас ${LEVEL_ROMAN[haveLv]}, нужно ${LEVEL_ROMAN[needLv]}.</p>`
          : `<p class="sk-note">После открытия — ${node.slots.length} ${node.slots.length === 1 ? "ячейка" : node.slots.length < 5 ? "ячейки" : "ячеек"} для ваших карт.</p>`}
      `;
    } else if (st === "progress" && ch) {
      const filled = ch.slots.filter(Boolean).length;
      const need = ch.slots.length;
      const ready = filled === need;

      const slotsGridHtml = node.slots.map((cond, idx) => {
        const cid = ch.slots[idx];
        const card = cid ? cardById(cid) : null;
        const asp = ASPECTS[cond.aspect];
        const aspFam = FAMILIES[asp?.family] || fam;
        const minR = RARITIES[cond.minRarity] || RARITIES[1];
        const isOn = activeSlot === idx;
        if (card) {
          const cr = RARITIES[card.rarity] || RARITIES[1];
          return `
            <div class="sk-slot-card is-filled${isOn ? " is-on" : ""}" style="--rc:${cr.ink};--fc:${aspFam.color}">
              <button type="button" class="sk-slot-card-btn" data-ch-slot="${idx}" aria-pressed="${isOn}" title="${esc(card.title)}">
                <img src="${esc(card.img)}" alt="${esc(card.title)}">
                <span class="sk-slot-card-lvl-top" style="--rc:${cr.ink}">${cr.level}</span>
                <span class="sk-slot-card-cap">
                  <b>${esc(card.title)}</b>
                  <small>${esc(cr.ru)}</small>
                </span>
              </button>
              <button type="button" class="sk-slot-card-rm" data-ch-unslot="${idx}" aria-label="Убрать карту">×</button>
            </div>
          `;
        }
        return `
          <div class="sk-slot-card${isOn ? " is-on" : ""}${cond.main ? " is-main" : ""}" style="--rc:${minR.ink};--fc:${aspFam.color}">
            <button type="button" class="sk-slot-card-btn" data-ch-slot="${idx}" aria-pressed="${isOn}" aria-label="Слот ${idx + 1}: ${esc(asp?.name || cond.aspect)}, от ${minR.rank}">
              <span class="sk-slot-card-ic">${glyphSvg(cond.aspect, 30)}</span>
              <span class="sk-slot-card-lvl"><i style="background:${minR.ink}"></i>${esc(minR.rank)}</span>
            </button>
          </div>
        `;
      }).join("");

      actsHtml = `
        <div class="sk-block">
          <div class="sk-block-h">
            <p class="eyebrow">Рецепт · ${filled} / ${need}</p>
            <button class="sk-link-btn" type="button" data-ch-auto="1">Подобрать автоматически</button>
          </div>
          <span class="sk-meter" style="--fc:${fam.color}"><i style="width:${Math.round((filled / need) * 100)}%"></i></span>
          <div class="sk-slots-grid">${slotsGridHtml}</div>
          <p class="sk-note">${ready ? "Все ячейки заполнены — вложенные карты сгорят при открытии." : "Нажмите на ячейку, чтобы выбрать карту из коллекции."}</p>
        </div>
        <button class="btn sk-cta" type="button" data-ch-open="1" ${ready ? "" : "disabled"}>
          Открыть сундук
        </button>
      `;
    }

    // Если узелок ещё не куплен (avail/locked), покажем компактно иконки требуемых ячеек без пула наград
    let recipePreviewHtml = "";
    if (!ch && node.slots && node.slots.length) {
      const previewCards = node.slots.map((cond) => {
        const asp = ASPECTS[cond.aspect];
        const aspFam = FAMILIES[asp?.family] || fam;
        const minR = RARITIES[cond.minRarity] || RARITIES[1];
        return `
          <div class="sk-slot-card is-preview${cond.main ? " is-main" : ""}" style="--rc:${minR.ink};--fc:${aspFam.color}">
            <div class="sk-slot-card-btn">
              <span class="sk-slot-card-ic">${glyphSvg(cond.aspect, 28)}</span>
              <span class="sk-slot-card-lvl"><i style="background:${minR.ink}"></i>${esc(minR.rank)}</span>
            </div>
          </div>
        `;
      }).join("");
      recipePreviewHtml = `
        <div class="sk-block">
          <p class="eyebrow">Нужные ячейки · ${node.slots.length}</p>
          <div class="sk-slots-grid">${previewCards}</div>
        </div>
      `;
    }

    const mainAsp = node.slots?.[0]?.aspect || "sacred";
    const reward = nodeReward(node);
    const rewardRar = RARITIES[reward?.rarity] || rar;
    const rewardThumbHtml = reward?.img
      ? `<img src="${esc(reward.img)}" alt="">`
      : (node.kind === "divine_core" && node.rewardImg
        ? `<img src="${esc(node.rewardImg)}" alt="">`
        : glyphSvg(mainAsp, 18));
    const rewardName = reward?.title || node.name;

    inspEl.hidden = false;
    stageEl.classList.add("has-insp");
    inspEl.innerHTML = `
      <div class="sk-ih" style="--fc:${fam.color};--rc:${rar.ink}">
        <div class="sk-ih-top">
          <span class="eyebrow">${esc(fam.name)} · ${esc(tierLbl)}</span>
          <div class="sk-ih-right">
            <button type="button" class="sk-x-btn" data-ch-panel-close="1" aria-label="Закрыть панель">×</button>
          </div>
        </div>
        <h3>${esc(node.name)}</h3>
        <button type="button" class="sk-reward-box" style="--rc:${rewardRar.ink}" ${reward?.id ? `data-ch-reward="${esc(reward.id)}"` : ""}>
          <span class="sk-reward-thumb">${rewardThumbHtml}</span>
          <div class="sk-reward-info">
            <small>Награда</small>
            <b>${esc(rewardName)}</b>
            <span>Уровень ${esc(rewardRar.rank)} · ${esc(rewardRar.ru)}</span>
          </div>
        </button>
      </div>
      <dl class="sk-facts">
        <div><dt>Уровень</dt><dd>${LEVEL_ROMAN[needLv]}</dd></div>
        <div><dt>Ячеек</dt><dd>${node.slots?.length || 0}</dd></div>
        <div><dt>Статус</dt><dd>${st === "done" ? "Пройден" : st === "progress" ? "Активен" : st === "avail" ? "Доступен" : "Закрыт"}</dd></div>
      </dl>
      ${reqHtml}
      ${actsHtml}
      ${recipePreviewHtml}
    `;

    renderPopover();
  }

  /* ---------- Поповер выбора карт (.pgrid.cols) при клике на слот ---------- */
  function renderPopover() {
    if (!selectedNodeId || activeSlot == null) {
      popoverEl.hidden = true;
      popoverEl.innerHTML = "";
      return;
    }
    const ch = activeFor(selectedNodeId);
    const node = byId[selectedNodeId];
    if (!ch || !node || !node.slots[activeSlot]) {
      activeSlot = null;
      popoverEl.hidden = true;
      popoverEl.innerHTML = "";
      return;
    }

    const cond = node.slots[activeSlot];
    const asp = ASPECTS[cond.aspect];
    const aspFam = FAMILIES[asp?.family] || FAMILIES[node.family];
    const minR = RARITIES[cond.minRarity] || RARITIES[1];
    const reserved = reservedCounts();

    const shelf = collectionShelf().map((card) => ({ card, reason: card.owned ? cardFitReason(card, cond, reserved) : "Нет в коллекции" }));
    const segAll = shelf.length;
    const segMine = shelf.filter((row) => row.card.owned).length;
    const segLiked = shelf.filter((row) => row.card.liked).length;
    const inSeg = shelf.filter((row) => pickerSeg === "all" || (pickerSeg === "mine" ? row.card.owned : row.card.liked));
    const rows = inSeg
      .filter((row) => pickerRar === "all" || (RARITIES[row.card.rarity] || {}).key === pickerRar)
      .sort((a, b) => {
        if (pickerSort === "liked") return (b.card.likes || 0) - (a.card.likes || 0);
        if (pickerSort === "copies") return (b.card.copies || 0) - (a.card.copies || 0);
        return (b.card.t || 0) - (a.card.t || 0);
      });

    const gridHtml = rows.length
      ? `<div class="pgrid cols" style="--cols: 4;">${rows.map(({ card, reason }) => {
          const cr = RARITIES[card.rarity] || RARITIES[1];
          const aspsHtml = card.aspects.map((a) => {
            const af = FAMILIES[ASPECTS[a]?.family] || aspFam;
            const match = a === cond.aspect;
            return `<span class="pc-asp${match ? " is-match" : ""}" style="--fc:${af.color}">${glyphSvg(a, 11)}${esc(ASPECTS[a]?.name || a)}</span>`;
          }).join("");
          return `
            <button type="button" class="pc${reason ? " is-off" : ""}" data-ch-pick="${esc(card.id)}" ${reason ? `disabled title="${esc(reason)}"` : ""}>
              <span class="vis ${reason ? "prv" : "pub"}"><i></i>${reason ? esc(reason) : "Подходит"}</span>
              <span class="cnt" style="--rc:${cr.ink}">${cr.level}</span>
              <span class="tile is-static" data-rarity="${esc(cr.key)}" style="--rarity:${cr.ink}">
                <span class="turn">
                  <img class="still" src="${esc(card.img)}" alt="${esc(card.title)}">
                </span>
                <span class="cap">
                  <h2><span>${esc(card.title)}</span></h2>
                  <p>${esc(card.artist)}</p>
                </span>
              </span>
              <span class="pc-meta">
                <span class="mono-meta" style="color:${cr.ink}">${esc(cr.ru)} · ${esc(cr.rank)}${card.count > 1 ? ` · ×${card.count}` : ""}</span>
                <span class="pc-asps">${aspsHtml}</span>
              </span>
            </button>
          `;
        }).join("")}</div>`
      : `<p class="sk-pop-empty">В этом разделе карточек нет.</p>`;

    const segBtn = (id, label, n) => `<button type="button" class="sbtn${pickerSeg === id ? " on" : ""}" data-ch-seg="${id}" aria-pressed="${pickerSeg === id}">${label}<span>${n}</span></button>`;
    const sortBtn = (id, label) => `<button type="button" class="fbtn${pickerSort === id ? " on" : ""}" data-ch-sort="${id}" aria-pressed="${pickerSort === id}">${label}</button>`;
    const rarOpts = RARITIES.filter(Boolean).map((r) => `<option value="${esc(r.key)}"${pickerRar === r.key ? " selected" : ""}>${esc(r.ru)} · ${esc(r.rank)}</option>`).join("");

    popoverEl.hidden = false;
    popoverEl.innerHTML = `
      <div class="sk-panel">
        <div class="sk-panel-top">
          <div class="seg" role="group" aria-label="Что показывать">
            ${segBtn("all", "Все", segAll)}
            ${segBtn("mine", "Мои карточки", segMine)}
            ${segBtn("liked", "Понравившиеся", segLiked)}
          </div>
          <button type="button" class="sk-x-btn" data-ch-picker-close="1" aria-label="Закрыть выбор">×</button>
        </div>
        <p class="sk-need" style="--fc:${aspFam.color}">Ячейка ${activeSlot + 1} · ${glyphSvg(cond.aspect, 12)} ${esc(asp?.name || cond.aspect)} · от ${esc(minR.rank)}</p>
        <div class="filters">
          <div class="fgroup">
            ${sortBtn("new", "Новые")}
            ${sortBtn("liked", "Больше всего лайков")}
            ${sortBtn("copies", "Больше всего копий")}
            <span class="fdiv"></span>
            <select class="sel-mini" data-ch-rar aria-label="Редкость">
              <option value="all"${pickerRar === "all" ? " selected" : ""}>Любая редкость</option>
              ${rarOpts}
            </select>
          </div>
        </div>
        <div class="showing">Показано ${rows.length} из ${inSeg.length}</div>
        <div class="sk-pop-body">${gridHtml}</div>
      </div>
    `;
  }

  /* ---------- Модалка Узла / Печати (.ksheet.kpack) ---------- */
  function openPackNode(node) {
    selectedNodeId = null;
    activeSlot = null;
    renderInspector();

    const pool = getNodePackPool(node).slice().sort((a, b) => a.rarity - b.rarity || a.title.localeCompare(b.title, "ru"));
    const odds = effPackOdds(node, pool);
    packState = { node, pool, odds, mode: "cover", f: "all", hiddenRars: new Set(), sort: "asc", built: false };
    renderPackSheet();
    packSheetEl.hidden = false;
  }

  function closePackSheet() {
    packState = null;
    packSheetEl.hidden = true;
    const body = packSheetEl.querySelector("#k-body");
    if (body) body.innerHTML = "";
  }

  function kpItemHtml(w, i, big) {
    const own = ownsPainting(w.id);
    const rar = RARITIES[w.rarity] || RARITIES[1];
    return `
      <div class="kpi${own ? " own" : ""}" data-r="${w.rarity}" data-i="${i}" data-kp-card="${esc(w.id)}" style="--rc:${rar.ink}${big ? `;--i:${Math.min(i, 18)}` : ""}" title="${esc(w.title)} · ${esc(rar.ru)}">
        <span class="kpi-f">
          <img class="ld" loading="lazy" decoding="async" width="160" height="200" src="${esc(w.img)}" alt="${esc(w.title)}">
          <span class="kpi-ok" aria-hidden="true">✓</span>
        </span>
        ${big ? `<span class="kpi-t">${esc(w.title)}</span><span class="kpi-a">${esc(w.artist)} · ${esc(rar.rank)}</span>` : ""}
      </div>
    `;
  }

  function renderPackSheet() {
    if (!packState) return;
    const { node, pool, odds, mode } = packState;
    const body = packSheetEl.querySelector("#k-body");
    const fam = FAMILIES[node.family];
    const rar = RARITIES[node.rarity] || RARITIES[3];
    const st = nodeState(node);
    const count = node.kind === "keystone" || node.kind === "cluster_pack" ? 5 : 3;
    const kindLabel = node.kind === "cluster_pack" ? "Сокровищница" : node.kind === "keystone" ? "Печать" : "Альбом";
    const own = pool.filter((w) => ownsPainting(w.id)).length;
    const needLv = requiredSectorLevel(node);
    const haveLv = sectorLevelOf(node.family);
    const lackLevel = haveLv < needLv;
    const locked = st === "locked";
    const done = st === "done";

    const buyBtn = (sm) => {
      if (locked) {
        return `<button type="button" class="btn${sm ? " sm" : ""}" disabled title="Сначала откройте соседнюю точку">Закрыто</button>`;
      }
      const lbl = lackLevel ? `Нужен уровень ${LEVEL_ROMAN[needLv]}` : (done ? "Открыть снова" : "Открыть");
      return `<button type="button" class="btn${sm ? " sm" : ""}" data-kp-buy="1"${lackLevel ? ` disabled title="Сектор «${esc(fam.name)}»: нужен ${LEVEL_ROMAN[needLv]}"` : ""}>${lbl}</button>`;
    };

    const segs = [1, 2, 3, 4, 5, 6, 7].map((lv) => {
      const v = odds[lv] || 0;
      const rr = RARITIES[lv];
      return v
        ? `<i style="--rc:${rr.ink};flex:${v} 1 0" title="${esc(rr.ru)} · ${pctTxt(v)}"></i>`
        : `<i class="zero" style="--rc:${rr.ink}" title="${esc(rr.ru)} · 0%"></i>`;
    }).join("");

    const legend = [1, 2, 3, 4, 5, 6, 7].map((lv) => {
      const v = odds[lv] || 0;
      const rr = RARITIES[lv];
      return `<li class="${v ? "" : "none"}" style="--rc:${rr.ink}">
        <span class="kl1"><i class="rdot"></i><span class="rlab">${esc(rr.ru)}</span><span class="rrank">${esc(rr.rank)}</span></span>
        <span class="kl2"><b>${v ? pctTxt(v) : "—"}</b></span>
      </li>`;
    }).join("");

    const PREV = 11;
    const rest = pool.length - PREV;
    const coverUrl = makePackCoverUrl(node, fam.name, fam.color);
    const prog = `<span class="kprog">у вас <b data-kown>${own}</b> из ${pool.length}</span><span class="meter" data-kmeter style="--p:${((own / pool.length) * 100).toFixed(1)}%"><i></i></span>`;
    const rcount = (lv) => pool.filter((w) => w.rarity === lv).length;
    const note = locked
      ? "Пройдите предыдущую точку на древе, чтобы открыть этот пак."
      : lackLevel
      ? `Сектор «${esc(fam.name)}»: сейчас ${LEVEL_ROMAN[haveLv]}, нужно ${LEVEL_ROMAN[needLv]}.`
      : `${count} ${pluralCards(count)} из каталога Метрополитен-музея.`;

    const rarRows = [1, 2, 3, 4, 5, 6, 7].filter((lv) => rcount(lv)).map((lv) => {
      const rr = RARITIES[lv];
      const on = !packState.hiddenRars.has(lv);
      return `<label class="kpick-row" style="--rc:${rr.ink}"><input type="checkbox" data-kr="${lv}"${on ? " checked" : ""}><i class="rdot"></i><span>${esc(rr.ru)}</span><b>${rcount(lv)}</b></label>`;
    }).join("");

    body.innerHTML = `
      <div class="kp" id="kp" data-mode="${mode}">
        <div class="kp-pane kp-cover">
          <div class="k-top">
            <div class="kinfo">
              <p class="eyebrow">${esc(kindLabel)} · ${esc(fam.name)}</p>
              <h2 id="k-title">${esc(node.name)}</h2>
              <p class="m-text">${count} ${pluralCards(count)} из коллекции сектора «${esc(fam.name)}». Минимум одна карта — гарантированной редкости.</p>
              <div class="kfacts">
                <span class="chip">${count} ${pluralCards(count)}</span>
                <span class="chip">Семья: ${esc(fam.name)}</span>
                <span class="chip kg">✓ Гарантия: ${esc(rar.ru)} · ${esc(rar.rank)} и выше</span>
              </div>
              <div class="kodds">
                <div class="kbar" role="img" aria-label="Шансы редкостей">${segs}</div>
                <ul class="klegend">${legend}</ul>
                <p class="kcap">Шанс выпадения редкости</p>
              </div>
              <div class="dact">
                ${buyBtn(false)}
                <p class="note">${note}</p>
              </div>
            </div>
            <div class="kart"><img id="k-art" src="${coverUrl}" alt="${esc(node.name)}"></div>
          </div>
          <div class="k-bot" data-kx="1">
            <div class="kprev-h"><p class="eyebrow">Картины в паке</p>${prog}<span class="k-bot-go">все ${pool.length}</span></div>
            <div class="kprev">
              ${pool.slice(0, rest > 0 ? PREV : pool.length).map((w, i) => kpItemHtml(w, i, false)).join("")}
              ${rest > 0 ? `<button type="button" class="kmore" data-kx="1" aria-label="Показать все ${pool.length} картин"><b>+${rest}</b><span>все</span></button>` : ""}
            </div>
          </div>
        </div>
        <div class="kp-pane kp-all"${mode === "cover" ? " inert" : ""}>
          <div class="ka-head">
            <button type="button" class="btn ghost sm ka-back" data-kback="1">← Назад</button>
            <span class="ka-slot"><span class="ka-title">${esc(node.name)}</span></span>
            ${buyBtn(true)}
          </div>
          <div class="ka-f" role="group" aria-label="Фильтр картин">
            <span class="ka-prog">${prog}</span>
            <button type="button" class="kf" data-kf="all" aria-pressed="${packState.f === "all"}">Все <span>${pool.length}</span></button>
            <button type="button" class="kf" data-kf="new" aria-pressed="${packState.f === "new"}">Нет у меня <span>${pool.length - own}</span></button>
            <button type="button" class="kf" data-kf="own" aria-pressed="${packState.f === "own"}">Собраны <span>${own}</span></button>
            <div class="kpick">
              <button type="button" class="kpick-btn" data-kpick-toggle aria-expanded="false" aria-haspopup="dialog">
                <span>Редкость</span>
                <span class="kpick-sum" data-kpick-sum>${packState.sort === "desc" ? "от редких" : "от простых"}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <div class="kpick-pop" role="dialog" aria-label="Редкость и порядок" hidden>
                <p class="kpick-lbl">Порядок</p>
                <div class="kpick-sort" role="group" aria-label="Порядок редкости">
                  <button type="button" data-ksort="asc" aria-pressed="${packState.sort !== "desc"}">От простых</button>
                  <button type="button" data-ksort="desc" aria-pressed="${packState.sort === "desc"}">От редких</button>
                </div>
                <p class="kpick-lbl">Показать</p>
                <div class="kpick-list">${rarRows}</div>
              </div>
            </div>
          </div>
          <div class="ka-grid" id="ka-grid" tabindex="-1"></div>
        </div>
      </div>
    `;
  }

  function setPackMode(mode) {
    if (!packState) return;
    packState.mode = mode;
    const kp = packSheetEl.querySelector("#kp");
    if (!kp) return;
    if (mode === "all" && !packState.built) {
      packState.built = true;
      const grid = packSheetEl.querySelector("#ka-grid");
      if (grid) {
        grid.innerHTML = packState.pool.map((w, i) => kpItemHtml(w, i, true)).join("") + '<div class="ka-empty" hidden>Под фильтр ничего не попало.</div>';
      }
    }
    kp.dataset.mode = mode;
    const cover = kp.querySelector(".kp-cover");
    const all = kp.querySelector(".kp-all");
    if (cover) cover.inert = mode === "all";
    if (all) all.inert = mode !== "all";
  }

  function syncPackPicker() {
    if (!packState) return;
    const { f, sort, hiddenRars } = packState;
    packSheetEl.querySelectorAll("[data-kf]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kf === f)));
    packSheetEl.querySelectorAll("[data-ksort]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ksort === sort)));
    const boxes = [...packSheetEl.querySelectorAll(".kpick-list [data-kr]")];
    const on = boxes.filter((b) => !hiddenRars.has(Number(b.dataset.kr))).length;
    const sum = packSheetEl.querySelector("[data-kpick-sum]");
    if (sum) {
      const order = sort === "desc" ? "от редких" : "от простых";
      sum.textContent = !boxes.length || on === boxes.length ? order : `${order} · ${on}`;
    }
  }

  function applyPackFilter() {
    if (!packState) return;
    const { f, hiddenRars, sort } = packState;
    const grid = packSheetEl.querySelector("#ka-grid");
    if (!grid) return;
    const items = [...grid.querySelectorAll(".kpi")];
    items.sort((a, b) => {
      const d = Number(a.dataset.r) - Number(b.dataset.r);
      if (d) return sort === "asc" ? d : -d;
      return Number(a.dataset.i) - Number(b.dataset.i);
    });
    const empty = grid.querySelector(".ka-empty");
    for (const el of items) grid.insertBefore(el, empty);
    let visCount = 0;
    for (const el of items) {
      const own = el.classList.contains("own");
      const ok = (f === "all" || (f === "own") === own) && !hiddenRars.has(Number(el.dataset.r));
      el.hidden = !ok;
      if (ok) visCount++;
    }
    if (empty) empty.hidden = visCount > 0;
    syncPackPicker();
  }

  function buyPackNode() {
    if (!packState) return;
    const { node, pool, odds } = packState;
    const st = nodeState(node);
    if (st === "locked") {
      showToast("Сначала откройте соседнюю точку");
      return;
    }
    if (sectorLevelOf(node.family) < requiredSectorLevel(node)) {
      const need = requiredSectorLevel(node);
      showToast(`Нужен уровень ${LEVEL_ROMAN[need]} сектора «${FAMILIES[node.family].name}»`);
      return;
    }

    const count = node.kind === "keystone" || node.kind === "cluster_pack" ? 5 : 3;
    const dropped = [];
    for (let i = 0; i < count; i++) {
      const lv = i === 0 ? rollRarityFromOdds(odds, node.rarity || 3) : rollRarityFromOdds(odds, 1);
      const card = pickCardFromPool(pool, lv);
      grantPainting(card.id);
      dropped.push({ card, flipped: false });
    }

    const wasDone = state.completed.has(node.id);
    state.completed.add(node.id);
    state.planned.delete(node.id);

    closePackSheet();
    revealState = {
      node,
      cards: dropped,
      isDivine: false,
      eyebrow: `${node.kind === "keystone" ? "ПЕЧАТЬ" : node.kind === "cluster_pack" ? "СОКРОВИЩНИЦА" : "АЛЬБОМ"} · ${FAMILIES[node.family].name.toUpperCase()}`,
      title: node.name,
    };
    renderModal();
    if (!wasDone) onCompleteNode(node);
    else onStateChange();
  }

  /* ---------- Сцена раскрытия награды (#chestModal) ---------- */
  function renderModal() {
    if (!revealState) {
      modalEl.hidden = true;
      modalEl.innerHTML = "";
      return;
    }
    const { node, cards, isDivine, eyebrow, title } = revealState;
    const fam = FAMILIES[node.family];
    const allFlipped = cards.every((c) => c.flipped);
    const cardsHtml = cards.map((entry, idx) => {
      const { card, flipped } = entry;
      const rar = RARITIES[card.rarity] || RARITIES[1];
      const asps = card.aspects
        .map((a) => `<span class="ch-rev-asp">${glyphSvg(a, 12)}${esc(ASPECTS[a]?.name || a)}</span>`)
        .join("");
      return `
        <div class="ch-rev-item">
          <button type="button" class="pcard${flipped ? " is-flipped" : ""}" data-ch-flip="${idx}" style="--rarity:${rar.ink}">
            <span class="pcard-inner">
              <span class="pcard-face pcard-back"><img src="${CARD_BACK_URL}" alt="Рубашка карты"></span>
              <span class="pcard-face pcard-front">
                <img src="${esc(card.img)}" alt="${esc(card.title)}">
                <span class="pcard-cap">
                  <b>${esc(card.title)}</b>
                  <small>${esc(rar.rank)} · ${esc(rar.ru)}</small>
                </span>
              </span>
            </span>
          </button>
          ${flipped ? `<div class="ch-rev-asps">${asps}</div>` : ""}
        </div>
      `;
    }).join("");

    modalEl.hidden = false;
    modalEl.innerHTML = `
      <div class="ch-backdrop" data-ch-close="1"></div>
      <div class="ch-dialog ch-reveal-dlg${cards.length > 1 ? " is-multi" : ""}${isDivine ? " is-divine" : ""}" style="--fc:${fam.color}">
        <button type="button" class="ch-x" data-ch-close="1" aria-label="Закрыть">×</button>
        <div class="ch-eyebrow">${esc(eyebrow)}</div>
        <h3 class="ch-title">${esc(title)}</h3>
        <div class="ch-rev-stage${cards.length > 1 ? " is-pack" : ""}">${cardsHtml}</div>
        ${!allFlipped ? `<p class="ch-rev-hint">Нажмите на карту, чтобы раскрыть награду</p>` : ""}
        <div class="ch-rev-acts">
          ${!allFlipped ? `<button type="button" class="ch-btn primary" data-ch-flip-all="1">${cards.length > 1 ? "Раскрыть все" : "Раскрыть карту"}</button>` : ""}
          <button type="button" class="ch-btn${allFlipped ? " primary" : ""}" data-ch-close="1">${allFlipped ? "В коллекцию" : "Закрыть"}</button>
        </div>
      </div>
    `;
  }

  /* ---------- Действия над сундуком в правой панели ---------- */
  function buyChest(node) {
    if (state.active.length >= MAX_ACTIVE) {
      showToast(`Все ${MAX_ACTIVE} ячейки заняты — откройте сундук`);
      return false;
    }
    if (nodeState(node) !== "avail") return false;
    if (sectorLevelOf(node.family) < requiredSectorLevel(node)) {
      const need = requiredSectorLevel(node);
      showToast(`Нужен уровень ${LEVEL_ROMAN[need]} сектора «${FAMILIES[node.family].name}»`);
      return false;
    }
    state.active.push({ nodeId: node.id, slots: Array(node.slots.length).fill(null) });
    activeSlot = null;
    renderInspector();
    onStateChange();
    showToast(node.kind === "small"
      ? `Ларец «${node.name}» открыт — заполните ячейки`
      : `Точка «${node.name}» открыта — заполните ячейки`);
    return true;
  }

  function autoFill(ch) {
    const node = byId[ch.nodeId];
    const reserved = reservedCounts();
    let changed = false;
    const cards = getOwnedCards();
    for (let i = 0; i < node.slots.length; i++) {
      if (ch.slots[i]) continue;
      const cond = node.slots[i];
      const match = cards
        .filter((c) => !cardFitReason(c, cond, reserved))
        .sort((a, b) => a.rarity - b.rarity)[0];
      if (match) {
        ch.slots[i] = match.id;
        reserved.set(match.id, (reserved.get(match.id) || 0) + 1);
        changed = true;
      }
    }
    if (!changed) showToast("Подходящих свободных карт нет");
    activeSlot = null;
    renderInspector();
    onStateChange();
  }

  function openChestNow() {
    if (!selectedNodeId) return;
    const idx = state.active.findIndex((a) => a.nodeId === selectedNodeId);
    if (idx < 0) return;
    const ch = state.active[idx];
    const node = byId[ch.nodeId];
    if (ch.slots.some((s) => !s)) return;

    consumePaintings(ch.slots);

    const rewardCard = createRewardCard(node);
    grantPainting(rewardCard.id);

    state.active.splice(idx, 1);
    state.completed.add(node.id);
    state.planned.delete(node.id);
    activeSlot = null;
    selectedNodeId = null;

    revealState = {
      node,
      cards: [{ card: rewardCard, flipped: false }],
      isDivine: false,
      eyebrow: `НАГРАДА ЛАРЦА · ${FAMILIES[node.family].name.toUpperCase()}`,
      title: node.name,
    };
    renderInspector();
    renderModal();
    onCompleteNode(node, rewardCard);
  }

  function showDivineReveal(area, coreNode) {
    const divineCard = createRewardCard(coreNode);
    grantPainting(divineCard.id);
    revealState = {
      node: coreNode,
      cards: [{ card: divineCard, flipped: false }],
      isDivine: true,
      eyebrow: "БОЖЕСТВЕННАЯ КАРТА ОБЛАСТИ",
      title: coreNode.name,
    };
    renderModal();
    showToast(`Область «${area.name}» завершена · Божественная карта!`);
  }

  function selectNode(nodeId) {
    closePackSheet();
    if (selectedNodeId !== nodeId) {
      selectedNodeId = nodeId;
      activeSlot = null;
      inspEl.scrollTop = 0;
    }
    renderInspector();
  }

  function closeInspector() {
    selectedNodeId = null;
    activeSlot = null;
    renderInspector();
  }

  function closeAll() {
    closeInspector();
    closePackSheet();
    revealState = null;
    renderModal();
  }

  /* ---------- События правой панели ---------- */
  inspEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  inspEl.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
  inspEl.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ch-panel-close]")) { closeInspector(); return; }

    const jumpBtn = t.closest("[data-ch-jump]");
    if (jumpBtn) { selectNode(jumpBtn.dataset.chJump); return; }

    const buyBtn = t.closest("[data-ch-buy]");
    if (buyBtn) {
      const n = byId[buyBtn.dataset.chBuy];
      if (n) buyChest(n);
      return;
    }

    const rewardBtn = t.closest("[data-ch-reward]");
    if (rewardBtn?.dataset.chReward) {
      openPainting(rewardBtn.dataset.chReward);
      return;
    }

    const ch = selectedNodeId ? activeFor(selectedNodeId) : null;
    if (!ch) return;

    const unslot = t.closest("[data-ch-unslot]");
    if (unslot) {
      ch.slots[Number(unslot.dataset.chUnslot)] = null;
      if (activeSlot === Number(unslot.dataset.chUnslot)) activeSlot = null;
      renderInspector();
      onStateChange();
      return;
    }

    const slotBtn = t.closest("[data-ch-slot]");
    if (slotBtn) {
      const idx = Number(slotBtn.dataset.chSlot);
      activeSlot = activeSlot === idx ? null : idx;
      renderPopover();
      renderInspector();
      return;
    }

    if (t.closest("[data-ch-auto]")) { autoFill(ch); return; }
    if (t.closest("[data-ch-open]")) { openChestNow(); return; }
  });

  /* ---------- События поповера выбора карт ---------- */
  popoverEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  popoverEl.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });
  popoverEl.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-ch-rar]");
    if (!sel) return;
    pickerRar = sel.value;
    renderPopover();
  });
  popoverEl.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ch-picker-close]")) {
      activeSlot = null;
      renderInspector();
      return;
    }
    const segBtn = t.closest("[data-ch-seg]");
    if (segBtn) { pickerSeg = segBtn.dataset.chSeg; renderPopover(); return; }
    const sortBtn = t.closest("[data-ch-sort]");
    if (sortBtn) { pickerSort = sortBtn.dataset.chSort; renderPopover(); return; }
    const pickBtn = t.closest("[data-ch-pick]");
    if (pickBtn && selectedNodeId && activeSlot != null) {
      const ch = activeFor(selectedNodeId);
      if (ch) {
        ch.slots[activeSlot] = pickBtn.dataset.chPick;
        activeSlot = null;
        renderInspector();
        onStateChange();
      }
    }
  });

  /* ---------- События модалки пака узла (.ksheet.kpack) ---------- */
  packSheetEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  packSheetEl.addEventListener("change", (e) => {
    const box = e.target.closest("[data-kr]");
    if (!box || !packState) return;
    const lv = Number(box.dataset.kr);
    if (box.checked) packState.hiddenRars.delete(lv);
    else packState.hiddenRars.add(lv);
    applyPackFilter();
  });

  packSheetEl.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-pclose]")) { closePackSheet(); return; }
    const packCard = t.closest("[data-kp-card]");
    if (packCard?.dataset.kpCard && !packCard.closest(".k-bot")) { openPainting(packCard.dataset.kpCard); return; }
    if (t.closest("[data-kpick-toggle]")) {
      const pop = packSheetEl.querySelector(".kpick-pop");
      const btn = packSheetEl.querySelector("[data-kpick-toggle]");
      if (pop && btn) {
        pop.hidden = !pop.hidden;
        btn.setAttribute("aria-expanded", String(!pop.hidden));
      }
      return;
    }
    const ks = t.closest("[data-ksort]");
    if (ks && packState) {
      packState.sort = ks.dataset.ksort;
      applyPackFilter();
      return;
    }
    if (!t.closest(".kpick")) {
      const pop = packSheetEl.querySelector(".kpick-pop");
      const btn = packSheetEl.querySelector("[data-kpick-toggle]");
      if (pop && !pop.hidden) {
        pop.hidden = true;
        if (btn) btn.setAttribute("aria-expanded", "false");
      }
    }
    if (t.closest("[data-kx]")) { setPackMode("all"); return; }
    if (t.closest("[data-kback]")) { setPackMode("cover"); return; }
    const kf = t.closest("[data-kf]");
    if (kf && packState) { packState.f = kf.dataset.kf; applyPackFilter(); return; }
    if (t.closest("[data-kp-buy]")) { buyPackNode(); return; }
  });

  /* ---------- События сцены раскрытия (#chestModal) ---------- */
  modalEl.addEventListener("pointerdown", (e) => e.stopPropagation());
  modalEl.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-ch-close]")) {
      revealState = null;
      renderModal();
      return;
    }
    if (!revealState) return;
    if (t.closest("[data-ch-flip-all]")) {
      revealState.cards.forEach((c) => { c.flipped = true; });
      renderModal();
      return;
    }
    const cardBtn = t.closest("[data-ch-flip]");
    if (cardBtn) {
      const idx = Number(cardBtn.dataset.chFlip);
      if (revealState.cards[idx]) {
        revealState.cards[idx].flipped = !revealState.cards[idx].flipped;
        renderModal();
      }
    }
  });

  return {
    selectNode,
    openPackNode,
    closeInspector,
    closePackSheet,
    closeAll,
    showDivineReveal,
    renderAll: () => { renderInspector(); renderModal(); },
    getSelectedId: () => selectedNodeId,
    isAnyOverlayOpen: () => !modalEl.hidden || !packSheetEl.hidden || !popoverEl.hidden || !inspEl.hidden,
    handleEscape: () => {
      if (!modalEl.hidden) { revealState = null; renderModal(); return true; }
      if (!packSheetEl.hidden) { closePackSheet(); return true; }
      if (!popoverEl.hidden) { activeSlot = null; renderInspector(); return true; }
      if (!inspEl.hidden) { closeInspector(); return true; }
      return false;
    },
  };
}
