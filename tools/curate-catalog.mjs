// Редкость и аспекты каталога. Запуск: node tools/curate-catalog.mjs
// Пишет assets/js/catalog/curation.js. Аспекты — отдельный шаг по сигналам работы. Без случайности.
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MUSEUM } from "../assets/js/catalog/museum.js";
import { MOVEMENTS } from "../assets/js/catalog/movements.js";
import { assignAll, applyAspectOverrides, validateAll, balance, balanceText, sampleLines } from "./curation/assign-aspects.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CACHE = process.env.MUSEUM_CACHE || path.join(ROOT, "..", ".museum-cache");
const OUT = path.join(ROOT, "assets", "js", "catalog", "curation.js");
const OVERRIDES = path.join(ROOT, "tools", "curation", "overrides.json");

// Вклад сигнала = вес × значение 0..1. A и B — log1p(sitelinks) / log1p(максимума в каталоге).
const WEIGHTS = { A: 4, B: 1.6, C: 1.8, D: -1.5, E: -0.55, F: 1.3 };
const SHARE = { common: 0.45, uncommon: 0.24, rare: 0.14, epic: 0.085, iconic: 0.045, sublime: 0.024, legendary: 0.012 };
const TIERS = ["common", "uncommon", "rare", "epic", "iconic", "sublime", "legendary", "divine"];
const TOP_DOWN = ["divine", "legendary", "sublime", "iconic", "epic", "rare", "uncommon", "common"];
const ABOVE_UNCOMMON = new Set(["rare", "epic", "iconic", "sublime", "legendary", "divine"]);
const DIVINE_N = 14;
const DIVINE_MIN = 12;
const DIVINE_MAX = 16;
const MOV_CAP = 0.3;
const PRINT_CAP = 0.25;
const ARTIST_CAP = { divine: 1, legendary: 2, high: 5 };
const BATCH = 50;
const UA = "GalleryVision-curator/1.0 (educational project; build-time)";

const ATTR_RE = /attributed to|\bworkshop\b|circle of|follower of|school of/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const qidOf = (s) => { const m = String(s || "").match(/Q\d+/); return m ? m[0] : ""; };
const artistKey = (x) => x.ak || String(x.a || "").trim() || qidOf(x.awd) || x.id;
const numId = (id) => +String(id).slice(4) || 0;

function wikiCount(sitelinks) {
  if (!sitelinks) return 0;
  let n = 0;
  for (const k of Object.keys(sitelinks)) {
    if (!/wiki$/.test(k)) continue;
    if (/wikibooks|wikinews|wikiquote|wikisource|wikiversity|wikivoyage|wiktionary|wikimedia/.test(k)) continue;
    if (/^(commons|species|meta|mediawiki|wikidata|foundation|outreach|sources)wiki$/.test(k)) continue;
    n++;
  }
  return n;
}

function loadCache() {
  const f = path.join(CACHE, "sitelinks.json");
  if (!existsSync(f)) return {};
  return JSON.parse(readFileSync(f, "utf8"));
}
function saveCache(cache) {
  mkdirSync(CACHE, { recursive: true });
  const keys = Object.keys(cache).sort();
  const body = "{\n" + keys.map((k) => '  "' + k + '": ' + cache[k]).join(",\n") + "\n}\n";
  writeFileSync(path.join(CACHE, "sitelinks.json"), body);
}

async function fetchBatch(ids) {
  const url = "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&ids=" + ids.join("|");
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept": "application/json" }, signal: AbortSignal.timeout(45000) });
  if (res.status === 429) {
    const err = new Error("HTTP 429");
    err.wait = Math.min(120, Math.max(8, +(res.headers.get("retry-after") || 20))) * 1000;
    throw err;
  }
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  if (data.error) throw new Error(data.error.info || "wbgetentities");
  const out = {};
  for (const id of ids) {
    const e = data.entities && data.entities[id];
    out[id] = e && !e.missing ? wikiCount(e.sitelinks) : 0;
  }
  return out;
}

