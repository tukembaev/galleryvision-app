// Heart Gallery · сборка манифеста музейных картин (tools/fetch-museum.mjs).
// Источник: The Metropolitan Museum of Art, Open Access (CC0). API: collectionapi.metmuseum.org, изображения images.metmuseum.org (отдаёт CORS *).
// Art Institute of Chicago (api.artic.edu) с этой машины отвечает Cloudflare-проверкой (403), поэтому основным источником взят Met.
// Результат: assets/js/catalog/museum.js — только метаданные и ссылки, никаких файлов изображений.
// Запуск:  node tools/fetch-museum.mjs [--refresh] [--target=1400]
//   --refresh  заново скачать кэш ответов API (кэш берётся из ../.museum-cache рядом с проектом (или MUSEUM_CACHE), чтобы не нагружать API повторно)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Кэш ответов API и CSV (~330 МБ) — рядом с проектом, НЕ внутри него, чтобы не попасть на Mac вместе с проектом. Можно задать MUSEUM_CACHE.
const CACHE = process.env.MUSEUM_CACHE || path.join(ROOT, "..", ".museum-cache");
const OUT = path.join(ROOT, "assets", "js", "catalog", "museum.js");
const ARG = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const TARGET = +(ARG.target || 1400);
const MUSEUM_PREFIX = "https://images.metmuseum.org/CRDImages/";
const UA = "GalleryVision-manifest/1.0 (educational project; build-time)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(CACHE, { recursive: true });

async function getJSON(url, tries = 4) {
  for (let a = 0; a < tries; a++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA } });
      if (r.status === 429 || r.status >= 500) { await sleep(2000 * (a + 1)); continue; }
      if (!r.ok) return null;
      return await r.json();
    } catch { await sleep(1500 * (a + 1)); }
  }
  return null;
}
async function cached(name, fn) {
  const f = path.join(CACHE, name);
  if (!ARG.refresh && fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const v = await fn(); fs.writeFileSync(f, JSON.stringify(v)); return v;
}

/* ---------- 1. список кандидатов ---------- */
// CSV Open Access Met: фильтр public domain + живопись (для Японии ещё и гравюры укиё-э).
import readline from "node:readline";
// Потоковый разбор CSV: файл ~340 МБ, целиком в память не помещается. Записи с переводами строк внутри кавычек поддерживаются.
async function* csvRecords(file) {
  const rl = readline.createInterface({ input: fs.createReadStream(file, { encoding: "utf8" }), crlfDelay: Infinity });
  let buf = "", inQ = false;
  for await (const line of rl) {
    buf = buf ? buf + "\n" + line : line;
    let q = 0; for (let i = 0; i < line.length; i++) if (line[i] === '"') q++;
    if (q % 2) inQ = !inQ;
    if (inQ) continue;
    yield splitRow(buf); buf = "";
  }
  if (buf) yield splitRow(buf);
}
function splitRow(s) { const out = []; let f = "", q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ",") { out.push(f); f = ""; } else if (c !== "\r") f += c; }
  out.push(f); return out; }

async function candidates() {
  return cached("candidates.json", async () => {
    const csvPath = path.join(CACHE, "MetObjects.csv");
    if (ARG.refresh || !fs.existsSync(csvPath)) {
      console.log("Скачиваю MetObjects.csv (~300 МБ, только во временный кэш)…");
      const r = await fetch("https://github.com/metmuseum/openaccess/raw/master/MetObjects.csv", { headers: { "User-Agent": UA } });
      if (!r.ok) throw new Error("CSV: HTTP " + r.status);
      fs.writeFileSync(csvPath, Buffer.from(await r.arrayBuffer()));
    }
    const out = []; let H = null;
    for await (const r of csvRecords(csvPath)) {
      if (!H) { H = r.map((h) => h.replace(/^\uFEFF/, "")); continue; }
      if (r.length < 10) continue; const o = Object.fromEntries(H.map((h, i) => [h, r[i]]));
      if (o["Is Public Domain"] !== "True") continue;
      const dep = o.Department, cls = o.Classification, cul = o.Culture || "";
      const eu = ["European Paintings", "Robert Lehman Collection", "Modern and Contemporary Art", "The Cloisters", "Medieval Art"].includes(dep) && /Painting/.test(cls);
      const jp = dep === "Asian Art" && /^Japan/.test(cul) && (/Painting/.test(cls) || /Print/.test(cls));
      if (eu || jp) out.push({ id: +o["Object ID"], jp, print: /Print/.test(cls) });
    }
    return out;
  });
}

