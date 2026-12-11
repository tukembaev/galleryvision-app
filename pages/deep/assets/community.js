// Community+: вклад участников. Структура карточки та же, что у материалов редакции. Состояние — в localStorage.
import { $, $$, el, esc, ic, ava, toast, modal, confetti, lsGet, lsSet } from "./ui.js";
import { CH } from "./data.js";
import { userName } from "../../../assets/js/core/state.js";

export const ME = { u: "@" + userName(), lvl: 14, badge: "Знаток живописи", color: "#57534e" };
const TYPES = { fact: ["Факт", "t-fact"], hyp: ["Гипотеза", "t-hyp"], own: ["Личная трактовка", "t-own"] };
const U = { marta: { u: "@marta_art", lvl: 22, badge: "Искусствовед", color: "#a0522d" }, leo: { u: "@leo.provence", lvl: 17, badge: "Знаток живописи", color: "#2f5fa8" }, nina: { u: "@astro_nina", lvl: 31, badge: "Хранитель музея", color: "#7c5cd6" }, kol: { u: "@kolya_vg", lvl: 9, badge: "Новичок искусства", color: "#2fa36b" }, sas: { u: "@sasha_dr", lvl: 14, badge: "Знаток живописи", color: "#c2412d" }, ai: { u: "@aigerim", lvl: 26, badge: "Искусствовед", color: "#d38fa0" } };
const c = (u, ch, title, text, type, src, likes, date) => ({ id: u + ch + likes, ...U[u], ch, title, text, type, src, likes, date });
export const SEED = {
  starry: [
    c("leo", "history", "Окно было зарешечено — и это видно", "Окно в его комнате было зарешечено, но решётка не мешала смотреть на небо. Ван Гог сам писал о «квадрате окна» с утренней звездой — об этом стоит прочитать в его письмах к Тео.", "own", "", 48, "3 ноя 2026"),
    c("kol", "history", "Почему он остался в лечебнице добровольно", "Отдельная история: Ван Гог сам выбрал Сен-Реми, потому что хотел жить рядом с природой и под присмотром врачей.", "own", "", 6, "28 окт 2026"),
    c("marta", "geo", "Где именно стояла кровать", "Реконструкция комнаты в музее собрана по описаниям; окно выходит на поле пшеницы, которое он писал в те же недели.", "fact", "Сайт музея Сен-Поль (мок)", 31, "19 окт 2026"),
    c("nina", "depicted", "Это Венера, а не «Полярная звезда»", "Я проверила небо в программе: утром 19 июня 1889 Венера стояла низко на востоке — очень близко к положению яркой «звезды» на холсте.", "fact", "Stellarium-расчёт (мок)", 87, "5 ноя 2026"),
    c("sas", "depicted", "Одиннадцать звёзд", "Я пересчитала звёзды несколько раз. Считаю только круглые — получается одиннадцать, а с Венерой — двенадцать.", "own", "", 12, "30 окт 2026"),
    c("nina", "details", "Вихрь и жидкость", "Физики сравнивали закон распределения яркости с законом Колмогорова для турбулентного потока: совпадение любопытное, но ничего не доказывает про замысел.", "hyp", "Aragón et al., 2008 (мок-ссылка)", 54, "10 ноя 2026"),
    c("leo", "context", "Железная дорога PLM", "Тео отправлял Ван Гогу краски почтой и по железной дороге — линия Париж — Лион — Марсель уже работала.", "fact", "Расписание PLM (мок)", 17, "2 ноя 2026"),
    c("marta", "artist", "Письма к сестре Виллемине", "Кроме Тео, он писал сестре. Там он говорит о звёздах мягче, без отчаяния.", "fact", "Письмо к Виллемине (мок)", 29, "21 окт 2026"),
    c("ai", "meaning", "Мой взгляд на контраст", "Мне кажется, главное — не небо, а окна: в них свет. Ночь не угрожает деревне — она её согревает.", "own", "", 23, "9 ноя 2026"),
    c("sas", "fate", "Где «Звёздная ночь» путешествовала", "MoMA редко отдаёт картину на выставки, поэтому в Париже или Амстердаме её почти не видели — только на специальных проектах.", "hyp", "", 9, "1 ноя 2026"),
    c("kol", "today", "Игра, где она есть", "Видел «Звёздную ночь» в нескольких играх и фильмах — в одних из них это просто отсылка, в других — сюжетный элемент.", "own", "", 5, "12 ноя 2026"),
  ],
  wave: [
    c("ai", "history", "Почему именно Фудзи", "Для издателей гора была ходовым товаром: пейзажи с Фудзи покупали как сувениры и как обереги.", "hyp", "", 14, "7 ноя 2026"),
    c("marta", "depicted", "Лодок три, гребцов — двадцать четыре?", "На каждой лодке по восемь гребцов, плюс несколько пассажиров. Я насчитала людей на всех трёх — двадцать два–двадцать четыре.", "own", "", 11, "2 ноя 2026"),
    c("leo", "fate", "Как отличить ранний оттиск", "У раннего оттиска контур волны чёткий, без разрывов; у позднего линии «ломаются» из-за износа доски.", "fact", "Каталог MFA (мок)", 36, "28 окт 2026"),
    c("nina", "arthist", "Дебюсси и «Море»", "Партитуру Дебюсси издали с обложкой по мотивам Хокусая — прямая связь японизма и музыки.", "fact", "Издание Durand, 1905 (мок)", 22, "15 окт 2026"),
    c("kol", "today", "Эмодзи волны", "Часто пишут, что эмодзи 🌊 вдохновлён «Большой волной», но подтверждения я не нашёл.", "hyp", "", 8, "20 окт 2026"),
  ],
};
let mineCache = null;
const KEY = "hg-deep-mine", VK = "hg-deep-votes", MK = "hg-deep-mode";
export const mine = () => (mineCache = mineCache || lsGet(KEY, []));
export const votes = () => lsGet(VK, {});
export const getMode = () => { const q = new URLSearchParams(location.search).get("mode"); if (q === "community" || q === "base") return q; return lsGet(MK, "base"); };
export const setMode = (m) => lsSet(MK, m);
export const list = (art, ch) => [...SEED[art].filter((x) => x.ch === ch), ...mine().filter((x) => x.art === art && x.ch === ch)];
export const count = (art, ch) => list(art, ch).length;
export const total = (art) => SEED[art].length + mine().filter((x) => x.art === art).length;

