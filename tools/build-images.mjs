#!/usr/bin/env node
// Карта существующих изображений картин: assets/js/catalog/images.js (генерируется здесь, а не 404-пробами в браузере).
// Запуск: node tools/build-images.mjs — после добавления/удаления файлов assets/img/<канонический-id>.webp.
// Заодно пишет docs/IMAGES_NEEDED.md — канонические id без настоящего изображения.
import fs from "fs"; import path from "path"; import { fileURLToPath, pathToFileURL } from "url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const Q = "\x60";
const { PAINTINGS } = await import(pathToFileURL(path.join(ROOT, "assets/js/catalog/paintings.js")).href);
const { ARTIST } = await import(pathToFileURL(path.join(ROOT, "assets/js/catalog/artists.js")).href);
const files = fs.readdirSync(path.join(ROOT, "assets/img")).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5));
const ids = new Set(PAINTINGS.map((p) => p.id));
const have = files.filter((f) => ids.has(f)).sort();
const portraits = files.filter((f) => !ids.has(f) && ARTIST[f]).sort();
const stray = files.filter((f) => !ids.has(f) && !ARTIST[f]);
if (stray.length) console.warn("Файлы без картины/художника в каталоге:", stray.join(", "));
fs.writeFileSync(path.join(ROOT, "assets/js/catalog/images.js"),
  "// СГЕНЕРИРОВАНО tools/build-images.mjs — не править руками.\n" +
  "// IMAGES — канонические id картин, у которых есть assets/img/<id>.webp; PORTRAITS — портреты художников (assets/img/<id художника>.webp).\n" +
  "export const IMAGES = new Set(" + JSON.stringify(have) + ");\n" +
  "export const PORTRAITS = new Set(" + JSON.stringify(portraits) + ");\n");
const missing = PAINTINGS.filter((p) => !have.includes(p.id));
fs.writeFileSync(path.join(ROOT, "docs/IMAGES_NEEDED.md"),
  "# IMAGES_NEEDED — картины без настоящего изображения\n\n" +
  "Сгенерировано " + Q + "node tools/build-images.mjs" + Q + ". Всего картин в каталоге: **" + PAINTINGS.length + "**, с изображением: **" + have.length + "**, без изображения: **" + missing.length + "**.\n\n" +
  "Пока файла нет, страницы рисуют картину процедурно, как раньше. Чтобы подключить настоящее изображение: положить " + Q + "assets/img/<id>.webp" + Q + " и перезапустить " + Q + "node tools/build-images.mjs" + Q + ".\n\n" +
  "| id | Название | Художник | Год | Источники |\n|---|---|---|---|---|\n" +
  missing.map((p) => "| " + Q + p.id + Q + " | " + p.title + " | " + p.artistName + " | " + p.year + " | " + Object.keys(p.src).join(", ") + " |").join("\n") + "\n");
console.log("images:", have.length, "portraits:", portraits.length, "needed:", missing.length);
