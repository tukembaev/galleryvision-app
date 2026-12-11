// Статический проверщик путей. Запуск: node tools/check-paths.mjs [корень приложения]
// Проверяет, что каждый относительный import / href / src / url() / fetch() / строка-ссылка в html, css и js указывает на существующий файл.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] || path.join(here, '..'));
const SKIP_DIRS = new Set(['docs', 'tools', 'node_modules', '.git']);
const BT = String.fromCharCode(96);

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    if (f === '.DS_Store') continue;
    const p = path.join(d, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) { if (d === ROOT && SKIP_DIRS.has(f)) continue; walk(p); }
    else if (/\.(html|css|js|mjs)$/.test(f)) files.push(p);
  }
})(ROOT);

const exists = (p) => { try { const s = fs.statSync(p); return s.isDirectory() ? fs.existsSync(path.join(p, 'index.html')) : true; } catch { return false; } };
const isExternal = (u) => /^(https?:|data:|mailto:|tel:|javascript:|blob:|about:|\/\/)/i.test(u);
const rel = (p) => path.relative(ROOT, p) || '.';
// «корень страницы» (база для строк-ссылок, которые браузер резолвит от документа):
// pages/<name> для страниц; для общих модулей assets/js/** — любая страница pages/<name>/ (все страницы на одной глубине); иначе корень приложения
const pageRoot = (f) => {
  const r = rel(f).split(path.sep);
  if (r.join('/') === 'assets/js/core/links.js') return ROOT; // PAGES — пути от корня приложения
  if (r[0] === 'pages' && r.length > 2) return path.join(ROOT, 'pages', r[1]);
  if (r[0] === 'assets' && r[1] === 'js') return path.join(ROOT, 'pages', '_page');
  return ROOT;
};

// Известные пропуски (были в исходнике, не регрессии). На шаге 3 картинки store перенесены в общий assets/img — список пуст.
const ALLOW = [];
const stats = { checked: 0, dynamicSkipped: 0, external: 0, skippedBare: 0 };
const missing = [];
const badHash = []; // href="#" без адреса из core/links.js
const badLegacy = []; // ссылки на ../heart-gallery-*
const byType = {};

