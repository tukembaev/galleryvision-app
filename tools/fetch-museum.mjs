// Сборка манифеста музейных картин (Met Open Access). Запуск: node tools/fetch-museum.mjs [--refresh] [--target=3500]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import readline from "node:readline";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = process.env.MUSEUM_CACHE || path.join(ROOT, "..", ".museum-cache");
const OUT = path.join(ROOT, "assets", "js", "catalog", "museum.js");
const ARG = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? true] : [a, true]; }));
const TARGET = +(ARG.target || 3000);
const IMG_WORKERS = 1;
const IMG_SLEEP_MS = 65;
const MUSEUM_PREFIX = "https://images.metmuseum.org/CRDImages/";
const UA = "GalleryVision-manifest/1.0 (educational project; build-time)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(CACHE, { recursive: true });

const STATS = { dupPrints: 0, copies: 0, quality: 0, beforeAnchors: {} };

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

const EU_DEPS = ["European Paintings", "Robert Lehman Collection", "Modern and Contemporary Art", "The Cloisters", "Medieval Art", "The American Wing"];

async function candidates() {
  return cached("candidates-v3.json", async () => {
    const csvPath = path.join(CACHE, "MetObjects.csv");
    if (ARG.refresh || !fs.existsSync(csvPath)) {
      console.log("Скачиваю MetObjects.csv (~300 МБ)…");
      const r = await fetch("https://github.com/metmuseum/openaccess/raw/master/MetObjects.csv", { headers: { "User-Agent": UA }, redirect: "follow" });
      if (!r.ok) throw new Error("CSV: HTTP " + r.status);
      const tmp = csvPath + ".part";
      const out = fs.createWriteStream(tmp);
      let n = 0;
      for await (const chunk of r.body) { out.write(chunk); n += chunk.length; if (n % (50 << 20) < chunk.length) console.log("  CSV:", (n / (1 << 20)).toFixed(0), "МБ"); }
      await new Promise((res, rej) => out.end((e) => e ? rej(e) : res()));
      fs.renameSync(tmp, csvPath);
      console.log("  CSV готов:", (n / (1 << 20)).toFixed(1), "МБ");
    }
    const out = []; let H = null;
    for await (const r of csvRecords(csvPath)) {
      if (!H) { H = r.map((h) => h.replace(/^\uFEFF/, "")); continue; }
      if (r.length < 10) continue; const o = Object.fromEntries(H.map((h, i) => [h, r[i]]));
      if (o["Is Public Domain"] !== "True") continue;
      const dep = o.Department, cls = o.Classification, cul = o.Culture || "";
      const eu = EU_DEPS.includes(dep) && /Painting/.test(cls);
      const jp = dep === "Asian Art" && /^Japan/.test(cul) && (/Painting/.test(cls) || /Print/.test(cls));
      if (eu || jp) out.push({ id: +o["Object ID"], jp, print: /Print/.test(cls), dep });
    }
    return out;
  });
}

async function csvMetaMap(wantIds) {
  const want = new Set(wantIds);
  const csvPath = path.join(CACHE, "MetObjects.csv");
  const map = new Map();
  let H = null;
  for await (const r of csvRecords(csvPath)) {
    if (!H) { H = r.map((h) => h.replace(/^\uFEFF/, "")); continue; }
    if (r.length < 10) continue;
    const o = Object.fromEntries(H.map((h, i) => [h, r[i]]));
    const id = +o["Object ID"];
    if (!want.has(id)) continue;
    map.set(id, {
      pd: o["Is Public Domain"] === "True",
      title: o.Title || "", artist: o["Artist Display Name"] || "", bio: o["Artist Display Bio"] || "",
      date: o["Object Date"] || "", y0: +String(o["Object Begin Date"]).trim() || 0, y1: +String(o["Object End Date"]).trim() || 0,
      medium: o.Medium || "", name: o["Object Name"] || "", dept: o.Department || "", culture: o.Culture || "",
      nat: o["Artist Nationality"] || "", hl: o["Is Highlight"] === "True",
      wd: (o["Object Wikidata URL"] || "").split("/").pop(), awd: (o["Artist Wikidata URL"] || "").split("/").pop(), tags: [],
    });
    if (map.size >= want.size) break;
  }
  return map;
}

