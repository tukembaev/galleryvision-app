// Режим «С друзьями»: друзья и сравнение, челленджи, рейтинг, лента. Сегменты внутри режима — вместо отдельной вкладки «Друзья» и таблицы лидеров с бывшей «Главной».
import * as D from "./data.js";
import { $, $$, ic, ava, secH, subTabs, toast, rw } from "./ui.js";
import { userName } from "../../../assets/js/core/state.js";
import { quickRun } from "./flows.js";
import { boardSection, initBoard } from "./extras.js";

const fById = (id) => D.FRIENDS.find((f) => f.id === id);
const KIND_IC = { path: "book", legend: "star", trial: "tower", record: "trophy" };
const SEGS = [["list", "Друзья"], ["challenges", "Челленджи"], ["board", "Рейтинг"], ["feed", "Лента"]];
const CHALS = [
  { id: "duel", t: "Дуэль знаний", d: "5 вопросов по картинам — друг отвечает на те же", n: 5, kinds: ["title", "author", "year"], rw: { coins: 30, xp: 40 } },
  { id: "authors", t: "Кто автор?", d: "7 вопросов о художниках: у кого точнее", n: 7, kinds: ["author"], rw: { coins: 25, xp: 35 } },
  { id: "styles", t: "Найди направление", d: "6 вопросов о стилях, эпохах и музеях", n: 6, kinds: ["movement", "museum"], rw: { coins: 25, xp: 35 } },
];
const incoming = () => D.FRIENDS.slice(0, 2).map((f, i) => ({ f, c: CHALS[i % CHALS.length], note: i ? "вчера" : "2 часа назад" }));

const row = (f, k) => `
<div class="fr ${f.online ? "on" : ""}" style="animation-delay:${k * 50}ms" data-f="${f.id}">
  ${ava(f, "md")}<div class="fr-n"><b>${f.name}</b><span>@${f.handle} · ${f.last}</span></div>
  <div class="fr-s"><span><b>${f.level}</b>уровень</span><span><b>${f.know[0]}%</b>знаний</span><span><b>${f.rating}</b>рейтинг</span></div>
  <div class="fr-a"><button class="btn sm" data-chal="${f.id}">${ic("swords", 12)} Вызвать</button><button class="btn ghost sm" data-cmp="${f.id}">Сравнить</button><a class="btn ghost sm" href="../profile/index.html">Профиль</a>
  ${f.open ? `<a class="btn ghost sm" href="../profile/index.html?tab=overview">Коллекция</a>` : `<button class="btn ghost sm" disabled title="Коллекция закрыта владельцем">${ic("lock", 11)} Коллекция</button>`}</div>
</div>`;

function compare(f) {
  const rows = D.CMP_AXES.map((a, i) => ({ a, me: D.CMP_ME[i], fr: f.know[i] })); const best = [...rows].sort((x, y) => y.me - y.fr - (x.me - x.fr))[0], worst = [...rows].sort((x, y) => x.me - x.fr - (y.me - y.fr))[0];
  return `<div class="cmp-h">${ava(f, "md")}<div><p class="eyebrow">Сравнение знаний</p><b>Вы и ${f.name}</b></div></div>
  <div class="cmp">${rows.map((r, i) => `<div class="cmp-r" style="animation-delay:${i * 70}ms"><div class="cmp-t"><b>${r.a}</b><span class="mono">${r.me} · ${r.fr}</span></div><div class="cmp-b"><span class="me" style="--w:${r.me}%"></span><span class="fo" style="--w:${r.fr}%;--c:${f.color}"></span></div></div>`).join("")}</div>
  <div class="cmp-l"><span><i class="me"></i>Вы</span><span><i style="background:${f.color}"></i>${f.name}</span></div>
  <p class="muted cmp-s">Вы сильнее в направлении «${best.a}», у ${f.name.split(" ")[0]} лучше «${worst.a}».</p>`;
}

async function sendChallenge(c, f) {
  const r = await quickRun({ title: c.t + " · " + f.name.split(" ")[0], sub: "Челлендж · результат получит " + f.name, n: c.n, kinds: c.kinds, rewards: c.rw, win: 0.5, again: false });
  if (r && r.hist && r.hist.length) toast("Результат отправлен: " + f.name + " получит вызов (" + r.correct + " из " + r.total + ")");
}

