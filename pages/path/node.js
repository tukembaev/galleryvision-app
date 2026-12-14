// Урок / испытание: экраны по типу узла, квиз, движок испытаний с порогом прохождения.
import { SECTIONS, NODES, NBY, TYPES, PBY, ARTISTS, PERIODS } from "./assets/data.js";
import * as st from "./assets/store.js";
import { lesson, challenge } from "./assets/quiz.js";
import { isPass } from "../../assets/js/core/economy.js";
import { authorHref } from "../../assets/js/core/links.js";
import { mountHeader, mountDev, isDev, esc, tbadge, ICON, toast, confetti, img, plural, refreshStats } from "./assets/ui.js";

const $ = (s, r = document) => r.querySelector(s);
const picker = (n) => (n.type === "challenge" ? challenge(n).pids : lesson(n).pids);
const node = NBY[new URLSearchParams(location.search).get("id")];
mountHeader("node"); mountDev(picker);
const DEV = isDev();
const stage = $("#stage"), foot = $("#foot"), fb = $("#fb"), facts = $("#facts");
let steps = [], k = 0, sel = -1, checked = false, score = 0, mistakes = [], started = false, attempt = 0, data = null;
let outcome = null; // итог текущего прохода: finish() вызывается один раз, resultHTML() только рисует

function blockedView(title, text) {
  $("#lbar").hidden = true; foot.hidden = true;
  stage.innerHTML = '<div class="empty rise locked-view"><div class="ic">' + ICON.lock + '</div><h2>' + esc(title) + "</h2><p>" + esc(text) + '</p><a class="btn" href="index.html#current">' + ICON.path + "К карте пути</a></div>";
  window.__ready = true;
}

function init() {
  if (!node) return blockedView("Узел не найден", "Похоже, ссылка устарела. Вернитесь к карте и выберите узел.");
  if (st.status(node) === "locked") return blockedView("Этот узел пока закрыт", st.lockReason(node) || "Пройдите предыдущие узлы.");
  document.title = node.title + " · Постимпрессионизм · Heart Gallery";
  attempt = (st.S.attempts[node.id] || 0) + (st.S.done[node.id] ? st.S.done[node.id].count : 0);
  const t = TYPES[node.type]; document.body.style.setProperty("--c", t.color);
  $("#ltype").innerHTML = tbadge(node.type);
  if (node.type === "challenge") { data = challenge(node, attempt); steps = [{ k: "intro" }, ...data.tasks.map((q) => ({ k: "q", q })), { k: "result" }]; }
  else { data = lesson(node, attempt); steps = [{ k: "content" }, ...data.quiz.map((q) => ({ k: "q", q })), { k: "result" }]; }
  k = 0; score = 0; mistakes = []; outcome = null; render(true); window.__ready = true;
}

const sec = () => SECTIONS[node.si];
function headHTML(extra) { const s = sec();
  return '<header class="st-head"><p class="eyebrow">Раздел ' + s.n + " · " + esc(s.title) + " · узел " + (node.i + 1) + " из " + s.nodes.length + "</p>" +
    '<h1 class="serif">' + esc(node.title) + "</h1>" + (extra || "") + "</header>"; }
const cap = (p) => '<figcaption><b>' + esc(p.t) + "</b><span>" + esc(ARTISTS[p.a].name) + " · " + p.y + "</span></figcaption>";
const fig = (pid, side, cls) => { const p = PBY[pid]; return '<figure class="fig ' + (cls || "") + '"><div class="pic">' + img(pid, side) + "</div>" + cap(p) + "</figure>"; };
const initials = (n) => n.split(" ").map((w) => w[0]).join("").slice(0, 2);