async function seedCacheFromManifest(cache, meta, sk) {
  if (!fs.existsSync(OUT) || ARG.refresh) return;
  const mod = await import(pathToFileURL(OUT).href + "?seed=" + Date.now());
  for (const x of mod.MUSEUM || []) {
    const id = +String(x.id).slice(4);
    const m = meta.get(id);
    const img = x.u ? (x.u.startsWith("http") ? x.u : MUSEUM_PREFIX + x.u + (/\.jpe?g$/i.test(x.u) ? "" : ".jpg")) : "";
    if (!img) continue;
    cache[sk(id)] = {
      ...(m || {}), pd: true, img,
      title: x.t || m?.title, artist: m?.artist, bio: x.b || m?.bio, date: x.y || m?.date,
      y0: x.y0 ?? m?.y0, medium: x.md || m?.medium, dept: x.dp || m?.dept,
      nat: x.nt || m?.nat, hl: x.hl ? true : m?.hl,
      tags: x.tg || m?.tags || [], wd: x.wd || m?.wd, awd: x.awd || m?.awd,
    };
  }
}

/** Только img+tags по API для уже отобранных id (не для всего пула кандидатов). */
async function hydrateImages(ids, meta) {
  const f = path.join(CACHE, "objects.json");
  const cache = !ARG.refresh && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  const sk = (id) => String(id);
  const good = (v) => v && v.pd && v.img;
  for (const k of Object.keys(cache)) if (!good(cache[k])) delete cache[k];
  await seedCacheFromManifest(cache, meta, sk);

  const todo = [...new Set(ids)].filter((id) => !good(cache[sk(id)]));
  console.log("  API img:", todo.length, "запросов (в кэше:", ids.length - todo.length + ")");
  let qi = 0, got = 0;
  async function worker() {
    while (qi < todo.length) {
      const id = todo[qi++];
      const m = meta.get(id);
      if (!m?.pd) continue;
      const j = await getJSON("https://collectionapi.metmuseum.org/public/collection/v1/objects/" + id);
      const img = j?.primaryImageSmall || "";
      if (!img) continue;
      got++;
      cache[sk(id)] = {
        ...m, img, hl: j?.isHighlight || m.hl,
        tags: (j?.tags || []).map((t) => t.term).slice(0, 16),
        wd: (j?.objectWikidata_URL || "").split("/").pop() || m.wd || "",
        awd: (j?.artistWikidata_URL || "").split("/").pop() || m.awd || "",
      };
      if (got % 150 === 0) { fs.writeFileSync(f, JSON.stringify(cache)); console.log("    ", got, "img"); }
      await sleep(IMG_SLEEP_MS);
    }
  }
  if (IMG_WORKERS <= 1) await worker();
  else await Promise.all(Array.from({ length: IMG_WORKERS }, worker));
  fs.writeFileSync(f, JSON.stringify(cache));
  const out = {};
  for (const [k, v] of Object.entries(cache)) if (good(v)) out[+k] = v;
  return out;
}

function attachObj(o) {
  if (!o) return o;
  return { ...o, hl: o.hl === true || o.hl === 1 };
}

function capAtTarget(arr, keepIds, n) {
  const keep = arr.filter((r) => keepIds.has("met-" + r.c.id));
  const rest = arr.filter((r) => !keepIds.has("met-" + r.c.id));
  return [...keep, ...rest].slice(0, Math.max(n, keep.length));
}