/* ---------- сегмент «Друзья» ---------- */
function listView(body, ctx, api) {
  const added = new Set();
  body.innerHTML = `
  <div class="two">
    <div class="col">
      <section class="sec first">${secH("Друзья", "Ваши <em>друзья</em>", D.FRIENDS.length + " друзей · " + D.FRIENDS.filter((f) => f.online).length + " в сети")}
        <div class="lb-top"><div class="stabs" id="fr-tabs"></div></div><div class="frs" id="frs"></div></section>
    </div>
    <aside class="col side">
      <section class="card cmpc" id="cmp"></section>
      <section class="card">
        <p class="eyebrow">Добавить друга</p>
        <div class="stabs" id="add-tabs"></div>
        <div id="add-body"></div>
        <p class="eyebrow rec-h">Рекомендации</p>
        <div class="recs">${D.FDIR.map((f) => `<div class="rec">${ava({ ...f, color: "#8c7b5a" }, "sm")}<div><b>${f.name}</b><span>${f.note}</span></div><button class="btn ghost sm" data-add="${f.id}">Добавить</button></div>`).join("")}</div>
      </section>
    </aside>
  </div>`;
  let filter = "all"; const drawList = () => { $("#frs").innerHTML = D.FRIENDS.filter((f) => filter === "all" || f.online).map(row).join(""); };
  subTabs($("#fr-tabs"), [["all", "Все"], ["on", "В сети"]], "all", (s) => { filter = s; drawList(); }); drawList();
  const drawCmp = (id) => { const c = $("#cmp"); c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap"); c.innerHTML = compare(fById(id)); };
  drawCmp(ctx.params.cmp && fById(ctx.params.cmp) ? ctx.params.cmp : "anna");
  const addBody = { name: `<div class="sbox">${ic("search", 14)}<input id="add-in" placeholder="Имя или никнейм…" autocomplete="off"></div><div class="found" id="found"></div>`, id: `<div class="sbox">${ic("user", 14)}<input id="add-id" placeholder="ID, например HG-48213" autocomplete="off"></div><button class="btn sm" id="add-id-go">Найти</button><div class="found" id="found"></div>`, link: `<div class="linkbox"><input readonly value="https://heart-gallery.example/invite/${userName()}-7f3k"><button class="btn sm" id="copy">${ic("copy", 12)} Копировать</button></div><p class="muted">Ссылка действует 7 дней. Друг сразу попадёт в ваш список.</p>` };
  const drawAdd = (s) => { $("#add-body").innerHTML = addBody[s]; const fo = $("#found"); const show = (q) => { const r = D.FDIR.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()) || f.handle.includes(q.toLowerCase())); fo.innerHTML = q ? (r.length ? r.map((f) => `<div class="rec">${ava({ ...f, color: "#8c7b5a" }, "sm")}<div><b>${f.name}</b><span>@${f.handle}</span></div><button class="btn ghost sm" data-add="${f.id}">Добавить</button></div>`).join("") : "<p class=\"muted\">Никого не нашли.</p>") : ""; };
    const i = $("#add-in"); if (i) i.oninput = () => show(i.value.trim()); const g = $("#add-id-go"); if (g) g.onclick = () => show("sofia"); const cp = $("#copy"); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText($("input[readonly]").value); } catch (e) {} cp.innerHTML = `${ic("check", 12)} Скопировано`; toast("Ссылка-приглашение скопирована"); setTimeout(() => (cp.innerHTML = `${ic("copy", 12)} Копировать`), 1800); }; };
  subTabs($("#add-tabs"), [["name", "По имени"], ["id", "По ID"], ["link", "Ссылка"]], "name", drawAdd); drawAdd("name");
  body.onclick = (e) => {
    const m = e.target.closest("[data-cmp]"); if (m) { drawCmp(m.dataset.cmp); return $("#cmp").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    const ch = e.target.closest("[data-chal]"); if (ch) return api.go("challenges", ch.dataset.chal);
    const a = e.target.closest("[data-add]"); if (a) { a.textContent = "Отправлено"; a.disabled = true; added.add(a.dataset.add); toast("Заявка в друзья отправлена"); }
  };
}