async function loadSitelinks(ids) {
  const cache = loadCache();
  const missing = ids.filter((id) => !Object.prototype.hasOwnProperty.call(cache, id));
  if (!missing.length) return { cache, ok: true };
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    let done = false;
    for (let a = 0; a < 8 && !done; a++) {
      try {
        const got = await fetchBatch(batch);
        for (const id of batch) cache[id] = got[id] || 0;
        saveCache(cache);
        done = true;
      } catch (e) {
        const wait = e.wait || 2000 * (a + 1);
        console.log("wikidata повтор " + (a + 1) + " через " + Math.round(wait / 1000) + " с (" + e.message + ")");
        await sleep(wait);
      }
    }
    if (!done) {
      console.log("Wikidata недоступна. Считаю без A/B, вес C увеличен.");
      return { cache, ok: false };
    }
    console.log("sitelinks " + Math.min(i + BATCH, missing.length) + "/" + missing.length);
    if (i + BATCH < missing.length) await sleep(1200);
  }
  return { cache, ok: true };
}

function platformIds() {
  const ids = new Set();
  const store = readFileSync(path.join(ROOT, "pages/store/assets/data.js"), "utf8");
  const moves = store.slice(store.indexOf("let MOVES = ["), store.indexOf("export const EXTRA_MOVES"));
  for (const m of moves.matchAll(/sig:\s*"(met-\d+)"/g)) ids.add(m[1]);
  const files = [
    path.join(ROOT, "assets/js/catalog/sources/path.js"),
    path.join(ROOT, "assets/js/catalog/sources/author.js"),
  ];
  for (const dir of ["pages/path", "pages/author", "pages/deep"]) {
    const abs = path.join(ROOT, dir);
    if (!existsSync(abs)) continue;
    for (const f of readdirSync(abs, { recursive: true })) if (String(f).endsWith(".js")) files.push(path.join(abs, String(f)));
  }
  const re = /met-\d+/g;
  for (const f of files) {
    const t = readFileSync(f, "utf8");
    for (const m of t.matchAll(re)) ids.add(m[0]);
  }
  return ids;
}

function attributionSet() {
  const hit = new Set();
  let objects = {};
  const f = path.join(CACHE, "objects.json");
  if (existsSync(f)) objects = JSON.parse(readFileSync(f, "utf8"));
  for (const x of MUSEUM) {
    const o = objects[String(numId(x.id))] || {};
    const blob = [x.a, x.b, x.t, o.artist, o.title, o.bio].join(" \n ");
    if (ATTR_RE.test(blob)) hit.add(x.id);
  }
  return hit;
}

function logNorm(value, max) {
  if (!value || !max) return 0;
  return Math.log1p(value) / Math.log1p(max);
}

function weightsFor(wdOk) {
  if (wdOk) return { ...WEIGHTS };
  return { ...WEIGHTS, A: 0, B: 0, C: WEIGHTS.C + WEIGHTS.A + WEIGHTS.B };
}

function scoreOf(norm, W) {
  let s = 0;
  for (const k of Object.keys(W)) s += W[k] * (norm[k] || 0);
  return s;
}

function band(n, share) {
  const target = n * share;
  return { lo: Math.ceil(target * 0.9 - 1e-9), hi: Math.floor(target * 1.1 + 1e-9), ideal: Math.round(target) };
}

function allocate(n) {
  const counts = { divine: DIVINE_N };
  for (const k of ["legendary", "sublime", "iconic", "epic", "rare", "uncommon"]) {
    const b = band(n, SHARE[k]);
    counts[k] = Math.min(b.hi, Math.max(b.lo, b.ideal));
  }
  const rest = () => n - TIERS.reduce((s, k) => s + (counts[k] || 0), 0);
  counts.common = rest();
  const donors = ["uncommon", "rare", "epic", "iconic", "sublime", "legendary"];
  const bC = band(n, SHARE.common);
  while (counts.common > bC.hi) {
    const k = donors.find((k) => counts[k] < band(n, SHARE[k]).hi);
    if (!k) break;
    counts[k]++; counts.common--;
  }
  while (counts.common < bC.lo) {
    const k = donors.find((k) => counts[k] > band(n, SHARE[k]).lo);
    if (!k) break;
    counts[k]--; counts.common++;
  }
  return counts;
}

