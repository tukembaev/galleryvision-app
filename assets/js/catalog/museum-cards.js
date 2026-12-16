// Карточки Store / Profile / каталог из манифеста museum.js (без дублирования в sources/*.js).
import { MUSEUM, MUSEUM_BASE } from "./museum.js";
import { MOVEMENT } from "./movements.js";

const MUSEUM_NAME = "Метрополитен-музей, Нью-Йорк";
const BOILER = "Из открытой коллекции Метрополитен-музея (Open Access, CC0).";
const GENRE_RU = { portrait: "портрет", landscape: "пейзаж", stilllife: "натюрморт", religious: "религиозный сюжет", marine: "морской сюжет", animals: "животные",
  city: "городской вид", myth: "мифология", history: "исторический сюжет", winter: "зима", night: "ночь", cheerful: "праздник", depressive: "меланхолия" };
const COUNTRY = { Dutch: "Нидерланды", Netherlandish: "Нидерланды", French: "Франция", Flemish: "Фландрия", Italian: "Италия", German: "Германия",
  Spanish: "Испания", British: "Великобритания", American: "США", Japanese: "Япония", Swiss: "Швейцария", Austrian: "Австрия", Russian: "Россия",
  Belgian: "Бельгия", Polish: "Польша", Danish: "Дания", Swedish: "Швеция", Norwegian: "Норвегия", Hungarian: "Венгрия", Czech: "Чехия",
  Greek: "Греция", Portuguese: "Португалия", Chinese: "Китай", Scottish: "Шотландия", Irish: "Ирландия", Finnish: "Финляндия", Mexican: "Мексика" };

const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function artistId(x) { return x.ak || ("met-a-" + (hash(x.a) % 100000)); }

function countryOf(bio, nat) {
  const b = String(bio || "");
  const t = b.split(",")[0].trim();
  for (const [k, v] of Object.entries(COUNTRY)) if (t.startsWith(k)) return v;
  const n = String(nat || "");
  for (const [k, v] of Object.entries(COUNTRY)) if (n.includes(k)) return v;
  if (/Japan/i.test(b) || /日本/.test(b)) return "Япония";
  if (!t || /^\d|century|dated|unknown/i.test(t)) return "—";
  return t;
}

function lifeOf(bio) {
  const m = String(bio || "").match(/(\d{3,4})\s*[–-]\s*(\d{3,4}|ca\.)/);
  if (m) return m[1] + "–" + m[2].replace(/ca\./, "");
  const m2 = String(bio || "").match(/(\d{3,4})\s*[–-]\s*(\d{3,4})/);
  return m2 ? m2[1] + "–" + m2[2] : "";
}

function techniqueRu(md, isPrint) {
  if (isPrint) return "Цветная ксилография";
  const m = String(md || "").toLowerCase();
  if (m.includes("oil on canvas")) return "Холст, масло";
  if (m.includes("oil on wood") || m.includes("oil on panel")) return "Дерево, масло";
  if (m.includes("oil on copper")) return "Медь, масло";
  if (m.includes("tempera")) return "Темпера";
  if (m.includes("watercolor")) return "Акварель";
  return md ? "Живопись" : "Живопись";
}

function titleHtml(title) {
  const words = String(title || "").trim().split(/\s+/);
  if (words.length < 2) return escHtml(title);
  const last = words.pop();
  return escHtml(words.join(" ")) + (words.length ? " " : "") + "<em>" + escHtml(last.replace(/[,.;:!?]+$/, "")) + "</em>" + (last.match(/[,.;:!?]+$/) || [""])[0];
}

function shortLabel(x) {
  const parts = String(x.a || "").replace(/[\u3000-\u9fff\uf900-\ufaff]+/g, "").trim().split(/\s+/);
  const fam = parts.length > 1 ? parts[parts.length - 1].replace(/,$/, "") : parts[0] || x.a;
  const y = x.y || (x.y0 ? String(x.y0) : "");
  return y ? fam + " · " + y : fam;
}

function mvName(m) { return (MOVEMENT[m] && MOVEMENT[m].name) || m; }