/* ---------- сегмент «Челленджи» ---------- */
function challengesView(body, ctx, api) {
  const pre = api.pre && fById(api.pre) ? api.pre : (D.FRIENDS.find((f) => f.online) || D.FRIENDS[0]).id;
  const opts = D.FRIENDS.map((f) => `<option value="${f.id}" ${f.id === pre ? "selected" : ""}>${f.name}${f.online ? " · в сети" : ""}</option>`).join("");
  body.innerHTML = `
  <div class="two">
    <div class="col">
      <section class="sec first">${secH("Челленджи", "Бросьте <em>вызов</em>", "Выберите формат и друга: вы проходите серию сейчас, результат уходит другу, а награду за попытку вы получаете сразу.")}
        <div class="tgrid">${CHALS.map((c, k) => `<article class="tc" style="animation-delay:${k * 60}ms"><div class="tc-h"><span class="chip">${c.n} вопросов</span><span class="tc-n">${String(k + 1).padStart(2, "0")}</span></div><h4>${c.t}</h4><p>${c.d}</p>
          <select class="slct" data-sel="${c.id}" aria-label="Друг для вызова">${opts}</select>
          <div class="tc-f"><div class="rws">${rw(c.rw)}</div><button class="btn sm" data-send="${c.id}">Бросить вызов</button></div></article>`).join("")}</div>
      </section>
    </div>
    <aside class="col side">
      <section class="card">
        <p class="eyebrow">Вам бросили вызов</p>
        <div class="recs">${incoming().map(({ f, c, note }) => `<div class="rec">${ava(f, "sm")}<div><b>${f.name}</b><span>${c.t} · ${note}</span></div><button class="btn sm" data-accept="${f.id}:${c.id}">Принять</button></div>`).join("")}</div>
      </section>
      <section class="card"><p class="eyebrow">Сравнить знания</p><p class="muted">Посмотрите, в чём вы сильнее друга, прежде чем бросать вызов.</p><div class="row-c l"><button class="btn ghost sm" data-seg="list">К списку друзей</button></div></section>
    </aside>
  </div>`;
  body.onclick = (e) => {
    const s = e.target.closest("[data-send]"); if (s) { const c = CHALS.find((q) => q.id === s.dataset.send); const f = fById($("[data-sel=" + c.id + "]", body).value); return sendChallenge(c, f); }
    const a = e.target.closest("[data-accept]"); if (a) { const [fid, cid] = a.dataset.accept.split(":"); return sendChallenge(CHALS.find((q) => q.id === cid), fById(fid)); }
    if (e.target.closest("[data-seg]")) api.go("list");
  };
}

/* ---------- сегмент «Рейтинг» и «Лента» ---------- */
function boardView(body) { body.innerHTML = boardSection(); initBoard(); }
function feedView(body) {
  body.innerHTML = `<section class="sec first">${secH("Лента", "Что нового у <em>друзей</em>")}
    <div class="feed">${D.FEED.map((x, k) => { const f = fById(x.who); return `<div class="fd" style="animation-delay:${k * 60}ms">${ava(f, "sm")}<span class="fd-i">${ic(KIND_IC[x.kind], 13)}</span><div><b>${f.name}</b> ${x.text}<time>${x.time}</time></div></div>`; }).join("")}</div></section>`;
}

export function render(root, ctx) {
  const ids = SEGS.map((s) => s[0]); let seg = ids.includes(ctx.sub) ? ctx.sub : "list"; const api = { pre: ctx.params.friend || null };
  root.innerHTML = `${secH("С друзьями", "Знания <em>вместе</em>", D.FRIENDS.length + " друзей · " + D.FRIENDS.filter((f) => f.online).length + " в сети. Сравнивайте знания, бросайте вызовы и следите за рейтингом.")}<div class="lb-top"><div class="stabs lg" id="fr-seg"></div></div><div id="fr-body"></div>`;
  const body = $("#fr-body"); const views = { list: listView, challenges: challengesView, board: boardView, feed: feedView };
  const draw = () => { body.onclick = null; body.classList.remove("anim"); void body.offsetWidth; body.classList.add("anim"); views[seg](body, ctx, api); };
  subTabs($("#fr-seg"), SEGS, seg, (s) => { seg = s; ctx.setSub(s); api.pre = null; draw(); });
  api.go = (s, friend) => { seg = s; api.pre = friend || null; $$("#fr-seg .stab").forEach((b) => b.classList.toggle("on", b.dataset.s === s)); ctx.setSub(s); draw(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  draw();
}
