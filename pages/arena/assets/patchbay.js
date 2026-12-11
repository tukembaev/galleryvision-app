// Patchbay: коммутационная панель для упражнения «Сопоставление» (вкладка «Тренировка»).
// Перенос компонента ImportPatchbay (React/TSX) на чистые HTML/JS/CSS без библиотек.
// Слева — элементы (картины / художники), справа — варианты ответа; кабель соединяет пару.
// Сохранено из оригинала: SVG-кабели с провисанием, сплошной кабель и штриховой «предпросмотр» с клавиатуры,
// перетаскивание указателем (порог DRAG_SLOP, тап — «зажать кабель»), клавиатура (Enter — взять, стрелки — выбрать, Enter — соединить,
// Esc — отпустить, Delete — отсоединить), фиксированная высота строк (геометрия — арифметика строк), сводка и кнопка подтверждения.
// Убрано: распознавание типа значений, оценка соответствия и автосопоставление правильных ответов (это викторина).
// Правильных ответов в DOM нет; в режиме ?dev=1 (core/dev.js) появляются data-answer и кнопка «Авто · dev».
import { isDev } from "../../../assets/js/core/dev.js";

const ROW_GAP = 8, CABLE_UNITS = 100, DRAG_SLOP = 5, STAGGER_MS = 55;
const rowCenter = (i, rh) => i * (rh + ROW_GAP) + rh / 2;
// Висящий кабель: оба конца горизонтальны, середина провисает.
const cablePath = (y0, y1, droop) => "M 0 " + y0 + " C 42 " + (y0 + droop).toFixed(2) + ", 58 " + (y1 + droop).toFixed(2) + ", " + CABLE_UNITS + " " + y1;
// Кабель в руке: воткнут в гнездо, свободный конец идёт за указателем.
const looseCable = (y0, x, y, droop) => "M 0 " + y0 + " C 50 " + (y0 + droop).toFixed(2) + ", " + (x - 20).toFixed(2) + " " + y.toFixed(2) + ", " + x.toFixed(2) + " " + y.toFixed(2);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const NS = "http://www.w3.org/2000/svg";
let seq = 0;

/*
 * createPatchbay(root, o)
 *  o.columns  [{ id, html, label }]           — левые гнёзда
 *  o.fields   [{ id, html, label }]           — правые гнёзда (ответы)
 *  o.check(columnId, fieldId) -> boolean      — проверка пары (ответы хранит вызывающий код, в DOM их нет)
 *  o.correctLabel(columnId) -> string         — подпись верного ответа (показывается только после проверки)
 *  o.correctField(columnId) -> fieldId        — нужен только для dev-режима
 *  o.onChecked({ ok, total, wrong })          — после подтверждения
 *  o.badge, o.title, o.sub, o.leftTitle, o.rightTitle, o.rowHeight, o.gutterWidth, o.sag, o.confirmLabel, o.againLabel
 */