function genreLine(g, m) {
  const g0 = g && g[0] ? (GENRE_RU[g[0]] || "") : "";
  const mv = mvName(m);
  return mv + (g0 ? " · " + g0 : "");
}

function cardText(x) {
  const line = genreLine(x.g, x.m);
  const who = x.a + (x.y ? ", " + x.y : "");
  return who + ". " + line + ". " + BOILER;
}

export function themesOf(x) {
  const g = x.g || [], t = [], title = x.t || "";
  if (g.includes("portrait")) t.push("portrait");
  if (g.some((k) => ["landscape", "animals", "marine", "winter"].includes(k))) t.push("nature");
  if (g.some((k) => ["myth", "religious"].includes(k))) t.push("myth");
  if (g.includes("night")) t.push("night");
  if (x.hl) t.push("ahead");
  if (x.m === "medieval" || x.m === "renaissance") t.push("renaissance");
  if (["expressionism", "fauvism", "futurism", "cubism", "abstractionism", "surrealism", "popart"].includes(x.m)) t.push("revolution");
  if (g.includes("depressive") || /vanitas|underworld|allegory|skull|entomb|death of|dying/i.test(title)) t.push("mystery");
  return [...new Set(t)];
}

function imgUrl(u) { return MUSEUM_BASE + u + (/\.jpe?g$/i.test(u) ? "" : ".jpg"); }

function yearDisp(x) { return x.y || (x.y0 ? String(x.y0) : ""); }

export function storeCard(x) {
  const country = countryOf(x.b, x.nt);
  const life = lifeOf(x.b);
  const text = cardText(x);
  const mv = mvName(x.m);
  return {
    id: x.id, title: x.t, titleHtml: titleHtml(x.t), short: shortLabel(x), year: yearDisp(x), native: "",
    artist: x.a, artistUp: String(x.a).toUpperCase(), life, side: country === "—" ? "—" : country.toUpperCase(),
    img: imgUrl(x.u), portrait: "gen:mono:" + x.id, portraitCap: "МОНОГРАММА", portraitPos: 0.3,
    technique: techniqueRu(x.md, x.p), size: "", museum: MUSEUM_NAME, text, story: text,
    why: mv + " в собрании Метрополитен-музея" + (x.hl ? " · выделено музеем как шедевр коллекции" : "") + ".",
    fact: "Изображение — из открытой коллекции Метрополитен-музея (Open Access, CC0); название приведено на языке оригинала.",
    mov: x.m, themes: themesOf(x), country, artistKey: x.a, real: true, rarity: "common", hl: x.hl ? 1 : 0, genres: x.g || [],
  };
}

export function profileCard(x) {
  const c = storeCard(x);
  return {
    id: c.id, rarity: c.rarity, title: c.title, short: c.short, titleHtml: c.titleHtml, year: c.year, native: c.native,
    artist: c.artist, artistUp: c.artistUp, life: c.life, side: c.side, img: c.img, portrait: c.portrait,
    portraitCap: c.portraitCap, portraitPos: c.portraitPos, technique: c.technique, size: c.size, museum: c.museum, text: c.text,
  };
}

export function catalogPainting(x) {
  return {
    id: x.id, title: x.t, artist: artistId(x), artistName: x.a, year: yearDisp(x), movement: x.m,
    museum: MUSEUM_NAME, src: { museum: x.id }, alt: null,
  };
}

export function buildArtists(list) {
  const by = new Map();
  for (const x of list) {
    const id = artistId(x);
    if (by.has(id)) continue;
    const country = countryOf(x.b, x.nt);
    by.set(id, { id, name: x.a, orig: x.a, life: lifeOf(x.b), country, names: [], src: {} });
  }
  return [...by.values()].sort((a, b) => a.name.localeCompare(b.name, "ru"));
}

export const MUSEUM_STORE_CARDS = MUSEUM.map(storeCard);
export const MUSEUM_PROFILE_CARDS = MUSEUM.map(profileCard);
export const MUSEUM_CATALOG_PAINTINGS = MUSEUM.map(catalogPainting);
export const MUSEUM_ARTISTS = buildArtists(MUSEUM);
export const MUSEUM_ARTIST_MAP = Object.fromEntries(MUSEUM_ARTISTS.map((a) => [a.id, a]));