function assign(works, counts) {
  const tierOf = new Map();
  const cap = { divine: new Map(), legendary: new Map(), high: new Map() };
  const movLD = new Map();
  let printLD = 0;
  const pool = counts.divine + counts.legendary;
  const maxMov = Math.floor(pool * MOV_CAP + 1e-9);
  const maxPrint = Math.floor(pool * PRINT_CAP + 1e-9);
  const sorted = [...works].sort((a, b) => b.score - a.score || a.num - b.num);
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  for (const tier of TOP_DOWN) {
    let need = counts[tier];
    for (const w of sorted) {
      if (need <= 0) break;
      if (tierOf.has(w.id)) continue;
      if (w.dup && ABOVE_UNCOMMON.has(tier)) continue;
      if (tier === "divine" && (cap.divine.get(w.artist) || 0) >= ARTIST_CAP.divine) continue;
      if (tier === "legendary" && (cap.legendary.get(w.artist) || 0) >= ARTIST_CAP.legendary) continue;
      if ((tier === "sublime" || tier === "iconic") && (cap.high.get(w.artist) || 0) >= ARTIST_CAP.high) continue;
      if (tier === "divine" || tier === "legendary") {
        if ((movLD.get(w.mov) || 0) >= maxMov) continue;
        if (w.print && printLD >= maxPrint) continue;
      }
      tierOf.set(w.id, tier);
      need--;
      if (tier === "divine") bump(cap.divine, w.artist);
      else if (tier === "legendary") bump(cap.legendary, w.artist);
      else if (tier === "sublime" || tier === "iconic") bump(cap.high, w.artist);
      if (tier === "divine" || tier === "legendary") {
        bump(movLD, w.mov);
        if (w.print) printLD++;
      }
    }
  }
  for (const w of works) if (!tierOf.has(w.id)) tierOf.set(w.id, "common");
  return tierOf;
}

function loadOverrides() {
  return existsSync(OVERRIDES) ? JSON.parse(readFileSync(OVERRIDES, "utf8")) : {};
}

function applyOverrides(tierOf, raw) {
  const applied = [];
  for (const [id, o] of Object.entries(raw)) {
    if (!o || !o.r) continue;
    if (!TIERS.includes(o.r)) { console.log("override r пропущен: " + id); continue; }
    if (!tierOf.has(id)) { console.log("override нет в каталоге: " + id); continue; }
    tierOf.set(id, o.r);
    applied.push(id + " → " + o.r + (o.why ? " (" + o.why + ")" : ""));
  }
  return applied;
}

function collect(works, tierOf) {
  const counts = Object.fromEntries(TIERS.map((t) => [t, 0]));
  const byMov = new Map();
  const cap = { divine: new Map(), legendary: new Map(), high: new Map() };
  const movLD = new Map();
  let printLD = 0;
  let pool = 0;
  const v = [];
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  for (const w of works) {
    const t = tierOf.get(w.id);
    counts[t]++;
    if (!byMov.has(w.mov)) byMov.set(w.mov, Object.fromEntries(TIERS.map((k) => [k, 0])));
    byMov.get(w.mov)[t]++;
    if (t === "divine") bump(cap.divine, w.artist);
    if (t === "legendary") bump(cap.legendary, w.artist);
    if (t === "sublime" || t === "iconic") bump(cap.high, w.artist);
    if (t === "divine" || t === "legendary") {
      pool++;
      bump(movLD, w.mov);
      if (w.print) printLD++;
    }
    if (w.dup && ABOVE_UNCOMMON.has(t)) v.push(w.id + " dupOf выше uncommon (" + t + ")");
  }
  const N = works.length;
  if (counts.divine < DIVINE_MIN || counts.divine > DIVINE_MAX) v.push("divine " + counts.divine + " вне " + DIVINE_MIN + "–" + DIVINE_MAX);
  for (const [k, s] of Object.entries(SHARE)) {
    const b = band(N, s);
    if (counts[k] < b.lo || counts[k] > b.hi) v.push(k + " " + counts[k] + " вне " + b.lo + "–" + b.hi);
  }
  for (const [a, n] of cap.divine) if (n > ARTIST_CAP.divine) v.push("divine >" + ARTIST_CAP.divine + ": " + a + " (" + n + ")");
  for (const [a, n] of cap.legendary) if (n > ARTIST_CAP.legendary) v.push("legendary >" + ARTIST_CAP.legendary + ": " + a + " (" + n + ")");
  for (const [a, n] of cap.high) if (n > ARTIST_CAP.high) v.push("iconic+sublime >" + ARTIST_CAP.high + ": " + a + " (" + n + ")");
  if (pool) {
    const maxMov = Math.floor(pool * MOV_CAP + 1e-9);
    const maxPrint = Math.floor(pool * PRINT_CAP + 1e-9);
    for (const [m, n] of movLD) if (n > maxMov) v.push("направление " + m + " " + n + "/" + pool + " > " + (MOV_CAP * 100) + "%");
    if (printLD > maxPrint) v.push("гравюры " + printLD + "/" + pool + " > " + (PRINT_CAP * 100) + "%");
  }
  return { counts, byMov, v };
}