export function createPatchbay(root, o) {
  const uid = "pb" + ++seq, dev = isDev();
  const cols = o.columns, flds = o.fields, N = cols.length;
  const rowHeight = o.rowHeight || 64, gutterWidth = o.gutterWidth || 96, droop = gutterWidth * (o.sag == null ? 0.18 : o.sag);
  const confirmLabel = o.confirmLabel || "Проверить", againLabel = o.againLabel || "Ещё раз";
  const colIdx = new Map(cols.map((c, i) => [c.id, i])), fldIdx = new Map(flds.map((f, i) => [f.id, i]));
  const boardH = Math.max(cols.length, flds.length) * (rowHeight + ROW_GAP) - ROW_GAP || rowHeight;

  let mapping = {};            // { fieldId: columnId } — один кабель на гнездо
  let held = null;             // { columnId, pointer }
  let candidate = null;        // индекс поля под кабелем
  let activeColumn = 0, activeField = 0, message = "";
  let verdict = null;          // после проверки: { fieldId: boolean }
  let loosePoint = null, gutterRect = null, pressAt = null, moved = false, winBound = false, gone = false;
  const drawing = new Set(), pending = new Set(), timers = [];

  root.innerHTML =
    '<div class="pb" data-slot="patchbay" style="--pb-g:' + gutterWidth + 'px;--pb-rh:' + rowHeight + 'px">' +
    '<div class="pb-top"><div class="pb-file"><span class="pb-badge" aria-hidden="true">' + esc(o.badge || N + "×" + N) + '</span><span class="pb-ft"><span class="pb-name">' + esc(o.title || "") + '</span><span class="pb-sub">' + esc(o.sub || "") + "</span></span></div>" +
    '<div class="pb-tools"><button type="button" class="pb-pill" data-pb="reset"><svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 4.5h3.5a3 3 0 0 1 3 3v1a3 3 0 0 0 3 3H14"/><path d="M11.5 9 14 11.5 11.5 14"/></svg>Сбросить</button>' +
    (dev ? '<button type="button" class="pb-pill dev" data-pb="auto">Авто · dev</button>' : "") + "</div></div>" +
    '<div class="pb-bd"><div class="pb-heads"><span>' + esc(o.leftTitle || "") + '</span><span class="pb-gsp" aria-hidden="true"></span><span>' + esc(o.rightTitle || "") + "</span></div>" +
    '<div class="pb-board" data-pb="board">' +
    '<ul class="pb-list" aria-label="' + esc(o.leftTitle || "Элементы") + '">' + cols.map((c, i) =>
      '<li style="height:' + rowHeight + 'px"><button type="button" class="pb-jack pb-c" data-slot="column-jack" data-i="' + i + '" style="touch-action:pan-y"><span class="pb-body" aria-hidden="true"><span class="pb-main">' + c.html + '</span><span class="pb-note" hidden></span></span><span class="pb-plug" aria-hidden="true"><i></i></span><span class="sr-only"></span></button></li>').join("") + "</ul>" +
    '<svg class="pb-gutter" aria-hidden="true" height="' + boardH + '" viewBox="0 0 ' + CABLE_UNITS + " " + boardH + '" preserveAspectRatio="none"></svg>' +
    '<ul class="pb-list" aria-label="' + esc(o.rightTitle || "Ответы") + '">' + flds.map((f, i) =>
      '<li style="height:' + rowHeight + 'px"><button type="button" class="pb-jack pb-f" data-slot="field-jack" data-i="' + i + '"><span class="pb-plug" aria-hidden="true"><i></i></span><span class="pb-body" aria-hidden="true"><span class="pb-main">' + f.html + '</span><span class="pb-note"></span></span><span class="pb-flag" aria-hidden="true" hidden></span><span class="sr-only"></span></button></li>').join("") + "</ul>" +
    "</div></div>" +
    '<div class="pb-bar"><p class="pb-verdict" id="' + uid + '-v"><b class="pb-count"></b><span class="pb-dot" aria-hidden="true">·</span><span class="pb-vt"></span></p><button type="button" class="pb-confirm" data-slot="confirm" aria-describedby="' + uid + '-v">' + esc(confirmLabel) + "</button></div>" +
    '<p class="sr-only pb-live" aria-live="polite"></p></div>';

  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const pb = $(".pb"), board = $("[data-pb=board]"), gutter = $(".pb-gutter"), live = $(".pb-live");
  const cJ = $$(".pb-c"), fJ = $$(".pb-f"), confirmBtn = $(".pb-confirm"), resetBtn = $("[data-pb=reset]");
  gutter.style.height = boardH + "px";
  // dev: правильный столбец-гнездо в атрибуте (в обычном режиме атрибута нет вообще)
  if (dev && o.correctField) {
    for (const c of cols) { const fid = o.correctField(c.id); const j = fldIdx.get(fid); if (j !== undefined) fJ[j].setAttribute("data-answer", c.id); }
  }
  const looseEl = document.createElementNS(NS, "path");
  looseEl.setAttribute("fill", "none"); looseEl.setAttribute("stroke-linecap", "round"); looseEl.setAttribute("vector-effect", "non-scaling-stroke"); looseEl.setAttribute("stroke-width", "2.4"); looseEl.setAttribute("class", "pb-loose");

  const colName = (id) => (cols[colIdx.get(id)] || {}).label || "элемент";
  const fldName = (id) => (flds[fldIdx.get(id)] || {}).label || "ответ";
  const colToField = () => { const m = new Map(); for (const [f, c] of Object.entries(mapping)) if (c) m.set(c, f); return m; };
  const patched = () => Object.values(mapping).filter(Boolean).length;
  const say = (t) => { message = t; live.textContent = t; };

  /* ---------------------------- отрисовка ---------------------------- */
  function update() {
    const c2f = colToField(), isDone = verdict !== null;
    cJ.forEach((b, i) => {
      const c = cols[i], f = c2f.get(c.id), isHeld = !!held && held.columnId === c.id;
      const res = f && verdict ? verdict[f] : undefined;
      b.classList.toggle("is-patched", !!f); b.classList.toggle("is-held", isHeld);
      b.classList.toggle("is-ok", res === true); b.classList.toggle("is-bad", res === false);
      b.disabled = false; b.tabIndex = i === Math.min(activeColumn, N - 1) ? 0 : -1;
      b.toggleAttribute("data-patched", !!f);
      const note = b.querySelector(".pb-note");
      if (res === false && o.correctLabel) { note.hidden = false; note.textContent = "Верно: " + o.correctLabel(c.id); } else { note.hidden = true; note.textContent = ""; }
      b.querySelector(".sr-only").textContent = "Элемент " + c.label + ", " + (i + 1) + " из " + N + ". " +
        (f ? "Соединён с «" + fldName(f) + "»." + (isDone ? (res ? " Верно." : " Неверно. Правильный ответ: " + (o.correctLabel ? o.correctLabel(c.id) : "") + ".") : " Enter — перенести кабель, Delete — отсоединить.") : "Не соединён. Enter — взять кабель.");
    });
    fJ.forEach((b, i) => {
      const f = flds[i], cid = mapping[f.id], isCand = held !== null && candidate === i, res = verdict ? verdict[f.id] : undefined;
      b.classList.toggle("is-patched", !!cid); b.classList.toggle("is-cand", isCand);
      b.classList.toggle("is-ok", res === true); b.classList.toggle("is-bad", res === false);
      b.tabIndex = i === Math.min(activeField, flds.length - 1) ? 0 : -1;
      b.toggleAttribute("data-patched", !!cid);
      b.querySelector(".pb-note").textContent = cid ? "← " + colName(cid) : "пусто";
      const flag = b.querySelector(".pb-flag");
      if (res === undefined) flag.hidden = true; else { flag.hidden = false; flag.textContent = res ? "верно" : "неверно"; flag.className = "pb-flag " + (res ? "ok" : "bad"); }
      b.querySelector(".pb-plug i").classList.toggle("pb-seat", drawing.has(f.id));
      b.querySelector(".sr-only").textContent = f.label + ", ответ " + (i + 1) + " из " + flds.length + ". " +
        (cid ? "Соединён с «" + colName(cid) + "»." + (isDone ? "" : " Delete — отсоединить.") : held ? "Пусто. Enter — подключить сюда удерживаемый элемент." : "Пусто.");
    });
    drawCables();
    const n = patched();
    $(".pb-count").textContent = n + " из " + flds.length + " соединено";
    const vt = verdictText();
    const vtEl = $(".pb-vt"); vtEl.textContent = vt;
    const blocked = isDone || n < flds.length;
    confirmBtn.toggleAttribute("aria-disabled", blocked && !isDone); confirmBtn.classList.toggle("is-blocked", blocked && !isDone);
    if (isDone) { confirmBtn.textContent = againLabel; confirmBtn.setAttribute("data-again", ""); confirmBtn.classList.remove("is-blocked"); confirmBtn.removeAttribute("aria-disabled"); }
    resetBtn.disabled = isDone || n === 0;
    pb.classList.toggle("is-done", isDone);
  }
  function verdictText() {
    if (verdict) { const ok = Object.values(verdict).filter(Boolean).length; return "Верно: " + ok + " из " + flds.length + "."; }
    const left = flds.length - patched();
    return left > 0 ? "Осталось соединить: " + left + "." : "Всё соединено — можно проверять.";
  }
  function drawCables() {
    [...gutter.querySelectorAll(".pb-cable")].forEach((p) => p.remove());
    flds.forEach((f, fi) => {
      const cid = mapping[f.id]; if (!cid) return; const ci = colIdx.get(cid); if (ci === undefined) return;
      const res = verdict ? verdict[f.id] : undefined, p = document.createElementNS(NS, "path");
      p.setAttribute("d", cablePath(rowCenter(ci, rowHeight), rowCenter(fi, rowHeight), droop)); p.setAttribute("fill", "none"); p.setAttribute("stroke-linecap", "round"); p.setAttribute("vector-effect", "non-scaling-stroke");
      p.setAttribute("data-slot", "cable");
      const lit = held && held.columnId === cid; p.setAttribute("stroke-width", lit ? "2.4" : "1.75");
      let cls = "pb-cable" + (res === true ? " ok" : res === false ? " bad" : "");
      if (res !== false) { p.setAttribute("pathLength", "1"); p.setAttribute("stroke-dasharray", "1"); if (drawing.has(f.id) && res === undefined) cls += " pb-draw"; }
      else p.setAttribute("stroke-dasharray", "5 4");
      p.setAttribute("class", cls); p.style.opacity = pending.has(f.id) ? "0" : "1";
      gutter.insertBefore(p, looseEl.parentNode ? looseEl : null);
    });
    if (held) {
      const from = rowCenter(colIdx.get(held.columnId) || 0, rowHeight);
      const d = candidate !== null && !held.pointer ? cablePath(from, rowCenter(candidate, rowHeight), droop)
        : loosePoint ? looseCable(from, loosePoint.x, loosePoint.y, droop) : cablePath(from, from, droop);
      looseEl.setAttribute("d", d);
      // предпросмотр с клавиатуры — штрихом: это предложение, а не соединение
      if (held.pointer) looseEl.removeAttribute("stroke-dasharray"); else looseEl.setAttribute("stroke-dasharray", "5 4");
      if (!looseEl.parentNode) gutter.appendChild(looseEl);
    } else if (looseEl.parentNode) looseEl.remove();
  }

  /* ----------------------------- действия ---------------------------- */
  function flash(ids) { // кабель «прорисовывается» (оформление; видимость кабеля от таймеров не зависит)
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ids.forEach((id) => { drawing.add(id); timers.push(setTimeout(() => { drawing.delete(id); if (!gone) update(); }, 320)); });
  }
  function patch(columnId, fieldId) {
    const next = {};
    for (const [f, c] of Object.entries(mapping)) if (c && c !== columnId) next[f] = c; // один кабель на гнездо
    next[fieldId] = columnId; mapping = next;
    flash([fieldId]); say("Соединено: " + colName(columnId) + " → " + fldName(fieldId) + ".");
  }
  function unpatch(fieldId) {
    if (!mapping[fieldId]) return;
    const next = {}; for (const [f, c] of Object.entries(mapping)) if (c && f !== fieldId) next[f] = c; mapping = next;
    say("Отсоединено: " + fldName(fieldId) + "."); update();
  }
  function reset() { if (verdict || !patched()) return; mapping = {}; say("Все кабели сняты."); update(); }
  function pickUp(columnId, pointer, e) {
    gutterRect = gutter.getBoundingClientRect();
    const already = colToField().get(columnId);
    held = { columnId, pointer }; candidate = already ? fldIdx.get(already) : null;
    say(pointer ? "Взят «" + colName(columnId) + "». Отпустите на ответе." : "Взят «" + colName(columnId) + "». Стрелки выбирают ответ, Enter соединяет, Escape отпускает.");
    if (e) pointTo(e.clientX, e.clientY, true);
    update();
  }
  function cancelHold() { held = null; candidate = null; loosePoint = null; say("Отменено."); update(); }
  function doCheck() {
    const res = {}; let ok = 0; const wrong = [];
    for (const f of flds) { const cid = mapping[f.id]; const good = !!cid && !!o.check(cid, f.id); res[f.id] = good; if (good) ok++; else wrong.push(cid); }
    verdict = res; held = null; candidate = null; say("Проверено: верно " + ok + " из " + flds.length + ".");
    update(); if (o.onChecked) o.onChecked({ ok, total: flds.length, wrong });
  }
  function autoDev() { // только ?dev=1
    if (!dev || verdict || !o.correctField) return;
    mapping = {}; const ids = [];
    cols.forEach((c) => { const f = o.correctField(c.id); if (f) { mapping[f] = c.id; ids.push(f); } });
    ids.forEach((id, i) => { pending.add(id); timers.push(setTimeout(() => { pending.delete(id); drawing.add(id); update(); timers.push(setTimeout(() => { drawing.delete(id); if (!gone) update(); }, 320)); }, i * STAGGER_MS)); });
    say("dev: все пары соединены."); update();
  }

  /* ------------------------------ указатель ------------------------------ */
  function pointTo(cx, cy, noUpdate) {
    const r = gutterRect; if (!r || r.width === 0) return;
    const x = ((cx - r.left) / r.width) * CABLE_UNITS, y = cy - r.top; loosePoint = { x, y };
    if (held) looseEl.setAttribute("d", looseCable(rowCenter(colIdx.get(held.columnId) || 0, rowHeight), x, y, droop));
    // над каким полем указатель: арифметика на общем верхнем крае, без hit-test
    const armed = x > CABLE_UNITS * 0.3, index = Math.floor(y / (rowHeight + ROW_GAP)), within = y - index * (rowHeight + ROW_GAP) <= rowHeight;
    const next = armed && within && index >= 0 && index < flds.length ? index : null;
    if (next !== candidate) { candidate = next; if (!noUpdate) update(); }
  }
  const onMove = (e) => {
    if (gone) return; if (pressAt && Math.hypot(e.clientX - pressAt.x, e.clientY - pressAt.y) > DRAG_SLOP) moved = true;
    if (held && held.pointer) pointTo(e.clientX, e.clientY);
  };
  const onUp = () => {
    unbindWin(); if (gone || !held || !held.pointer) return;
    if (!moved) { // тап, а не перетаскивание: «зажать» кабель, следующий тап по полю подключит его
      held = { columnId: held.columnId, pointer: false }; loosePoint = null;
      say("Кабель у «" + colName(held.columnId) + "». Нажмите на ответ, чтобы соединить, или Escape."); return update();
    }
    const target = candidate !== null ? flds[candidate] : undefined;
    // отпустили в пустоту — кабель возвращается; отсоединять можно только явно
    if (target) patch(held.columnId, target.id); else say("Отпущено в пустоту. Ничего не изменилось.");
    held = null; candidate = null; loosePoint = null; update();
  };
  function bindWin() { if (winBound) return; winBound = true; window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onUp); }
  function unbindWin() { winBound = false; window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp); }

  cJ.forEach((b, i) => {
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || verdict) return;
      e.preventDefault(); b.focus(); pressAt = { x: e.clientX, y: e.clientY }; moved = false;
      pickUp(cols[i].id, true, e); bindWin();
    });
    b.addEventListener("focus", () => { activeColumn = i; cJ.forEach((x, k) => (x.tabIndex = k === i ? 0 : -1)); });
    b.addEventListener("keydown", (e) => colKey(e, i));
  });
  fJ.forEach((b, i) => {
    b.addEventListener("pointerenter", () => { if (held && held.pointer && candidate !== i) { candidate = i; update(); } });
    b.addEventListener("focus", () => { activeField = i; fJ.forEach((x, k) => (x.tabIndex = k === i ? 0 : -1)); });
    b.addEventListener("keydown", (e) => fieldKey(e, i));
    b.addEventListener("click", () => { if (verdict) return; fieldActivate(flds[i].id); });
  });
  board.addEventListener("focusout", (e) => { if (held && !held.pointer && !board.contains(e.relatedTarget)) cancelHold(); });

  /* ------------------------------ клавиатура ------------------------------ */
  const focusCol = (i) => { const n = Math.max(0, Math.min(N - 1, i)); activeColumn = n; cJ[n].focus(); };
  const focusFld = (i) => { const n = Math.max(0, Math.min(flds.length - 1, i)); activeField = n; fJ[n].focus(); };
  function colKey(e, i) {
    if (verdict) return; const columnId = cols[i].id, step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step) { e.preventDefault(); if (held) { const n = Math.max(0, Math.min(flds.length - 1, (candidate === null ? -1 : candidate) + step)); candidate = n; say(fldName(flds[n].id) + " — Enter, чтобы соединить."); update(); } else focusCol(i + step); return; }
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); focusCol(e.key === "Home" ? 0 : N - 1); return; }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!held) pickUp(columnId, false);
      else if (candidate !== null && flds[candidate]) { patch(held.columnId, flds[candidate].id); held = null; candidate = null; update(); }
      else { say("Сначала выберите ответ стрелками."); }
      return;
    }
    if (e.key === "Escape" && held) { e.preventDefault(); cancelHold(); return; }
    if (e.key === "Delete" || e.key === "Backspace") { const f = colToField().get(columnId); if (f) { e.preventDefault(); unpatch(f); } }
  }
  function fieldKey(e, i) {
    if (verdict) return; const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step) { e.preventDefault(); focusFld(i + step); return; }
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); focusFld(e.key === "Home" ? 0 : flds.length - 1); return; }
    if (e.key === "Escape" && held) { e.preventDefault(); cancelHold(); return; }
    if ((e.key === "Delete" || e.key === "Backspace") && mapping[flds[i].id]) { e.preventDefault(); unpatch(flds[i].id); }
  }
  function fieldActivate(fieldId) {
    if (held) { patch(held.columnId, fieldId); held = null; candidate = null; update(); return; }
    // обычный клик никогда не отсоединяет: берём кабель в руку (отсоединение — Delete/Backspace)
    const cid = mapping[fieldId]; if (cid) pickUp(cid, false);
  }

  // stopPropagation: после проверки кнопка получает data-again; тот же клик не должен сразу запустить «Ещё раз» у вызывающего кода
  confirmBtn.addEventListener("click", (e) => { if (verdict) return; e.stopPropagation(); if (patched() < flds.length) { say(verdictText()); return; } doCheck(); });
  resetBtn.addEventListener("click", reset);
  const autoBtn = $("[data-pb=auto]"); if (autoBtn) autoBtn.addEventListener("click", autoDev);

  update();
  return {
    getMapping: () => ({ ...mapping }),
    destroy() { gone = true; unbindWin(); timers.forEach(clearTimeout); root.innerHTML = ""; },
  };
}