function contentHTML() {
  const sc = data.screen;
  switch (sc.kind) {
    case "deep": { const p = PBY[sc.pid];
      return headHTML() + '<div class="deep"><figure class="deep-fig"><div class="pic zoom" id="zoom" style="aspect-ratio:auto">' + img(p.id, 720) + '<span class="lens" aria-hidden="true"></span></div>' + cap(p) + "</figure>" +
        '<div class="deep-txt"><dl class="facts-dl"><div><dt>Автор</dt><dd><a class="alink" href="' + authorHref(p.a) + '">' + esc(ARTISTS[p.a].name) + "</a></dd></div><div><dt>Год</dt><dd>" + p.y + "</dd></div><div><dt>Размер</dt><dd>" + p.size + "</dd></div><div><dt>Этап</dt><dd>" + esc(PERIODS[p.per] || p.mv) + "</dd></div></dl>" +
        '<p class="story serif">' + esc(p.story) + "</p>" + sc.parts.map(([h, t], i) => '<section class="part"><span class="mono">0' + (i + 1) + "</span><div><h3>" + h + "</h3><p>" + t + "</p></div></section>").join("") + "</div></div>"; }
    case "compare":
      return headHTML('<p class="lead">Посмотрите на работы рядом.</p>') + '<div class="cmp n' + sc.pids.length + '">' + sc.pids.map((pid) => fig(pid, 480)).join("") + "</div>" +
        '<div class="cmp-cols"><div class="cc"><p class="eyebrow">Общее</p><ul>' + sc.common.map((x) => "<li>" + esc(x) + "</li>").join("") + '</ul></div><div class="cc"><p class="eyebrow">Различия</p><ul>' + sc.diff.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul></div></div>";
    case "artist": { const a = ARTISTS[sc.artist];
      return headHTML() + '<div class="artist"><div class="av" aria-hidden="true">' + initials(a.name) + '</div><div><h2 class="serif"><a class="alink" href="' + authorHref(sc.artist) + '">' + esc(a.name) + '</a></h2><p class="mono dim">' + a.years + " · " + a.country + '</p><p class="bio">' + esc(a.bio) + "</p></div></div>" +
        '<p class="eyebrow strip-h">Ключевые работы</p><div class="strip" tabindex="0" aria-label="Ключевые работы">' + sc.pids.map((pid) => fig(pid, 360)).join("") + "</div>"; }
    case "history":
      return headHTML('<p class="lead">Коротко об эпохе — по годам.</p>') + '<ol class="tl">' + sc.events.map((e, i) => '<li style="animation-delay:' + i * 70 + 'ms"><span class="ty mono">' + e.y + '</span><span class="td" aria-hidden="true"></span><div class="tc">' + (e.pid ? '<div class="pic tthumb">' + img(e.pid, 160) + "</div>" : "") + "<div><b>" + esc(e.t) + "</b><span>" + esc(e.s) + "</span></div></div></li>").join("") + "</ol>";
    case "movement":
      return headHTML() + '<div class="traits">' + sc.traits.map(([h, t], i) => '<div class="trait" style="animation-delay:' + i * 60 + 'ms"><span class="mono">0' + (i + 1) + "</span><b>" + h + "</b><p>" + t + "</p></div>").join("") + "</div>" +
        '<p class="eyebrow strip-h">Представители</p><div class="reps">' + sc.artists.map((k) => '<a class="rep alink" href="' + authorHref(k) + '"><i>' + initials(ARTISTS[k].name) + "</i>" + esc(ARTISTS[k].name) + "</a>").join("") + "</div>" +
        '<div class="cmp n3 small">' + sc.pids.map((pid) => fig(pid, 360)).join("") + "</div>";
    default:
      return headHTML('<p class="lead">' + plural(sc.items.length, "работа", "работы", "работ") + " в подборке.</p>") + '<div class="coll">' + sc.items.map((it, i) => '<figure class="ci" style="animation-delay:' + i * 60 + 'ms"><div class="pic">' + img(it.pid, 400) + "</div>" + cap(PBY[it.pid]) + "<p>" + esc(it.note) + "</p></figure>").join("") + "</div>";
  }
}

function introHTML() { const fin = node.si === SECTIONS.length - 1;
  return headHTML() + '<div class="ch-intro"><div class="ch-trophy" aria-hidden="true">' + TYPES.challenge.icon + "</div>" +
    '<div class="ch-rules"><div><b class="mono">' + data.total + '</b><span>заданий</span></div><div><b class="mono">' + data.pass + '</b><span>для прохода</span></div><div><b class="mono">70%</b><span>порог</span></div></div>' +
    '<ul class="ch-kinds">' + ["Название", "Автор", "Найди работу", "Направление", "Аналитический / синтетический", "Фрагмент", "История", "Верное утверждение"].map((x) => "<li>" + x + "</li>").join("") + "</ul>" +
    '<p class="muted">' + (fin ? "Финальное испытание всего маршрута." : "Пройдите испытание, чтобы открыть следующий раздел.") + "</p></div>"; }