const pad = (s, n) => { s = String(s); return s.length >= n ? s : s + " ".repeat(n - s.length); };
const padL = (s, n) => { s = String(s); return s.length >= n ? s : " ".repeat(n - s.length) + s; };
const pct = (n, N) => (100 * n / N).toFixed(2) + "%";

function printReport(works, tierOf, W, applied) {
  const N = works.length;
  const { counts, byMov, v } = collect(works, tierOf);
  console.log("\nярус         n    доля    цель     откл");
  for (const t of TIERS) {
    if (t === "divine") {
      console.log(pad(t, 12) + padL(counts[t], 5) + padL(pct(counts[t], N), 9) + padL(DIVINE_MIN + "–" + DIVINE_MAX, 8) + "   фикс.");
      continue;
    }
    const target = SHARE[t] * 100;
    const dev = (100 * counts[t] / N) - target;
    const sign = dev >= 0 ? "+" : "";
    console.log(pad(t, 12) + padL(counts[t], 5) + padL(pct(counts[t], N), 9) + padL(target.toFixed(2) + "%", 9) + padL(sign + dev.toFixed(2) + " п.п.", 12));
  }
  const sorted = [...works].sort((a, b) => b.score - a.score || a.num - b.num);
  console.log("\nтоп-60");
  console.log(pad("#", 4) + pad("score", 8) + pad("ярус", 12) + pad("id", 14) + "название");
  sorted.slice(0, 60).forEach((w, i) => {
    console.log(padL(i + 1, 3) + " " + pad(w.score.toFixed(3), 8) + pad(tierOf.get(w.id), 12) + pad(w.id, 14) + w.title.slice(0, 48));
  });
  console.log("\nвклад сигналов, топ-50 (вес × норма)");
  console.log(pad("#", 4) + pad("score", 8) + "A".padStart(7) + "B".padStart(7) + "C".padStart(7) + "D".padStart(7) + "E".padStart(7) + "F".padStart(7) + "  id");
  sorted.slice(0, 50).forEach((w, i) => {
    const c = Object.fromEntries(Object.keys(W).map((k) => [k, W[k] * w.norm[k]]));
    const cell = (k) => c[k].toFixed(2).padStart(7);
    console.log(padL(i + 1, 3) + " " + pad(w.score.toFixed(3), 8) + cell("A") + cell("B") + cell("C") + cell("D") + cell("E") + cell("F") + "  " + w.id);
  });
  console.log("\nнарушения");
  console.log(v.length ? v.join("\n") : "нет");
  console.log("\nярусы по направлениям");
  const head = pad("направление", 24) + TIERS.map((t) => t.slice(0, 3).padStart(5)).join("");
  console.log(head);
  const order = MOVEMENTS.map((m) => m.key);
  const keys = [...byMov.keys()].sort((a, b) => (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)));
  for (const k of keys) {
    const name = (MOVEMENTS.find((m) => m.key === k) || {}).name || k;
    const row = byMov.get(k);
    console.log(pad(name, 24) + TIERS.map((t) => String(row[t] || 0).padStart(5)).join(""));
  }
  if (applied.length) console.log("\noverrides\n" + applied.join("\n"));
  else console.log("\noverrides: нет");
  return v;
}