const ARTIST_RULES = [
  [/Giotto|Duccio|Simone Martini|Lorenzetti|Gaddi|Daddi|Martini|Segna di|Lippo Memmi|Traini|Orcagna|Cione|Paolo Veneziano|Lorenzetti|Master of Saint Francis|Berlinghiero|Guido da Siena|Pacino|Ugolino|Bartolo di Fredi|Taddeo di Bartolo|Spinello|Niccol|Giovanni da Milano|Altichiero|Guariento|Lorenzo Monaco|Gentile da Fabriano|Maso di Banco|Bulgarini|Andrea di Bartolo|Stefano|Cenni di|Allegretto|Giovanni del Biondo|Giottino|Jacopo di Cione|Nardo/, "medieval"],
  [/Bouts|Memling|Eyck|Weyden|Christus|David, Gerard|Gerard David|Campin|Bruegel the Elder|Bosch|Massys, Quinten|Marmion|Bouts/, "renaissance"],
  [/Monet(?!-)/i, "impressionism", "monet", "Клод Моне"], [/Renoir/i, "impressionism", "renoir", "Пьер Огюст Ренуар"], [/Degas/i, "impressionism", "degas", "Эдгар Дега"],
  [/Pissarro/i, "impressionism", "pissarro", "Камиль Писсарро"], [/Sisley/i, "impressionism"], [/Morisot/i, "impressionism", "morisot", "Берта Моризо"], [/Caillebotte/i, "impressionism", "caillebotte", "Гюстав Кайботт"],
  [/Manet/i, "impressionism", "manet", "Эдуар Мане"], [/Bazille/i, "impressionism"], [/Cassatt/i, "impressionism", "cassatt", "Мэри Кэссат"], [/Boudin/i, "impressionism"], [/Jongkind/i, "impressionism"],
  [/van Gogh/i, "postimpressionism", "vangogh", "Винсент Ван Гог"], [/Cézanne|Cezanne/i, "postimpressionism", "cezanne", "Поль Сезанн"], [/Gauguin/i, "postimpressionism", "gauguin", "Поль Гоген"],
  [/Seurat/i, "postimpressionism", "seurat", "Жорж Сёра"], [/Signac/i, "postimpressionism"], [/Toulouse/i, "postimpressionism", "toulouse", "Анри де Тулуз-Лотрек"], [/Rousseau \(le Douanier\)|Henri Rousseau/i, "postimpressionism", "rousseau", "Анри Руссо"],
  [/Cross \(Henri|Henri-Edmond Cross/i, "postimpressionism"], [/Bernard, Émile/i, "postimpressionism"],
  [/Redon/i, "symbolism", "redon", "Одилон Редон"], [/Moreau, Gustave|Gustave Moreau/i, "symbolism"], [/Puvis/i, "symbolism"], [/Böcklin|Boecklin/i, "symbolism", "bocklin", "Арнольд Бёклин"], [/Khnopff/i, "symbolism"],
  [/Burne-Jones/i, "romanticism"], [/Ranson/i, "symbolism"], [/Hodler/i, "symbolism"], [/Aman-Jean/i, "symbolism"], [/Carrière/i, "symbolism"], [/Hammershøi|Hammershoi/i, "symbolism", "hammershoi", "Вильгельм Хаммерсхёй"],
  [/Inness/i, "symbolism"], [/Blakelock/i, "symbolism"], [/Twachtman/i, "impressionism"],
  [/Klimt/i, "modern", "klimt", "Густав Климт"], [/Mucha/i, "modern", "mucha", "Альфонс Муха"], [/Whistler/i, "impressionism", "whistler", "Джеймс Уистлер"],
  [/Modigliani/i, "expressionism", "modigliani", "Амедео Модильяни"], [/Munch/i, "expressionism", "munch", "Эдвард Мунк"], [/Boccioni/i, "futurism", "boccioni", "Умберто Боччони"],
  [/Matisse/i, "fauvism", "matisse", "Анри Матисс"], [/Derain/i, "fauvism", "derain", "Андре Дерен"],
  [/Corot/i, "realism"], [/Courbet/i, "realism", "courbet", "Гюстав Курбе"], [/Millet/i, "realism", "millet", "Жан-Франсуа Милле"], [/Daumier/i, "realism"], [/Rousseau, Théodore|Théodore Rousseau/i, "realism"],
  [/Daubigny/i, "realism"], [/Dupré/i, "realism"], [/Diaz de la Peña/i, "realism"], [/Troyon/i, "realism"], [/Breton, Jules|Jules Breton/i, "realism"], [/Bonheur/i, "realism", "rosa", "Роза Бонёр"], [/Bastien-Lepage/i, "realism"],
  [/Mauve/i, "realism"], [/Israëls/i, "realism"], [/Maris/i, "realism"], [/Leibl/i, "realism"], [/Eakins/i, "realism"], [/Homer/i, "realism", "homer", "Уинслоу Хомер"], [/Sargent/i, "realism", "sargent", "Джон Сингер Сарджент"], [/Fantin-Latour/i, "realism"],
  [/Meissonier/i, "realism"], [/Gérôme/i, "classicism"], [/Cabanel/i, "classicism"], [/Bouguereau/i, "classicism"], [/Leighton/i, "romanticism"], [/Tissot/i, "realism"], [/Stevens, Alfred/i, "realism"], [/Boldini/i, "impressionism"],
  [/Zorn/i, "impressionism"], [/Sorolla/i, "impressionism"], [/Chase/i, "impressionism"], [/Hassam/i, "impressionism"], [/De Nittis/i, "impressionism"],
  [/Cole, Thomas|Frederic Edwin Church|Church, Frederic|Bierstadt|Kensett|Heade|Moran|Cropsey|Colman|Dahl, Johan/i, "romanticism"],
  [/Goya/i, "romanticism", "goya", "Франсиско Гойя"], [/Delacroix/i, "romanticism", "delacroix", "Эжен Делакруа"], [/Géricault|Gericault/i, "romanticism", "gericault", "Теодор Жерико"], [/Turner/i, "romanticism", "turner", "Уильям Тёрнер"],
  [/Constable/i, "romanticism", "constable", "Джон Констебл"], [/Friedrich/i, "romanticism", "friedrich", "Каспар Давид Фридрих"], [/Cole, Thomas/i, "romanticism"], [/Church, Frederic/i, "romanticism"], [/Dahl, Johan/i, "romanticism"],
  [/Bonington/i, "romanticism"], [/Martin, John/i, "romanticism"], [/Blake/i, "romanticism"], [/Fuseli/i, "romanticism"], [/Carus/i, "romanticism"], [/Aivazovsky/i, "romanticism", "aivazovsky", "Иван Айвазовский"],
  [/Landseer/i, "romanticism", "landseer", "Эдвин Ландсир"], [/Millais/i, "romanticism", "millais", "Джон Эверетт Милле"], [/Scheffer/i, "romanticism"], [/Doré/i, "romanticism"], [/Chassériau/i, "romanticism"], [/Gros/i, "romanticism"],
  [/David, Jacques|Jacques Louis David|Jacques-Louis David/i, "classicism", "david", "Жак-Луи Давид"], [/Ingres/i, "classicism", "ingres", "Жан Огюст Доминик Энгр"], [/Mengs/i, "classicism"], [/Kauffmann/i, "classicism"], [/Vien/i, "classicism"],
  [/Prud'hon/i, "classicism"], [/Girodet/i, "romanticism"], [/Gérard/i, "classicism"], [/Stubbs/i, "classicism", "stubbs", "Джордж Стаббс"],
  [/Copley|Peale|West, Benjamin|Johnson, Eastman|Trumbull/i, "classicism"],
  [/Watteau/i, "rococo", "watteau", "Антуан Ватто"], [/Boucher/i, "rococo", "boucher", "Франсуа Буше"], [/Fragonard/i, "rococo", "fragonard", "Жан Оноре Фрагонар"], [/Chardin/i, "rococo", "chardin", "Жан Батист Симеон Шарден"],
  [/Tiepolo/i, "rococo"], [/Canaletto/i, "rococo", "canaletto", "Каналетто"], [/Guardi/i, "rococo"], [/Longhi/i, "rococo"], [/Bellotto/i, "rococo"], [/Nattier/i, "rococo"], [/Lancret/i, "rococo"], [/Pater/i, "rococo"], [/Greuze/i, "rococo"],
  [/Gainsborough/i, "rococo", "gainsborough", "Томас Гейнсборо"], [/Reynolds/i, "rococo"], [/Hogarth/i, "rococo"], [/Drouais/i, "rococo"], [/Vigée/i, "rococo"], [/Piazzetta/i, "rococo"], [/La Tour, Maurice/i, "rococo"], [/Perronneau/i, "rococo"],
  [/Troy, Jean/i, "rococo"], [/Hubert Robert|Robert, Hubert/i, "rococo"], [/Zuccarelli/i, "rococo"], [/Panini/i, "baroque"], [/Rosalba/i, "rococo"],
  [/Rembrandt/i, "baroque", "rembrandt", "Рембрандт"], [/Vermeer/i, "baroque", "vermeer", "Ян Вермеер"], [/Hals/i, "baroque", "hals", "Франс Хальс"], [/Rubens/i, "baroque", "rubens", "Питер Пауль Рубенс"], [/Dyck/i, "baroque"],
  [/Velázquez|Velazquez/i, "baroque", "velazquez", "Диего Веласкес"], [/Caravaggio/i, "baroque", "caravaggio", "Караваджо"], [/Gentileschi/i, "baroque", "gentileschi", "Артемизия Джентилески"], [/Claesz/i, "baroque", "claesz", "Питер Клас"],
  [/Heda/i, "baroque", "heda", "Виллем Клас Хеда"], [/Ruysch/i, "baroque", "ruysch", "Рахель Рюйш"], [/Poussin/i, "baroque"], [/Lorrain/i, "baroque"], [/Zurbarán/i, "baroque"], [/Ribera/i, "baroque"], [/Murillo/i, "baroque"],
  [/El Greco/i, "renaissance", "elgreco", "Эль Греко"], [/Titian/i, "renaissance", "titian", "Тициан"], [/Botticelli/i, "renaissance", "botticelli", "Сандро Боттичелли"],
  [/La Tour, Georges|Georges de La Tour/i, "baroque"], [/Steen/i, "baroque"], [/Ruisdael/i, "baroque"], [/Hobbema/i, "baroque"], [/Cuyp/i, "baroque"], [/Van Goyen|van Goyen/i, "baroque"], [/Hooch/i, "baroque"], [/Ter Borch|ter Borch/i, "baroque"],
  [/Metsu/i, "baroque"], [/Dou/i, "baroque"], [/Ostade/i, "baroque"], [/Teniers/i, "baroque"], [/Jordaens/i, "baroque"], [/Carracci/i, "baroque"], [/Reni/i, "baroque"], [/Caravaggist/i, "baroque"], [/Sweerts/i, "baroque"], [/Maes/i, "baroque"],
  [/Fabritius/i, "baroque"], [/Honthorst/i, "baroque"], [/Valentin de Boulogne/i, "baroque"], [/Rosa, Salvator|Salvator Rosa/i, "baroque"], [/Guercino/i, "baroque"], [/Domenichino/i, "baroque"], [/Bernini/i, "baroque"], [/Preti/i, "baroque"],
  [/Aelbert Cuyp/i, "baroque"], [/Kalf/i, "baroque"], [/Weenix/i, "baroque"], [/Hondecoeter/i, "baroque"], [/Van Dyck/i, "baroque"], [/Snyders/i, "baroque"], [/Fyt/i, "baroque"], [/Brueghel/i, "baroque"],
];

const ANCHOR_AK = new Set(["monet", "rembrandt", "vermeer", "velazquez", "goya", "manet", "degas", "cezanne", "vangogh", "gauguin", "seurat", "renoir", "pissarro", "courbet", "millet",
  "delacroix", "ingres", "david", "turner", "constable", "friedrich", "elgreco", "titian", "botticelli", "hals", "rubens", "watteau", "fragonard", "sargent", "homer", "cassatt", "whistler"]);
const ANCHOR_RE = [
  ["Monet", "monet"], ["Rembrandt", "rembrandt"], ["Vermeer", "vermeer"], ["Velázquez|Velazquez", "velazquez"], ["Goya", "goya"], ["Manet", "manet"], ["Degas", "degas"],
  ["Cézanne|Cezanne", "cezanne"], ["van Gogh", "vangogh"], ["Gauguin", "gauguin"], ["Seurat", "seurat"], ["Renoir", "renoir"], ["Pissarro", "pissarro"], ["Courbet", "courbet"], ["Millet", "millet"],
  ["Corot", "corot"], ["Delacroix", "delacroix"], ["Ingres", "ingres"], ["Jacques-Louis David|Jacques Louis David", "david"], ["Turner", "turner"], ["Constable", "constable"], ["Friedrich", "friedrich"],
  ["El Greco", "elgreco"], ["Titian", "titian"], ["Botticelli", "botticelli"], ["Bruegel the Elder|Pieter Bruegel", "bruegel"], ["Hals", "hals"], ["Rubens", "rubens"], ["Poussin", "poussin"],
  ["Watteau", "watteau"], ["Fragonard", "fragonard"], ["Hokusai", "hokusai"], ["Hiroshige", "hiroshige"], ["Utamaro", "utamaro"], ["Sargent", "sargent"], ["Homer", "homer"], ["Cassatt", "cassatt"], ["Whistler", "whistler"],
];

function anchorKey(r) {
  if (r.rule && r.rule[2] && ANCHOR_AK.has(r.rule[2])) return r.rule[2];
  const hay = r.artist + " " + (r.o.bio || "");
  for (const [re, k] of ANCHOR_RE) if (new RegExp(re, "i").test(hay)) return k;
  return null;
}

function americanMv(o, rule, y) {
  if (rule && rule[1]) return rule[1];
  if (y >= 1770) return y < 1820 ? "rococo" : "classicism";
  return byDate(o, false);
}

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

const CATALOG_MATCH = { "vanitas-claesz": 435904, "boucher-venus": 435739, "chardin-soap": 435888, "horse-fair": 435702, "card-players": 435868,
  "cypress": 436535, "great-wave": 36491, "sudden-shower": 36461, "dance-class": 438817, "red-fuji": 36490, "mont-sainte-victoire": 435878 };
const MATCHED = new Set(Object.values(CATALOG_MATCH));

const COPY_ARTIST = /^(copy after|after |follower of|workshop of|circle of|style of|manner of|imitator of|attributed to)/i;
const COPY_TITLE = /^(copy after|after )/i;

function cleanArtist(a) { a = String(a || "").replace(/[\u3000-\u9fff\uf900-\ufaff]+/g, "").replace(/\s+/g, " ").trim(); return /^(unidentified( artist)?|unknown.*|japan|japanese.*)$/i.test(a) ? "Неизвестный художник" : a; }
function artistRu(rule, o) { return rule && rule[3] ? rule[3] : cleanArtist(o.artist) || "Неизвестный художник"; }

function printKey(o, artist) {
  let t = String(o.title || "").replace(/, from the series.*$/i, "").replace(/\(.*Fugaku.*\)/i, "").replace(/also known as.*$/i, "");
  t = t.replace(/[^a-z0-9а-яё]+/gi, " ").toLowerCase().trim().slice(0, 90);
  return (artist || "").toLowerCase() + "|" + t;
}

function loadKeepIds() {
  if (!fs.existsSync(OUT)) return new Set();
  const body = fs.readFileSync(OUT, "utf8");
  return new Set([...body.matchAll(/"id":"(met-\d+)"/g)].map((m) => m[1]));
}

function cmp(a, b) { return (b.o.hl ? 1 : 0) - (a.o.hl ? 1 : 0) || a.c.id - b.c.id; }

const CAP_BASE = { ukiyoe: 170, renaissance: 170, baroque: 190, rococo: 110, classicism: 60, romanticism: 110, realism: 150, impressionism: 140, postimpressionism: 110, symbolism: 40, modern: 20, medieval: 70, japonism: 120, expressionism: 20, fauvism: 8, futurism: 8, cubism: 8, abstractionism: 8, surrealism: 8, popart: 8 };
const SCALE = TARGET / 1408;
const CAP = Object.fromEntries(Object.entries(CAP_BASE).map(([k, v]) => [k, Math.max(v, Math.round(v * SCALE))]));

function isPrint(r) { return r.c.print || r.c.jp && (r.mv === "ukiyoe" || r.mv === "japonism") && (r.c.print || /print|ukiyo/i.test(r.o.medium || "")); }

function pickRows(rows, keepIds, maxTarget = TARGET) {
  const byId = new Map(rows.map((r) => [r.c.id, r]));
  const chosen = new Map();
  const add = (r, reason) => { if (r && !chosen.has(r.c.id)) chosen.set(r.c.id, r); };

  for (const id of keepIds) {
    const n = +id.slice(4);
    if (byId.has(n)) add(byId.get(n)); else console.warn("KEEP id нет среди кандидатов:", id);
  }
  for (const r of rows) if (MATCHED.has(r.c.id)) add(r);

  const byAnchor = {};
  for (const r of rows) {
    const ak = anchorKey(r);
    if (!ak) continue;
    (byAnchor[ak] ||= []).push(r);
  }
  for (const arr of Object.values(byAnchor)) {
    arr.sort(cmp);
    let n = 0;
    for (const r of arr) { if (n >= 24) break; if (!chosen.has(r.c.id)) { add(r); n++; } }
  }

  const mvCount = {};
  const perArtist = {};
  const sorted = [...rows].sort(cmp);
  for (const r of sorted) {
    if (chosen.size >= maxTarget) break;
    if (chosen.has(r.c.id)) continue;
    const mv = r.mv;
  if ((mvCount[mv] || 0) >= (CAP[mv] || Math.round(80 * SCALE))) continue;
    const ak = anchorKey(r);
    const lim = ak && ANCHOR_AK.has(ak) ? 24 : (mv === "japonism" ? 6 : 14);
    const pk = ak || (/Неизвестный/.test(r.artist) ? "?anon" + r.c.id : r.artist);
    if ((perArtist[pk] || 0) >= lim) continue;
    const prints = [...chosen.values()].filter(isPrint).length;
    if (isPrint(r) && prints / Math.max(chosen.size + 1, 1) > 0.18) continue;
    add(r);
    mvCount[mv] = (mvCount[mv] || 0) + 1;
    perArtist[pk] = (perArtist[pk] || 0) + 1;
  }

  while (chosen.size < Math.min(maxTarget, rows.length)) {
    let moved = false;
    for (const r of sorted) {
      if (chosen.has(r.c.id)) continue;
      const prints = [...chosen.values()].filter(isPrint).length;
      if (isPrint(r) && (prints + 1) / (chosen.size + 1) > 0.18) continue;
      add(r); moved = true; break;
    }
    if (!moved) break;
  }
  return [...chosen.values()];
}

async function main() {
  const keepIds = loadKeepIds();
  if (keepIds.size) console.log("Сохраняем существующие id:", keepIds.size);

  let OLD = [];
  if (fs.existsSync(OUT)) {
    const mod = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
    OLD = mod.MUSEUM || [];
  }
  for (const [, key] of ANCHOR_RE) {
    const re = ANCHOR_RE.find(([, k]) => k === key)[0];
    STATS.beforeAnchors[key] = OLD.filter((x) => x.ak === key || new RegExp(re, "i").test(x.a)).length;
  }

  let list = await candidates();
  for (const id of keepIds) {
    const n = +id.slice(4);
    if (!list.some((c) => c.id === n)) list.push({ id: n, jp: false, print: false, dep: "" });
  }
  for (const x of OLD) {
    const n = +String(x.id).slice(4);
    if (!list.some((c) => c.id === n)) list.push({ id: n, jp: String(x.id).includes("met-36"), print: x.p === 1, dep: x.dp || "" });
  }
  console.log("CSV: метаданные…");
  const meta = await csvMetaMap(list.map((c) => c.id));
  console.log("  CSV:", meta.size, "/", list.length);

  const rows = [];
  const printCanon = new Map();

  const oldByNum = new Map(OLD.map((x) => [+String(x.id).slice(4), x]));
  for (const c of list) {
    const ox = oldByNum.get(c.id);
    const o = meta.get(c.id) || (ox ? {
      pd: true, title: ox.t, artist: ox.a, bio: ox.b || "", date: ox.y || "", y0: ox.y0 || 0,
      medium: ox.md || "", name: "", dept: ox.dp || "", nat: ox.nt || "", hl: !!ox.hl, tags: ox.tg || [],
      wd: ox.wd || "", awd: ox.awd || "",
      img: ox.u ? MUSEUM_PREFIX + ox.u + (/\.jpe?g$/i.test(ox.u) ? "" : ".jpg") : "",
    } : null);
    if (!o || !o.pd) { STATS.quality++; continue; }
    if (/frame|drawing|study for|design for|fragment|fan|book|quilt|cover|jar|piece|strip|length|design/i.test(o.name || "")) { STATS.quality++; continue; }
    if (/fragment|drawing|sketch|study for|design for|preliminary|verso|reverse of|obverse and reverse/i.test(o.title || "")) { STATS.quality++; continue; }
    if ((o.y0 || 0) > 1945) { STATS.quality++; continue; }
    if (!o.hl && (COPY_ARTIST.test(o.artist || "") || COPY_TITLE.test(o.title || ""))) { STATS.copies++; continue; }

    const artist = cleanArtist(o.artist);
    const rule = ARTIST_RULES.find((r) => r[0].test(artist));
    let mv;
    const am = o.dept === "The American Wing" || c.dep === "The American Wing";
    if (c.jp) mv = c.print || /print/i.test(o.name || "") || JP_UKIYOE.test(artist + " " + (o.bio || "")) || /ukiyo/i.test(o.medium || "") ? "ukiyoe" : "japonism";
    else if (am) mv = americanMv(o, rule, o.y0 || o.y1 || 0);
    else if (rule && rule[1]) mv = rule[1];
    else mv = byDate(o, false);
    if (c.jp && /Hokusai|Hiroshige|Utamaro|Shunsh/.test(artist)) mv = "ukiyoe";
    if (c.print && mv !== "ukiyoe") continue;

    rows.push({ c, o: { ...o, img: "" }, mv, rule, artist, dep: o.dept || c.dep || "" });
  }

  const pickN = TARGET + Math.round(TARGET * 0.15);
  let picked = pickRows(rows, keepIds, pickN);
  console.log("К отбору с img:", picked.length, "→ цель", TARGET);
  await hydrateImages(picked.map((r) => r.c.id), meta);
  let objsFull = JSON.parse(fs.readFileSync(path.join(CACHE, "objects.json"), "utf8"));
  const obj = (id) => attachObj(objsFull[String(id)] || objsFull[id]);
  picked = picked.map((r) => ({ ...r, o: obj(r.c.id) })).filter((r) => r.o?.img);
  if (picked.length < TARGET) {
    const have = new Set(picked.map((r) => r.c.id));
    const more = [];
    for (const r of [...rows].sort(cmp)) {
      if (more.length >= (TARGET - picked.length) * 1.2) break;
      if (have.has(r.c.id) || obj(r.c.id)?.img) continue;
      more.push(r.c.id);
    }
    if (more.length) {
      console.log("  догрузка img:", more.length);
      await hydrateImages(more, meta);
      objsFull = JSON.parse(fs.readFileSync(path.join(CACHE, "objects.json"), "utf8"));
      for (const r of rows) {
        if (picked.length >= TARGET) break;
        if (have.has(r.c.id)) continue;
        const o = attachObj(objsFull[String(r.c.id)]);
        if (o?.img) { picked.push({ ...r, o }); have.add(r.c.id); }
      }
    }
  }
  picked = capAtTarget(picked, keepIds, TARGET);

  const dims = await cached("dims.json", () => ({}));
  let di = 0; const need = picked.filter((r) => !dims[r.c.id]);
  async function dw() { while (di < need.length) { const r = need[di++]; const d = await jpegSize(r.o.img); if (d) dims[r.c.id] = d; await sleep(25); } }
  await Promise.all(Array.from({ length: 4 }, dw));
  fs.writeFileSync(path.join(CACHE, "dims.json"), JSON.stringify(dims));

  const final = [];
  for (const r of picked) {
    const d = dims[r.c.id]; const ar = d ? +(d[0] / d[1]).toFixed(3) : 1;
    if (ar < 0.25 || ar > 4) { STATS.quality++; if (!keepIds.has("met-" + r.c.id) && !MATCHED.has(r.c.id)) continue; }
    final.push({ ...r, ar });
  }

  for (const r of final) {
    if (!isPrint(r)) continue;
    const pk = printKey(r.o, r.artist);
    const prev = printCanon.get(pk);
    if (!prev) { printCanon.set(pk, r.c.id); continue; }
    if (r.c.id < prev || (r.o.hl && !objs[prev]?.hl)) printCanon.set(pk, r.c.id);
  }

  if (ARG.dry) {
    console.log("DRY picked", final.length);
    return;
  }
  const minOk = Math.min(keepIds.size || 1400, Math.min(TARGET, 2800)) * 0.9;
  if (final.length < minOk) {
    console.error("Слишком мало записей (" + final.length + "), манифест не перезаписан. Дождитесь полной загрузки objects.json.");
    process.exit(1);
  }

  writeOut(final, objs, printCanon, STATS);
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

function compactMd(md) {
  const s = String(md || "").replace(/\s+/g, " ");
  return s.length > 72 ? s.slice(0, 69) + "…" : s;
}

function writeOut(picked, objs, printCanon, stats) {
  const dupOf = new Map();
  for (const [pk, id] of printCanon) {
    for (const r of picked) {
      if (!isPrint(r) || r.c.id === id) continue;
      if (printKey(r.o, r.artist) === pk) dupOf.set(r.c.id, id);
    }
  }
  if (dupOf.has(39799)) dupOf.set(39799, 36491);
  stats.dupPrints = dupOf.size;

  const items = picked.map(({ c, o, mv, rule, artist, ar, dep }) => {
    const g = genresOf(o, c.jp);
    const row = {
      id: "met-" + c.id, t: o.title || "Без названия", a: artistRu(rule, o), ak: rule && rule[2] || "", y: o.date || "", m: mv, g,
      u: o.img.replace(MUSEUM_PREFIX, "").replace(/\.jpg$/, ""), ar, y0: o.y0 || 0, hl: o.hl ? 1 : 0, p: c.print ? 1 : 0,
      b: o.bio || "", nt: o.nat || "", md: compactMd(o.medium), dp: dep || o.dept || "",
    };
    const tags = (o.tags || []).slice(0, 12);
    if (tags.length) row.tg = tags;
    if (o.wd) row.wd = o.wd;
    if (o.awd) row.awd = o.awd;
    const d = dupOf.get(c.id);
    if (d) row.dupOf = "met-" + d;
    return row;
  });
  items.sort((a, b) => a.m.localeCompare(b.m) || a.id.localeCompare(b.id, "en", { numeric: true }));
  const counts = {}; items.forEach((x) => counts[x.m] = (counts[x.m] || 0) + 1);
  const deptCounts = {}; items.forEach((x) => { const d = x.dp || "?"; deptCounts[d] = (deptCounts[d] || 0) + 1; });

  const afterAnchors = {};
  for (const [, key] of ANCHOR_RE) {
    const re = ANCHOR_RE.find(([, k]) => k === key)[0];
    afterAnchors[key] = items.filter((x) => x.ak === key || new RegExp(re, "i").test(x.a)).length;
  }
  let body = "// СГЕНЕРИРОВАНО tools/fetch-museum.mjs — не править руками.\n" +
    "export const MUSEUM_BASE = \"" + MUSEUM_PREFIX + "\";\n" +
    "export const MUSEUM_COUNTS = " + JSON.stringify(counts) + ";\n";
  const match = {};
  for (const [cid, oid] of Object.entries(CATALOG_MATCH)) if (items.some((x) => x.id === "met-" + oid)) match[cid] = "met-" + oid;
  body += "export const MUSEUM_MATCH = " + JSON.stringify(match) + ";\nexport const MUSEUM = [\n" +
    items.map((x) => JSON.stringify(x)).join(",\n") + "\n];\n";
  fs.writeFileSync(OUT, body);
  const report = { total: items.length, counts, deptCounts, beforeAnchors: stats.beforeAnchors, afterAnchors, rejected: { dupPrints: stats.dupPrints, copies: stats.copies, quality: stats.quality } };
  fs.writeFileSync(path.join(CACHE, "last-build-report.json"), JSON.stringify(report, null, 2));
  console.log("Записано", items.length, "картин;", (body.length / 1024 / 1024).toFixed(2), "МБ");
  console.log("dept:", deptCounts);
  console.log("rejected copies:", stats.copies, "dupOf:", stats.dupPrints);
}

main().catch((e) => { console.error(e); process.exit(1); });