function qHTML(q) {
  const media = !q.media ? "" : q.media.type === "img" ? '<div class="q-media"><div class="pic">' + img(q.media.pid, 560, "Картина для вопроса") + "</div></div>"
    : q.media.type === "frag" ? '<div class="q-media frag"><div class="pic fragbox" role="img" aria-label="Фрагмент картины" style="background-image:url(' + img(q.media.pid, 900).match(/src="([^"]+)"/)[1] + ");background-position:" + q.media.x + "% " + q.media.y + '%"></div><span class="mono frag-tag">×4</span></div>'
    : '<blockquote class="q-quote serif">«' + esc(q.media.text) + "»</blockquote>";
  const opts = q.grid
    ? '<div class="opts grid n' + q.opts.length + '" role="radiogroup" aria-label="Варианты">' + q.opts.map((o, i) => '<button type="button" class="opt img" role="radio" aria-checked="false" data-i="' + i + '"' + (DEV && i === q.ans ? ' data-ok="1"' : "") + ' aria-label="Вариант ' + (i + 1) + '"><span class="pic">' + img(o.pid, 360, "Вариант " + (i + 1)) + '</span><span class="key mono">' + (i + 1) + '</span><span class="otitle">' + esc(o.label) + "</span></button>").join("") + "</div>"
    : '<div class="opts list" role="radiogroup" aria-label="Варианты">' + q.opts.map((o, i) => '<button type="button" class="opt" role="radio" aria-checked="false" data-i="' + i + '"' + (DEV && i === q.ans ? ' data-ok="1"' : "") + '><span class="key mono">' + (i + 1) + "</span><span>" + esc(o.label) + "</span></button>").join("") + "</div>";
  return '<div class="q ' + (q.media ? "has-media" : "no-media") + (q.grid ? " q-grid" : "") + '"><div class="q-head"><p class="eyebrow">' + esc(q.tag) + (node.type === "challenge" ? " · задание " + k + " из " + data.total : " · вопрос " + k + " из " + data.quiz.length) + '</p><h2 class="serif">' + esc(q.prompt) + "</h2></div>" + media + opts + "</div>";
}

// Итог прохода: порог проверяется всегда (ниже data.pass — не засчитано); узлы без порога/вопросов засчитываются.
// Награда начисляется один раз на проход (st.finishRun хранит защиту в state.pathProgress.lastRun).
function finish() {
  const run = node.id + ":" + attempt;
  if (outcome && outcome.run === run) return outcome;
  const ch = node.type === "challenge"; const total = ch ? data.total : data.quiz.length; const pass = isPass(data, score);
  const r0 = st.finishRun(node.id, run, { score, total, pids: data.pids }, pass);
  const res = r0 || { xp: 0, coins: 0, first: false, sectionDone: false, nextSection: null };
  if (r0 !== null) { refreshStats(); if (pass) sessionStorage.setItem("hg-just", JSON.stringify({ node: node.id, xp: res.xp, coins: res.coins, sectionDone: res.sectionDone, next: res.nextSection ? res.nextSection.id : null })); }
  outcome = { run, pass, res, total };
  return outcome;
}
function resultHTML() {
  const ch = node.type === "challenge"; const { pass, res, total } = outcome || finish();
  const pct = Math.round(score / total * 100); const r = 52, C = 2 * Math.PI * r;
  const nextNode = NODES[NODES.indexOf(node) + 1];
  const ring = '<div class="ring-big" style="--C:' + C + '"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + r + '" class="rb-bg"/><circle cx="60" cy="60" r="' + r + '" class="rb-fg" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" data-off="' + C * (1 - score / total) + '"/>' +
    (ch ? '<line class="rb-th" x1="60" y1="2" x2="60" y2="14" transform="rotate(' + data.pass / total * 360 + ' 60 60)"/>' : "") + '</svg><div class="rb-txt"><b class="serif">' + score + "/" + total + '</b><span class="mono">' + pct + "%</span></div></div>";
  const thumbs = data.pids.slice(0, 6).map((pid) => '<div class="pic rt">' + img(pid, 160) + "</div>").join("");
  const title = ch ? (pass ? (res.sectionDone && res.nextSection ? "Раздел " + res.nextSection.n + " открыт" : "Испытание пройдено") : "Почти получилось") : "Урок пройден";
  const sub = ch ? (pass ? "Порог " + data.pass + " из " + total + " — пройден." : "Нужно " + data.pass + " из " + total + ". Разберите ошибки и попробуйте снова.") : "Картины добавлены в коллекцию и в повторение.";
  const rew = pass ? '<div class="rewards"><span class="rw">' + ICON.xp + "+" + res.xp + ' опыта</span><span class="rw coins">' + ICON.coin + "+" + res.coins + " монет</span></div>" : "";
  const mis = !pass && mistakes.length ? '<div class="mist"><p class="eyebrow">Ошибки · ' + mistakes.length + '</p><ul>' + mistakes.slice(0, 4).map((q) => '<li><div class="pic">' + img(q.pid, 120) + "</div><span>" + esc(q.explain) + "</span></li>").join("") + "</ul>" + (mistakes.length > 4 ? '<p class="mono dim more">и ещё ' + (mistakes.length - 4) + "</p>" : "") + "</div>" : "";
  const nextBtn = pass && nextNode && st.status(nextNode) !== "locked" && !ch ? '<a class="btn lg ghost" href="node.html?id=' + nextNode.id + '">Дальше: ' + esc(nextNode.title.length > 26 ? nextNode.title.slice(0, 25) + "…" : nextNode.title) + "</a>" : "";
  const acts = pass ? '<a class="btn lg" href="index.html" id="to-map">' + ICON.path + "К карте пути</a>" + nextBtn
    : '<button class="btn lg" type="button" id="retry">' + ICON.review + 'Попробовать снова</button><a class="btn lg ghost" href="index.html">К карте пути</a>';
  setTimeout(() => { const fg = $(".rb-fg"); if (fg) fg.style.strokeDashoffset = fg.dataset.off; if (pass && ch) { const rb = $(".ring-big").getBoundingClientRect(); confetti(rb.left + rb.width / 2, rb.top + rb.height / 2, 150); } else if (pass) { const rb = $(".ring-big").getBoundingClientRect(); confetti(rb.left + rb.width / 2, rb.top + rb.height / 2, 60); } }, 120);
  return '<div class="result ' + (pass ? "ok" : "bad") + '">' + ring + '<p class="eyebrow">' + (ch ? "Испытание" : TYPES[node.type].label) + '</p><h1 class="serif">' + title + '</h1><p class="muted">' + sub + "</p>" + rew + (pass ? '<div class="rthumbs">' + thumbs + "</div>" : "") + '<div class="r-act">' + acts + "</div>" + mis + "</div>";
}

