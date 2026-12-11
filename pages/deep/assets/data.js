// Общая карта глав: порядок, названия, ядро / дополнительные.
export const CH = [
  { k: "history", n: "01", short: "История", eb: "История картины", core: true },
  { k: "geo", n: "02", short: "Место", eb: "Место и география", core: false },
  { k: "depicted", n: "03", short: "Что изображено", eb: "Что изображено", core: true },
  { k: "details", n: "04", short: "Детали", eb: "Детали, которые легко пропустить", core: true },
  { k: "context", n: "05", short: "Контекст", eb: "Исторический контекст", core: true },
  { k: "artist", n: "06", short: "Художник", eb: "Художник и его жизнь", core: true },
  { k: "meaning", n: "07", short: "Смысл", eb: "Смысл и интерпретации", core: true },
  { k: "fate", n: "08", short: "Судьба", eb: "Судьба картины", core: false },
  { k: "arthist", n: "09", short: "В истории", eb: "Место в истории искусства", core: true },
  { k: "today", n: "10", short: "Сегодня", eb: "Картина сегодня", core: false },
];
export const BADGE = { src: ["Подтверждено источниками", "b-src"], crit: ["Мнение искусствоведов", "b-crit"], pop: ["Популярная трактовка", "b-pop"] };
export { DEEP_REWARD as REWARD } from "../../../assets/js/core/economy.js"; // награды — core/economy.js
export const WAVE_FATE_TITLE = "Почему существует множество экземпляров";