function check(file, line, type, raw, bases) {
  let u = raw.trim();
  if (!u || u[0] === '#' || u[0] === '?') return;
  if (isExternal(u)) { stats.external++; return; }
  if (/\$[{]|[{][{]/.test(u)) { stats.dynamicSkipped++; return; }
  // голые модульные имена из importmap (three/addons/...) и обрывки имён вида "-mock.jpg" — не пути к файлам
  if (u.startsWith('three/') || u.startsWith('-')) { stats.skippedBare++; return; }
  u = u.split('#')[0].split('?')[0];
  if (!u) return;
  stats.checked++; byType[type] = (byType[type] || 0) + 1;
  let ok = false;
  for (const b of bases) {
    const target = u.startsWith('/') ? path.join(ROOT, u) : path.resolve(b, u);
    if (exists(target)) { ok = true; break; }
  }
  if (!ok) missing.push({ file: rel(file), line, type, ref: raw });
}

const lineOf = (text, idx) => text.slice(0, idx).split('\n').length;

for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const ext = path.extname(f);
  const dir = path.dirname(f);
  const page = pageRoot(f);
  let m;
  if (ext === '.html') {
    const re = /\b(?:href|src|poster|data-src)\s*=\s*(["'])(.*?)\1/g;
    while ((m = re.exec(text))) { if (m[0].startsWith('href') && m[2] === '#') badHash.push({ file: rel(f), line: lineOf(text, m.index), ref: m[0] }); check(f, lineOf(text, m.index), 'html-attr', m[2], [dir]); }
    const css = /url\(\s*(["']?)([^)"']+)\1\s*\)/g;
    while ((m = css.exec(text))) check(f, lineOf(text, m.index), 'css-url', m[2], [dir]);
  } else if (ext === '.css') {
    const re = /url\(\s*(["']?)([^)"']+)\1\s*\)/g;
    while ((m = re.exec(text))) check(f, lineOf(text, m.index), 'css-url', m[2], [dir]);
    const imp = /@import\s+(?:url\()?\s*(["'])([^"']+)\1/g;
    while ((m = imp.exec(text))) check(f, lineOf(text, m.index), 'css-import', m[2], [dir]);
  } else {
    const Q = '(["\'' + BT + '])([^"\'' + BT + ']+)\\1';
    const patterns = [
      ['js-import', new RegExp('\\b(?:import|export)\\b[^;"\'' + BT + ']*?\\bfrom\\s*' + Q, 'g'), [dir]],
      ['js-import', new RegExp('\\bimport\\s*' + Q, 'g'), [dir]],
      ['js-dynamic-import', new RegExp('\\bimport\\(\\s*' + Q + '\\s*\\)', 'g'), [dir]],
      ['js-fetch', new RegExp('\\bfetch\\(\\s*' + Q, 'g'), [dir, page]],
      ['js-new-URL', new RegExp('new URL\\(\\s*' + Q + '\\s*,\\s*import\\.meta\\.url', 'g'), [dir]],
    ];
    for (const [type, re, bases] of patterns) {
      while ((m = re.exec(text))) { if (m[2].startsWith('.') || m[2].startsWith('/')) check(f, lineOf(text, m.index), type, m[2], bases); }
    }
    // ссылки/ресурсы в строковых литералах (location.href, шаблоны, данные): база — папка модуля или корень страницы
    const lit = new RegExp('(["\'' + BT + '])((?:\\.{1,2}/)?[^"\'' + BT + '\\s<>(){}\\\\]*[A-Za-z0-9_\\-]\\.(?:html|js|css|webp|png|jpe?g|svg|gif|json|mp3|mp4|woff2?))(?:[?#][^"\'' + BT + '\\s]*)?\\1', 'g');
    while ((m = lit.exec(text))) {
      if (/^[A-Za-z]+:\/\//.test(m[2])) continue;
      check(f, lineOf(text, m.index), 'js-string-link', m[2], [dir, page]);
    }
    // шаг 7: href="…" / src="…" внутри строк-шаблонов разметки (статическая часть значения); href="#" в разметке запрещён — адреса берутся из core/links.js
    const attrRe = new RegExp('\\b(href|src)=\\\\?(["\'])([^"\'<>]*)\\2', 'g');
    while ((m = attrRe.exec(text))) {
      const v = m[3];
      if (v === '#') { badHash.push({ file: rel(f), line: lineOf(text, m.index), ref: m[0] }); continue; }
      if (v && !v.startsWith('#') && !/[\[\]()\\^]/.test(v)) check(f, lineOf(text, m.index), 'js-attr', v, [dir, page]);
    }
    // ссылки с query/hash в строках: "../x/index.html?tab=..."
    const lit2 = new RegExp('(["\'' + BT + '])((?:\\.{1,2}/)[^"\'' + BT + '\\s<>(){}\\\\]*\\.html)[?#][^"\'' + BT + ']*\\1', 'g');
    while ((m = lit2.exec(text))) check(f, lineOf(text, m.index), 'js-string-link', m[2], [dir, page]);
  }
}

for (const f of files) { const t = fs.readFileSync(f, 'utf8'); const re = /(?:href|src|from|import\(?)\s*[=\s]?\s*["']([^"']*heart-gallery-[^"']*)["']/g; let q; while ((q = re.exec(t))) badLegacy.push({ file: rel(f), line: lineOf(t, q.index), ref: q[1] }); }
console.log('Корень: ' + ROOT);
console.log('Файлов просмотрено: ' + files.length + ' (html/css/js)');
console.log('Проверено ссылок: ' + stats.checked + ' ' + JSON.stringify(byType));
console.log('Пропущено динамических (шаблоны с подстановкой): ' + stats.dynamicSkipped + '; внешних (http/data/…): ' + stats.external);
const allowed = [], real = [];
for (const x of missing) { const a = ALLOW.find((q) => q.file === x.file && q.re.test(x.ref)); (a ? allowed : real).push(x); }
console.log('Пропущено голых модульных имён / обрывков (three/..., -mock.jpg): ' + stats.skippedBare);
if (allowed.length) {
  console.log('\nИЗВЕСТНЫЕ ПРОПУСКИ, были и в исходнике (' + allowed.length + '):');
  const byFile = {};
  for (const x of allowed) byFile[x.file] = (byFile[x.file] || 0) + 1;
  for (const [f, n] of Object.entries(byFile)) console.log('  ' + f + ': ' + n + ' ссылок — ' + ALLOW.find((q) => q.file === f).reason);
}
if (badHash.length) { console.log('\nhref="#" БЕЗ АДРЕСА ИЗ core/links.js (' + badHash.length + '):'); for (const x of badHash) console.log('  ' + x.file + ':' + x.line + '  ' + x.ref); }
if (badLegacy.length) { console.log('\nССЫЛКИ НА ../heart-gallery-* (' + badLegacy.length + '):'); for (const x of badLegacy) console.log('  ' + x.file + ':' + x.line + '  ' + x.ref); }
if (badHash.length || badLegacy.length) process.exitCode = 1;
if (real.length) {
  console.log('\nНЕ НАЙДЕНО (' + real.length + '):');
  for (const x of real) console.log('  ' + x.file + ':' + x.line + '  [' + x.type + ']  ' + x.ref);
  process.exit(1);
}
console.log('\nOK: 0 missing (кроме известных пропусков выше: ' + allowed.length + ')');