function setFoot(state) {
  const st0 = steps[k]; foot.className = "lfoot" + (state ? " " + state : "");
  if (st0.k === "result") { foot.hidden = true; return; } foot.hidden = false;
  if (st0.k === "content" || st0.k === "intro") { fb.innerHTML = '<span class="hint mono">' + (st0.k === "intro" ? "Готовы?" : "Изучите материал") + ' · <span class="kbd">Enter</span></span>'; facts.innerHTML = '<button class="btn lg" type="button" id="go">' + (st0.k === "intro" ? "Начать испытание" : "К вопросам") + ICON.arrow + "</button>"; return; }
  if (!checked) { fb.innerHTML = '<span class="hint mono">Выберите ответ · <span class="kbd">1</span>–<span class="kbd">' + st0.q.opts.length + "</span></span>"; facts.innerHTML = '<button class="btn lg" type="button" id="check"' + (sel < 0 ? " disabled" : "") + ">Проверить</button>"; return; }
  const ok = sel === st0.q.ans;
  fb.innerHTML = '<div class="verdict"><span class="vi">' + (ok ? ICON.check : ICON.close) + '</span><div><b>' + (ok ? ["Верно!", "Отлично!", "Точно!"][k % 3] : "Не совсем") + "</b><span>" + esc(st0.q.explain) + "</span></div></div>";
  facts.innerHTML = '<button class="btn lg ' + (ok ? "ok" : "bad") + '" type="button" id="next">Далее' + ICON.arrow + "</button>";
}