function writeCuration(tierOf, aspectsOf) {
  const lines = MUSEUM.map((x) => {
    const as = aspectsOf.get(x.id) || [];
    return '  "' + x.id + '": { r: "' + tierOf.get(x.id) + '", as: ' + JSON.stringify(as) + " }";
  });
  const body = "// Сгенерировано tools/curate-catalog.mjs. Редкость — по значимости. Аспекты — по сигналам работы.\nexport const CURATION = {\n" + lines.join(",\n") + "\n};\n";
  writeFileSync(OUT, body);
}

const featured = platformIds();
const attr = attributionSet();
const qids = [...new Set(MUSEUM.flatMap((x) => [qidOf(x.wd), qidOf(x.awd)]).filter(Boolean))].sort();
const { cache, ok: wdOk } = await loadSitelinks(qids);
const sl = (q) => (q && Object.prototype.hasOwnProperty.call(cache, q) ? cache[q] : 0);
let maxA = 0, maxB = 0;
const rawAB = MUSEUM.map((x) => {
  const A = wdOk && qidOf(x.wd) ? sl(qidOf(x.wd)) : 0;
  const B = wdOk && qidOf(x.awd) ? sl(qidOf(x.awd)) : 0;
  if (A > maxA) maxA = A;
  if (B > maxB) maxB = B;
  return { id: x.id, A, B };
});
const ab = new Map(rawAB.map((r) => [r.id, r]));
const W = weightsFor(wdOk);
const works = MUSEUM.map((x) => {
  const sit = ab.get(x.id);
  const norm = {
    A: logNorm(sit.A, maxA),
    B: logNorm(sit.B, maxB),
    C: x.hl ? 1 : 0,
    D: attr.has(x.id) ? 1 : 0,
    E: x.p ? 1 : 0,
    F: featured.has(x.id) ? 1 : 0,
  };
  return {
    id: x.id, num: numId(x.id), title: x.t || "", artist: artistKey(x), mov: x.m,
    print: !!x.p, dup: !!x.dupOf, norm, score: scoreOf(norm, W),
  };
});
console.log("каталог " + works.length + " · wikidata " + (wdOk ? "да" : "нет") + " · max sitelinks работа " + maxA + " · автор " + maxB + " · бонус платформы " + works.filter((w) => w.norm.F).length);
console.log("веса " + Object.entries(W).map(([k, v]) => k + "=" + v).join(" "));
const counts = allocate(works.length);
const tierOf = assign(works, counts);
const rawOverrides = loadOverrides();
const applied = applyOverrides(tierOf, rawOverrides);
const violations = printReport(works, tierOf, W, applied);
const aspects = assignAll(MUSEUM, tierOf);
const aspectNotes = applyAspectOverrides(aspects.map, rawOverrides);
const aspectErrs = validateAll(MUSEUM, tierOf, aspects.map);
const bal = balanceText(balance(MUSEUM, tierOf, aspects.map));
console.log("\nаспекты  порог сияния " + aspects.threshold + "  сияющих " + aspects.shining + " (" + (100 * aspects.shining / MUSEUM.length).toFixed(2) + "%, потолок " + aspects.cap + ")");
console.log(bal.text);
console.log(bal.short.length ? "\nниже порога\n" + bal.short.join("\n") : "\nниже порога: нет");
if (aspectNotes.length) console.log("\nas overrides\n" + aspectNotes.join("\n"));
console.log("\nпроверка глазами");
console.log(sampleLines(aspects.plans, aspects.map, 10).join("\n"));
writeCuration(tierOf, aspects.map);
console.log("\ncuration.js: " + MUSEUM.length);
if (aspectErrs.length) console.log("\nаспекты ошибки\n" + aspectErrs.slice(0, 20).join("\n"));
if (violations.length || aspectErrs.length) process.exit(1);