const card = (x, art) => { const t = TYPES[x.type]; const v = votes()[art + x.id]; return `
<article class="cm ${x.pending ? "pending" : ""}" data-id="${x.id}">
  <header>${ava(x.u, x.color)}<div class="cm-u"><b>${esc(x.u)}</b><span>ур. ${x.lvl} · ${esc(x.badge)}</span></div><time>${x.date}</time></header>
  <h5>${esc(x.title)}</h5><p>${esc(x.text)}</p>
  <footer><span class="chip tp ${t[1]}">${t[0]}</span>${x.src ? `<span class="cm-src">Источник: ${esc(x.src)}</span>` : `<span class="cm-src dim">Источник не указан</span>`}${x.pending ? `<span class="chip pend">На модерации</span>` : `<button class="vote ${v ? "on" : ""}" data-vote="${x.id}" aria-pressed="${!!v}">${ic("up", 12)} Полезно <b>${x.likes + (v ? 1 : 0)}</b></button>`}</footer>
</article>`; };

export function drawSection(root, art, ch, mode) {
  const items = list(art, ch); const def = CH.find((d) => d.k === ch);
  if (mode !== "community") { root.innerHTML = `<div class="cm-hint"><span>${ic("users", 14)}В режиме Community+ у этой главы: <b>${items.length}</b> ${items.length === 1 ? "инсайт" : "инсайта"}</span><button class="txt-btn strong" data-addin="${ch}">${ic("plus", 12)} Добавить инсайт</button><button class="txt-btn" data-mode="community">Показать</button></div>`; return; }
  root.innerHTML = `<div class="cm-sec"><div class="cm-h"><div><p class="eyebrow">Community+ · инсайты участников</p><h4>${items.length ? items.length + " " + (items.length === 1 ? "инсайт" : "инсайта") : "Пока нет инсайтов"} к главе «${def.short}»</h4></div><button class="btn sm" data-addin="${ch}">${ic("plus", 12)} Добавить инсайт</button></div>
  <div class="cm-grid">${items.length ? items.map((x) => card(x, art)).join("") : `<p class="muted">Станьте первым — поделитесь фактом, гипотезой или личной трактовкой.</p>`}</div>
  <p class="cm-note">Материалы участников не проходят редакторскую проверку. Редакция Heart Gallery отмечает подтверждённые вклады значком.</p></div>`;
}
export function openForm(art, ch, onSaved) {
  const m = modal(`<p class="eyebrow">Новый инсайт · ${ME.u}</p><h3 class="m-h">Добавить <em>инсайт</em></h3>
  <form class="ins" id="ins"><label>Раздел<select name="ch" class="slct">${CH.map((d) => `<option value="${d.k}" ${d.k === ch ? "selected" : ""}>${d.n} · ${d.short}</option>`).join("")}</select></label>
    <label>Заголовок<input name="title" maxlength="80" placeholder="Коротко: о чём инсайт" autocomplete="off"></label>
    <label>Текст<textarea name="text" rows="4" maxlength="600" placeholder="Структурно: что, где, когда, почему это важно"></textarea></label>
    <div class="ins-t"><span>Тип</span>${Object.entries(TYPES).map(([k, [n]], i) => `<label class="seg-r"><input type="radio" name="type" value="${k}" ${i === 0 ? "checked" : ""}><span>${n}</span></label>`).join("")}</div>
    <label>Источник (необязательно)<input name="src" placeholder="Письмо, книга, ссылка…" autocomplete="off"></label>
    <p class="muted">После отправки инсайт получит статус «на модерации» и станет публичным после проверки.</p>
    <div class="row-c"><button type="button" class="btn ghost" data-close>Отмена</button><button class="btn" type="submit">Отправить на модерацию</button></div></form>`);
  $("#ins").onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); const title = String(f.get("title")).trim(), text = String(f.get("text")).trim();
    if (!title || !text) { toast("Заполните заголовок и текст"); return; }
    const item = { id: "m" + Date.now(), art, ch: f.get("ch"), ...ME, title, text, type: f.get("type"), src: String(f.get("src")).trim(), likes: 0, date: "сейчас", pending: true };
    mine().push(item); lsSet(KEY, mine()); m.close(); toast("Инсайт отправлен на модерацию"); confetti(24); onSaved && onSaved(item); };
}
export function toggleVote(art, id) { const v = votes(); v[art + id] = !v[art + id]; lsSet(VK, v); }
