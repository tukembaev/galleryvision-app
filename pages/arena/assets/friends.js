// Вкладка «Друзья»: список, добавление, сравнение знаний, лента активности.
import * as D from "./data.js";
import { $, $$, ic, ava, secH, subTabs, toast, meter, state } from "./ui.js";

const fById = (id) => D.FRIENDS.find((f) => f.id === id);
const KIND_IC = { path: "book", legend: "star", trial: "tower", record: "trophy", online: "swords" };
const row = (f, k) => `
<div class="fr ${f.online ? "on" : ""}" style="animation-delay:${k * 50}ms" data-f="${f.id}">
  ${ava(f, "md")}<div class="fr-n"><b>${f.name}</b><span>@${f.handle} · ${f.last}</span></div>
  <div class="fr-s"><span><b>${f.level}</b>уровень</span><span><b>${f.wins}</b>побед</span><span><b>${f.rating}</b>рейтинг</span></div>
  <div class="fr-a"><a class="btn ghost sm" href="../profile/index.html">Профиль</a><button class="btn sm" data-call="${f.id}">Вызов</button>
  ${f.open ? `<a class="btn ghost sm" href="../profile/index.html?tab=overview">Коллекция</a>` : `<button class="btn ghost sm" disabled title="Коллекция закрыта владельцем">${ic("lock", 11)} Коллекция</button>`}
  <button class="btn ghost sm" data-cmp="${f.id}">Сравнить</button></div>
</div>`;

function compare(f) {
  const rows = D.CMP_AXES.map((a, i) => ({ a, me: D.CMP_ME[i], fr: f.know[i] })); const best = [...rows].sort((x, y) => y.me - y.fr - (x.me - x.fr))[0], worst = [...rows].sort((x, y) => x.me - x.fr - (y.me - y.fr))[0];
  return `<div class="cmp-h">${ava(f, "md")}<div><p class="eyebrow">Сравнение знаний</p><b>Вы и ${f.name}</b></div></div>
  <div class="cmp">${rows.map((r, i) => `<div class="cmp-r" style="animation-delay:${i * 70}ms"><div class="cmp-t"><b>${r.a}</b><span class="mono">${r.me} · ${r.fr}</span></div><div class="cmp-b"><span class="me" style="--w:${r.me}%"></span><span class="fo" style="--w:${r.fr}%;--c:${f.color}"></span></div></div>`).join("")}</div>
  <div class="cmp-l"><span><i class="me"></i>Вы</span><span><i style="background:${f.color}"></i>${f.name}</span></div>
  <p class="muted cmp-s">Вы сильнее в направлении «${best.a}», у ${f.name.split(" ")[0]} лучше «${worst.a}». Вызовите друга — выберите карточки из своих сильных сторон.</p>
  <button class="btn" data-call="${f.id}">Вызвать ${f.name.split(" ")[0]}</button>`;
}

export function render(root, ctx) {
  const added = new Set();
  root.innerHTML = `
  <div class="two">
    <div class="col">
      <section class="sec">${secH("Друзья", "Ваши <em>друзья</em>", D.FRIENDS.length + " друзей · " + D.FRIENDS.filter((f) => f.online).length + " в сети")}
        <div class="lb-top"><div class="stabs" id="fr-tabs"></div></div><div class="frs" id="frs"></div></section>
      <section class="sec">${secH("Лента", "Что нового у <em>друзей</em>")}
        <div class="feed">${D.FEED.map((x, k) => { const f = fById(x.who); return `<div class="fd" style="animation-delay:${k * 60}ms">${ava(f, "sm")}<span class="fd-i">${ic(KIND_IC[x.kind], 13)}</span><div><b>${f.name}</b> ${x.text}<time>${x.time}</time></div>${f.online || x.kind === "online" ? `<button class="btn ghost sm" data-call="${f.id}">Вызвать</button>` : ""}</div>`; }).join("")}</div></section>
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
  drawCmp(ctx.params.cmp || "anna");
  const addBody = { name: `<div class="sbox">${ic("search", 14)}<input id="add-in" placeholder="Имя или никнейм…" autocomplete="off"></div><div class="found" id="found"></div>`, id: `<div class="sbox">${ic("user", 14)}<input id="add-id" placeholder="ID, например HG-48213" autocomplete="off"></div><button class="btn sm" id="add-id-go">Найти</button><div class="found" id="found"></div>`, link: `<div class="linkbox"><input readonly value="https://heart-gallery.example/invite/${userName()}-7f3k"><button class="btn sm" id="copy">${ic("copy", 12)} Копировать</button></div><p class="muted">Ссылка действует 7 дней. Друг сразу попадёт в ваш список.</p>` };
  const drawAdd = (s) => { $("#add-body").innerHTML = addBody[s]; const fo = $("#found"); const show = (q) => { const r = D.FDIR.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()) || f.handle.includes(q.toLowerCase())); fo.innerHTML = q ? (r.length ? r.map((f) => `<div class="rec">${ava({ ...f, color: "#8c7b5a" }, "sm")}<div><b>${f.name}</b><span>@${f.handle}</span></div><button class="btn ghost sm" data-add="${f.id}">Добавить</button></div>`).join("") : "<p class=\"muted\">Никого не нашли.</p>") : ""; };
    const i = $("#add-in"); if (i) i.oninput = () => show(i.value.trim()); const g = $("#add-id-go"); if (g) g.onclick = () => show("sofia"); const cp = $("#copy"); if (cp) cp.onclick = () => { try { navigator.clipboard.writeText($("input[readonly]").value); } catch (e) {} cp.innerHTML = `${ic("check", 12)} Скопировано`; toast("Ссылка-приглашение скопирована"); setTimeout(() => (cp.innerHTML = `${ic("copy", 12)} Копировать`), 1800); }; };
  subTabs($("#add-tabs"), [["name", "По имени"], ["id", "По ID"], ["link", "Ссылка"]], "name", drawAdd); drawAdd("name");
  root.onclick = (e) => {
    const c = e.target.closest("[data-call]"); if (c) return ctx.go("battles", { go: "friend", f: c.dataset.call });
    const m = e.target.closest("[data-cmp]"); if (m) { drawCmp(m.dataset.cmp); return $("#cmp").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    const a = e.target.closest("[data-add]"); if (a) { a.textContent = "Отправлено"; a.disabled = true; added.add(a.dataset.add); toast("Заявка в друзья отправлена"); }
  };
}