/* ---------- 2. карточки объектов (пачками, вежливо) ---------- */
async function objects(list) {
  const f = path.join(CACHE, "objects.json");
  const cache = !ARG.refresh && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  const todo = list.filter((c) => !(c.id in cache));
  console.log("Объектов к загрузке:", todo.length, "(в кэше:", list.length - todo.length + ")");
  let i = 0, done = 0;
  async function worker() {
    while (i < todo.length) {
      const c = todo[i++];
      const j = await getJSON("https://collectionapi.metmuseum.org/public/collection/v1/objects/" + c.id);
      cache[c.id] = j ? { pd: j.isPublicDomain, img: j.primaryImageSmall || "", title: j.title, artist: j.artistDisplayName, bio: j.artistDisplayBio, date: j.objectDate,
        y0: j.objectBeginDate, y1: j.objectEndDate, medium: j.medium, tags: (j.tags || []).map((t) => t.term), name: j.objectName, dept: j.department, culture: j.culture,
        nat: j.artistNationality, hl: j.isHighlight, wd: (j.objectWikidata_URL || "").split("/").pop(), awd: (j.artistWikidata_URL || "").split("/").pop() } : null;
      if (++done % 250 === 0) { fs.writeFileSync(f, JSON.stringify(cache)); console.log("  ", done, "/", todo.length); }
      await sleep(80);
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  fs.writeFileSync(f, JSON.stringify(cache));
  return cache;
}

/* ---------- 3. направление ---------- */
// [шаблон имени художника, ключ направления, id художника в каталоге (если есть), русское имя]
const ARTIST_RULES = [
  [/Giotto|Duccio|Simone Martini|Lorenzetti|Gaddi|Daddi|Martini|Segna di|Lippo Memmi|Traini|Orcagna|Cione|Paolo Veneziano|Lorenzetti|Master of Saint Francis|Berlinghiero|Guido da Siena|Pacino|Ugolino|Bartolo di Fredi|Taddeo di Bartolo|Spinello|Niccol|Giovanni da Milano|Altichiero|Guariento|Lorenzo Monaco|Gentile da Fabriano|Maso di Banco|Bulgarini|Andrea di Bartolo|Stefano|Cenni di|Allegretto|Giovanni del Biondo|Giottino|Jacopo di Cione|Nardo/, "medieval"],
  [/Bouts|Memling|Eyck|Weyden|Christus|David, Gerard|Gerard David|Campin|Bruegel the Elder|Bosch|Massys, Quinten|Marmion|Bouts/, "renaissance"],
  [/Monet(?!-)/, "impressionism", "monet", "Клод Моне"], [/Renoir/, "impressionism", "renoir", "Пьер Огюст Ренуар"], [/Degas/, "impressionism", "degas", "Эдгар Дега"],
  [/Pissarro/, "impressionism", "pissarro", "Камиль Писсарро"], [/Sisley/, "impressionism"], [/Morisot/, "impressionism", "morisot", "Берта Моризо"], [/Caillebotte/, "impressionism", "caillebotte", "Гюстав Кайботт"],
  [/Manet/, "impressionism", "manet", "Эдуар Мане"], [/Bazille/, "impressionism"], [/Cassatt/, "impressionism"], [/Boudin/, "impressionism"], [/Jongkind/, "impressionism"],
  [/van Gogh/, "postimpressionism", "vangogh", "Винсент Ван Гог"], [/Cézanne|Cezanne/, "postimpressionism", "cezanne", "Поль Сезанн"], [/Gauguin/, "postimpressionism", "gauguin", "Поль Гоген"],
  [/Seurat/, "postimpressionism", "seurat", "Жорж Сёра"], [/Signac/, "postimpressionism"], [/Toulouse/, "postimpressionism", "toulouse", "Анри де Тулуз-Лотрек"], [/Rousseau \(le Douanier\)|Henri Rousseau/, "postimpressionism", "rousseau", "Анри Руссо"],
  [/Cross \(Henri|Henri-Edmond Cross/, "postimpressionism"], [/Bernard, Émile/, "postimpressionism"],
  [/Redon/, "symbolism", "redon", "Одилон Редон"], [/Moreau, Gustave|Gustave Moreau/, "symbolism"], [/Puvis/, "symbolism"], [/Böcklin|Boecklin/, "symbolism", "bocklin", "Арнольд Бёклин"], [/Khnopff/, "symbolism"],
  [/Burne-Jones/, "romanticism"], [/Ranson/, "symbolism"], [/Hodler/, "symbolism"], [/Aman-Jean/, "symbolism"], [/Carrière/, "symbolism"], [/Hammershøi|Hammershoi/, "symbolism", "hammershoi", "Вильгельм Хаммерсхёй"],
  [/Klimt/, "modern", "klimt", "Густав Климт"], [/Mucha/, "modern", "mucha", "Альфонс Муха"], [/Whistler/, "impressionism", "whistler", "Джеймс Уистлер"],
  [/Modigliani/, "expressionism", "modigliani", "Амедео Модильяни"], [/Munch/, "expressionism", "munch", "Эдвард Мунк"], [/Boccioni/, "futurism", "boccioni", "Умберто Боччони"],
  [/Matisse/, "fauvism", "matisse", "Анри Матисс"], [/Derain/, "fauvism", "derain", "Андре Дерен"],
  [/Corot/, "realism"], [/Courbet/, "realism", "courbet", "Гюстав Курбе"], [/Millet/, "realism", "millet", "Жан-Франсуа Милле"], [/Daumier/, "realism"], [/Rousseau, Théodore|Théodore Rousseau/, "realism"],
  [/Daubigny/, "realism"], [/Dupré/, "realism"], [/Diaz de la Peña/, "realism"], [/Troyon/, "realism"], [/Breton, Jules|Jules Breton/, "realism"], [/Bonheur/, "realism", "rosa", "Роза Бонёр"], [/Bastien-Lepage/, "realism"],
  [/Mauve/, "realism"], [/Israëls/, "realism"], [/Maris/, "realism"], [/Leibl/, "realism"], [/Eakins/, "realism"], [/Homer/, "realism"], [/Sargent/, "realism", "sargent", "Джон Сингер Сарджент"], [/Fantin-Latour/, "realism"],
  [/Meissonier/, "realism"], [/Gérôme/, "classicism"], [/Cabanel/, "classicism"], [/Bouguereau/, "classicism"], [/Leighton/, "romanticism"], [/Tissot/, "realism"], [/Stevens, Alfred/, "realism"], [/Boldini/, "impressionism"],
  [/Zorn/, "impressionism"], [/Sorolla/, "impressionism"], [/Chase/, "impressionism"], [/Twachtman/, "impressionism"], [/Hassam/, "impressionism"], [/De Nittis/, "impressionism"],
  [/Goya/, "romanticism", "goya", "Франсиско Гойя"], [/Delacroix/, "romanticism", "delacroix", "Эжен Делакруа"], [/Géricault|Gericault/, "romanticism", "gericault", "Теодор Жерико"], [/Turner/, "romanticism", "turner", "Уильям Тёрнер"],
  [/Constable/, "romanticism", "constable", "Джон Констебл"], [/Friedrich/, "romanticism", "friedrich", "Каспар Давид Фридрих"], [/Cole, Thomas/, "romanticism"], [/Church, Frederic/, "romanticism"], [/Dahl, Johan/, "romanticism"],
  [/Bonington/, "romanticism"], [/Martin, John/, "romanticism"], [/Blake/, "romanticism"], [/Fuseli/, "romanticism"], [/Carus/, "romanticism"], [/Aivazovsky/, "romanticism", "aivazovsky", "Иван Айвазовский"],
  [/Landseer/, "romanticism", "landseer", "Эдвин Ландсир"], [/Millais/, "romanticism", "millais", "Джон Эверетт Милле"], [/Scheffer/, "romanticism"], [/Doré/, "romanticism"], [/Chassériau/, "romanticism"], [/Gros/, "romanticism"],
  [/David, Jacques|Jacques Louis David|Jacques-Louis David/, "classicism", "david", "Жак-Луи Давид"], [/Ingres/, "classicism", "ingres", "Жан Огюст Доминик Энгр"], [/Mengs/, "classicism"], [/Kauffmann/, "classicism"], [/Vien/, "classicism"],
  [/Prud'hon/, "classicism"], [/Girodet/, "romanticism"], [/Gérard/, "classicism"], [/Stubbs/, "classicism", "stubbs", "Джордж Стаббс"],
  [/Watteau/, "rococo", "watteau", "Антуан Ватто"], [/Boucher/, "rococo", "boucher", "Франсуа Буше"], [/Fragonard/, "rococo", "fragonard", "Жан Оноре Фрагонар"], [/Chardin/, "rococo", "chardin", "Жан Батист Симеон Шарден"],
  [/Tiepolo/, "rococo"], [/Canaletto/, "rococo", "canaletto", "Каналетто"], [/Guardi/, "rococo"], [/Longhi/, "rococo"], [/Bellotto/, "rococo"], [/Nattier/, "rococo"], [/Lancret/, "rococo"], [/Pater/, "rococo"], [/Greuze/, "rococo"],
  [/Gainsborough/, "rococo", "gainsborough", "Томас Гейнсборо"], [/Reynolds/, "rococo"], [/Hogarth/, "rococo"], [/Drouais/, "rococo"], [/Vigée/, "rococo"], [/Piazzetta/, "rococo"], [/La Tour, Maurice/, "rococo"], [/Perronneau/, "rococo"],
  [/Troy, Jean/, "rococo"], [/Hubert Robert|Robert, Hubert/, "rococo"], [/Zuccarelli/, "rococo"], [/Panini/, "baroque"], [/Rosalba/, "rococo"],
  [/Rembrandt/, "baroque", "rembrandt", "Рембрандт"], [/Vermeer/, "baroque", "vermeer", "Ян Вермеер"], [/Hals/, "baroque", "hals", "Франс Хальс"], [/Rubens/, "baroque", "rubens", "Питер Пауль Рубенс"], [/Dyck/, "baroque"],
  [/Velázquez|Velazquez/, "baroque", "velazquez", "Диего Веласкес"], [/Caravaggio/, "baroque", "caravaggio", "Караваджо"], [/Gentileschi/, "baroque", "gentileschi", "Артемизия Джентилески"], [/Claesz/, "baroque", "claesz", "Питер Клас"],
  [/Heda/, "baroque", "heda", "Виллем Клас Хеда"], [/Ruysch/, "baroque", "ruysch", "Рахель Рюйш"], [/Poussin/, "baroque"], [/Lorrain/, "baroque"], [/Zurbarán/, "baroque"], [/Ribera/, "baroque"], [/Murillo/, "baroque"],
  [/La Tour, Georges|Georges de La Tour/, "baroque"], [/Steen/, "baroque"], [/Ruisdael/, "baroque"], [/Hobbema/, "baroque"], [/Cuyp/, "baroque"], [/Van Goyen|van Goyen/, "baroque"], [/Hooch/, "baroque"], [/Ter Borch|ter Borch/, "baroque"],
  [/Metsu/, "baroque"], [/Dou/, "baroque"], [/Ostade/, "baroque"], [/Teniers/, "baroque"], [/Jordaens/, "baroque"], [/Carracci/, "baroque"], [/Reni/, "baroque"], [/Caravaggist/, "baroque"], [/Sweerts/, "baroque"], [/Maes/, "baroque"],
  [/Fabritius/, "baroque"], [/Honthorst/, "baroque"], [/Valentin de Boulogne/, "baroque"], [/Rosa, Salvator|Salvator Rosa/, "baroque"], [/Guercino/, "baroque"], [/Domenichino/, "baroque"], [/Bernini/, "baroque"], [/Preti/, "baroque"],
  [/Aelbert Cuyp/, "baroque"], [/Kalf/, "baroque"], [/Weenix/, "baroque"], [/Hondecoeter/, "baroque"], [/Van Dyck/, "baroque"], [/Snyders/, "baroque"], [/Fyt/, "baroque"], [/Brueghel/, "baroque"],
];
function byDate(o, jp) {
  const y = o.y0 || o.y1 || 0;
  if (jp) return y >= 1800 && y <= 1900 ? "ukiyoe" : "japonism";
  if (y < 1400) return "medieval";
  if (y < 1600) return "renaissance";
  if (y < 1700) return "baroque";
  if (y < 1770) return "rococo";
  if (y < 1800) return "classicism";
  if (y < 1840) return "romanticism";
  if (y < 1865) return "realism";
  if (y < 1886) return "impressionism";
  return "postimpressionism";
}
const JP_UKIYOE = /Hokusai|Hiroshige|Utamaro|Shunshō|Shunsho|Hokuba|Kuniyoshi|Toyokuni|Kiyonaga|Harunobu|Sharaku|Eishi|Kunisada|Yoshitoshi|Eisen|Toyohiro/;

/* ---------- 4. жанр ---------- */
const GENRE_RULES = [
  ["portrait", /portrait|self-portrait|sitter|\bman\b|\bwoman\b|lady|gentleman|\bgirl\b|\bboy\b|young woman|madame|mrs\.|monsieur|countess|princess|prince\b|duke|duchess|king|queen/i],
  ["stilllife", /still life|flowers|fruit|vanitas|bouquet/i],
  ["marine", /\bsea\b|seas\b|ship|boat|harbor|harbour|marine|coast|wave|seascape/i],
  ["winter", /winter|snow|ice\b|skating/i],
  ["night", /night|nocturne|moon|evening|dusk/i],
  ["religious", /saint|virgin|madonna|christ|crucifix|holy|angel|biblical|adoration|annunciation|nativity|apostle|st\. |magdalen|jerome|francis|entombment|lamentation|assumption|sacra|madonna/i],
  ["myth", /venus|cupid|apollo|diana|bacchus|nymph|mytholog|jupiter|hercules|psyche|leda|narcissus|orpheus|andromeda|europa|minerva|mercury|satyr|goddess|danae/i],
  ["history", /battle|siege|army|war|soldiers|history|napoleon|caesar|death of|triumph|conquest/i],
  ["animals", /horse|dog|cattle|cow|sheep|bird|deer|animal|cat\b|lion|tiger|monkey|fish/i],
  ["city", /\bcity|street|paris|venice|london|\btown|square|café|cafe|boulevard|bridge|market|harbor view/i],
  ["landscape", /landscape|view|forest|mountain|trees|field|garden|valley|river|meadow|village|lake|hills|path|road|woodland/i],
  ["depressive", /death|dying|funeral|melanchol|grief|mourn|ruin/i],
  ["cheerful", /dance|dancing|feast|festival|music|picnic|party|carnival|fête|celebration|children playing/i],
];
function genresOf(o, jp) {
  const hay = [o.title, ...(o.tags || []), o.name].join(" | ");
  const g = [];
  for (const [k, re] of GENRE_RULES) if (re.test(hay) && !g.includes(k)) g.push(k);
  if (jp && /actor|bijin|beauty|courtesan/i.test(hay) && !g.includes("portrait")) g.unshift("portrait");
  if (!g.length) g.push(/portrait/i.test(o.title) ? "portrait" : "genre");
  return g.filter((x) => x !== "genre").slice(0, 3).concat(g.includes("genre") ? ["landscape"] : []).slice(0, 3);
}

/* ---------- 5. сборка ---------- */
// Существующие картины каталога, надёжно совпавшие с объектами Met (тот же художник и та же работа): к ним привязывается ссылка на изображение.
const CATALOG_MATCH = { "vanitas-claesz": 435904, "boucher-venus": 435739, "chardin-soap": 435888, "horse-fair": 435702, "card-players": 435868,
  "cypress": 436535, "great-wave": 36491, "sudden-shower": 36461, "dance-class": 438817, "red-fuji": 36490, "mont-sainte-victoire": 435878 };
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

function cleanArtist(a) { a = String(a || "").replace(/[\u3000-\u9fff\uf900-\ufaff]+/g, "").replace(/\s+/g, " ").trim(); return /^(unidentified( artist)?|unknown.*|japan|japanese.*)$/i.test(a) ? "Неизвестный художник" : a; }
function artistRu(rule, o) { return rule && rule[3] ? rule[3] : cleanArtist(o.artist) || "Неизвестный художник"; }

async function main() {
  const list = await candidates();
  const objs = await objects(list);
  const rows = [];
  const MATCHED = new Set(Object.values(CATALOG_MATCH));
  for (const c of list) {
    const o = objs[c.id]; if (!o || !o.pd || !o.img) continue;
    // Совпавшие с прежним каталогом объекты Met тоже входят в манифест как обычные записи met-<id> (каталог теперь строится только из Met)
    if (/frame|drawing|study for|design for|fragment|fan|book|quilt|cover|jar|piece|strip|length|design/i.test(o.name || "")) continue;
    if (/fragment|drawing|sketch|study for|design for|preliminary/i.test(o.title || "")) continue;
    if ((o.y0 || 0) > 1945) continue;
    const artist = cleanArtist(o.artist);
    const rule = ARTIST_RULES.find((r) => r[0].test(artist));
    let mv;
    if (c.jp) mv = c.print || /print/i.test(o.name || "") || JP_UKIYOE.test(artist + " " + (o.bio || "")) || /ukiyo/i.test(o.medium || "") ? "ukiyoe" : "japonism";
    else if (rule && rule[1]) mv = rule[1];
    else mv = byDate(o, false);
    if (c.jp && /Hokusai|Hiroshige|Utamaro|Shunsh/.test(artist)) mv = "ukiyoe";
    if (c.print && mv !== "ukiyoe") continue; // японские гравюры берём только укиё-э
    rows.push({ c, o, mv, rule, artist });
  }
  // Баланс по направлениям: не больше CAP на направление, сначала highlights, потом по id (детерминированно)
  const byMv = {};
  for (const r of rows) (byMv[r.mv] ||= []).push(r);
  const CAP = { ukiyoe: 170, renaissance: 170, baroque: 190, rococo: 110, classicism: 60, romanticism: 110, realism: 150, impressionism: 140, postimpressionism: 110, symbolism: 40, modern: 20, medieval: 70, japonism: 120, expressionism: 20, fauvism: 8, futurism: 8, cubism: 8, abstractionism: 8, surrealism: 8, popart: 8 };
  const picked = [];
  for (const [mv, arr] of Object.entries(byMv)) {
    arr.sort((a, b) => (b.o.hl ? 1 : 0) - (a.o.hl ? 1 : 0) || a.c.id - b.c.id);
    // не больше 12 работ одного автора, чтобы не было перекоса
    const per = {}, out = [];
    const lim = mv === "japonism" ? 6 : 14;
    for (const r of arr) { const k = /Неизвестный/.test(r.artist) || !r.artist ? "?anon" + (mv === "japonism" ? "" : r.c.id) : r.artist; if ((per[k] = (per[k] || 0) + 1) > (k === "?anon" ? 8 : lim)) continue; out.push(r); if (out.length >= (CAP[mv] || 50)) break; }
    picked.push(...out);
  }
  // совпавшие с прежним каталогом объекты добавляем всегда, даже если их отсёк лимит на автора
  for (const r of rows) if (MATCHED.has(r.c.id) && !picked.includes(r)) picked.push(r);
  console.log("Кандидатов с изображениями:", rows.length, "отобрано:", picked.length);
  const counts = {}; picked.forEach((r) => counts[r.mv] = (counts[r.mv] || 0) + 1); console.log(counts);

  if (ARG.dry) return;
  // размеры изображений (нужны для пропорций) — только заголовок? Размер узнаём из JPEG-заголовка, качаем первые килобайты
  const dims = await cached("dims.json", () => ({}));
  let di = 0; const need = picked.filter((r) => !dims[r.c.id]);
  async function dw() { while (di < need.length) { const r = need[di++]; const d = await jpegSize(r.o.img); if (d) dims[r.c.id] = d; await sleep(40); } }
  await Promise.all(Array.from({ length: 6 }, dw));
  fs.writeFileSync(path.join(CACHE, "dims.json"), JSON.stringify(dims));
  writeOut(picked, dims, counts);
}

async function jpegSize(url) {
  try {
    const r = await fetch(url, { headers: { Range: "bytes=0-262143", "User-Agent": UA } });
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  } catch {}
  return null;
}

function writeOut(picked, dims, counts) {
  const items = picked.map(({ c, o, mv, rule, artist }) => {
    const d = dims[c.id]; const ar = d ? +(d[0] / d[1]).toFixed(3) : 1;
    const g = genresOf(o, c.jp);
    return { id: "met-" + c.id, t: o.title || "Без названия", a: artistRu(rule, o), ak: rule && rule[2] || "", y: o.date || "", m: mv, g, u: o.img.replace(MUSEUM_PREFIX, "").replace(/\.jpg$/, ""), ar, y0: o.y0 || 0, hl: o.hl ? 1 : 0, p: c.print ? 1 : 0, b: o.bio || "", md: o.medium || "" };
  });
  items.sort((a, b) => a.m.localeCompare(b.m) || a.id.localeCompare(b.id, "en", { numeric: true }));
  let body = "// СГЕНЕРИРОВАНО tools/fetch-museum.mjs — не править руками.\n" +
    "// Музейные картины (The Metropolitan Museum of Art, Open Access, CC0): только метаданные и ссылки на изображения.\n" +
    "// Поля: id, t — название (оригинал), a — художник, ak — id художника каталога (если совпал), y — дата, m — направление, g — жанры,\n" +
    "// u — путь изображения без «.jpg» (полный URL: https://images.metmuseum.org/CRDImages/ + u + '.jpg'), ar — ширина/высота, y0 — год начала, hl — highlight, p — гравюра.\n" +
    "export const MUSEUM_BASE = \"https://images.metmuseum.org/CRDImages/\";\n" +
    "export const MUSEUM_COUNTS = " + JSON.stringify(counts) + ";\n" +
    "export const MUSEUM = [\n" + items.map((x) => JSON.stringify(x)).join(",\n") + "\n];\n";
  const match = {};
  for (const [cid, oid] of Object.entries(CATALOG_MATCH)) if (items.some((x) => x.id === "met-" + oid)) match[cid] = "met-" + oid;
  body = body.replace("export const MUSEUM = [", "// MUSEUM_MATCH: прежний id каталога -> запись Met той же работы (для старых ссылок)\nexport const MUSEUM_MATCH = " + JSON.stringify(match) + ";\nexport const MUSEUM = [");
  fs.writeFileSync(OUT, body);
  console.log("Записано", path.relative(ROOT, OUT), (body.length / 1024).toFixed(0) + " КБ,", items.length, "картин");
}
main().catch((e) => { console.error(e); process.exit(1); });