function render(first) {
  const s0 = steps[k]; checked = false; sel = -1;
  const total = steps.length - 1; const pct = Math.round(k / total * 100);
  $("#lprog i").style.transform = "scaleX(" + k / total + ")"; $("#lprog").setAttribute("aria-valuenow", pct);
  $("#lcount").textContent = node.type === "challenge" ? (s0.k === "q" ? "✓ " + score + " · " + k + "/" + data.total : data.total + " заданий") : k + "/" + total;
  if (s0.k === "result") finish();
  const html = s0.k === "content" ? contentHTML() : s0.k === "intro" ? introHTML() : s0.k === "q" ? qHTML(s0.q) : resultHTML();
  stage.classList.remove("enter"); void stage.offsetWidth;
  stage.innerHTML = '<div class="step st-' + s0.k + '">' + html + "</div>"; stage.classList.add("enter");
  setFoot(); if (!first) { scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" }); const h = stage.querySelector("h1,h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  if (s0.k === "content") bindZoom();
  if (s0.k === "result") { const rt = $("#retry"); if (rt) rt.addEventListener("click", () => { attempt++; init(); }); }
  started = s0.k !== "result" && k > 0;
}
if (DEV) window.__rerender = () => render(); // dev: перерисовать текущий шаг (проверка, что результат не начисляет повторно)

function choose(i) {
  if (checked) return; const s0 = steps[k]; if (s0.k !== "q" || i < 0 || i >= s0.q.opts.length) return; sel = i;
  stage.querySelectorAll(".opt").forEach((b, j) => { b.classList.toggle("on", j === i); b.setAttribute("aria-checked", j === i); }); setFoot();
}
function check() {
  const s0 = steps[k]; if (s0.k !== "q" || sel < 0 || checked) return; checked = true; const ok = sel === s0.q.ans;
  if (ok) score++; else mistakes.push(s0.q);
  stage.querySelectorAll(".opt").forEach((b, j) => { b.disabled = true; b.classList.toggle("right", j === s0.q.ans); b.classList.toggle("wrong", j === sel && !ok); });
  if (s0.q.media && s0.q.media.type === "frag") stage.querySelector(".fragbox").classList.add("reveal");
  if (node.type === "challenge") $("#lcount").textContent = "✓ " + score + " · " + k + "/" + data.total;
  setFoot(ok ? "is-ok" : "is-bad"); const n = $("#next"); if (n) n.focus();
}
function next() { if (k < steps.length - 1) { k++; render(); } }

document.addEventListener("click", (e) => {
  const o = e.target.closest(".opt"); if (o) return choose(+o.dataset.i);
  if (e.target.closest("#go") || e.target.closest("#next")) return next();
  if (e.target.closest("#check")) return check();
});
document.addEventListener("keydown", (e) => {
  if (!$("#exit-modal").hidden) { if (e.key === "Escape") closeExit(); return; }
  if (e.target.closest && e.target.closest("input,select,textarea,.dev")) return;
  const s0 = steps[k]; if (!s0) return;
  if (e.key === "Escape") { e.preventDefault(); askExit(); return; }
  if (s0.k === "q" && /^[1-9]$/.test(e.key)) { choose(+e.key - 1); return; }
  if (s0.k === "q" && (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowLeft") && document.activeElement && document.activeElement.classList.contains("opt")) {
    e.preventDefault(); const os = [...stage.querySelectorAll(".opt")]; const i = os.indexOf(document.activeElement); const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1; const t = os[(i + d + os.length) % os.length]; t.focus(); choose(os.indexOf(t)); return; }
  if (e.key === "Enter") { const a = document.activeElement; if (a && (a.tagName === "A" || (a.tagName === "BUTTON" && !a.classList.contains("opt")))) return; e.preventDefault();
    if (s0.k === "content" || s0.k === "intro") next(); else if (s0.k === "q") { if (!checked) check(); else next(); } }
});
// выход
const modal = $("#exit-modal"); let lastFocus = null;
function askExit() { if (!started) { location.href = "index.html"; return; } lastFocus = document.activeElement; modal.hidden = false; requestAnimationFrame(() => modal.classList.add("open")); $("#em-stay").focus(); }
function closeExit() { modal.classList.remove("open"); modal.hidden = true; if (lastFocus) lastFocus.focus(); }
$("#lx").addEventListener("click", (e) => { if (started) { e.preventDefault(); askExit(); } });
$("#em-stay").addEventListener("click", closeExit);
modal.addEventListener("click", (e) => { if (e.target === modal) closeExit(); });
modal.addEventListener("keydown", (e) => { if (e.key === "Tab") { const f = [$("#em-stay"), $("#em-exit")]; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + 2) % 2].focus(); } });

function bindZoom() {
  const z = $("#zoom"); if (!z || matchMedia("(hover: none)").matches) return; const lens = z.querySelector(".lens"); const src = z.querySelector("img").src;
  lens.style.backgroundImage = "url(" + src + ")";
  z.addEventListener("pointermove", (e) => { const r = z.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    lens.style.left = e.clientX - r.left + "px"; lens.style.top = e.clientY - r.top + "px"; lens.style.backgroundSize = r.width * 2.5 + "px " + r.height * 2.5 + "px"; lens.style.backgroundPosition = x * 100 + "% " + y * 100 + "%"; });
}
init();
