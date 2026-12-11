import { modal, ic } from "../../../assets/js/core/ui.js";
import { RARITY, UPDATED } from "./data.js";
export const rarityStrip = () => `<div class="rar-s">${RARITY.map(([n, p, c]) => `<span class="rar" style="--c:${c}"><i></i>${n}<b>${p}</b></span>`).join("")}</div>`;
export function openRules() {
  modal(`<p class="eyebrow">Лидерборд · правила</p><h3 class="m-h">Правила <em>начисления</em></h3>
  <p class="muted">Очки коллекции даёт каждая уникальная картина — по её редкости.</p>
  <div class="rtab">${RARITY.map(([n, p, c]) => `<div style="--c:${c}"><span><i></i>${n}</span><b>${p}</b><small>${p === 1 ? "очко" : p < 5 ? "очка" : "очков"}</small></div>`).join("")}</div>
  <ul class="rules">
    <li>${ic("swap", 15)}<div><b>Дубликаты не дают очков</b><span>Вторая копия той же картины превращается в осколки или идёт в обмен.</span></div></li>
    <li>${ic("clock", 15)}<div><b>Постоянные и сезонные очки</b><span>Collection Score хранится всегда. Очки недельной лиги обнуляются каждый понедельник.</span></div></li>
    <li>${ic("shield", 15)}<div><b>Защита от накрутки</b><span>Повторное прохождение одного теста не добавляет рейтинговых очков.</span></div></li>
    <li>${ic("book", 15)}<div><b>Знания нельзя купить</b><span>Покупка картин не влияет на Knowledge Ranking: он считается только по результатам проверок.</span></div></li>
  </ul><p class="foot-n">Рейтинг обновляется раз в час. Последнее обновление: ${UPDATED}.</p>
  <div class="row-c"><button class="btn" data-close>Понятно</button></div>`);
}
