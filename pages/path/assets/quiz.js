// Сборка содержимого узлов и заданий (мок): детерминированно по id узла и номеру попытки.
import { PAINTINGS, PBY, ARTISTS, PERIODS, CUBIST, MOVEMENTS, SECTIONS } from "./data.js";
export function rng(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } let s = h >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export const shuffle = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];
export const artistOf = (p) => ARTISTS[p.a];
const ANA = CUBIST.filter((p) => p.per === "analytical"), SYN = CUBIST.filter((p) => p.per === "synthetic");
const OTHERS = PAINTINGS.filter((p) => p.mv !== "Постимпрессионизм");

function withAnswer(R, correct, pool, n, key) {
  const k = key || ((x) => x); const opts = [correct];
  for (const x of shuffle(pool, R)) { if (opts.length >= n) break; if (!opts.some((o) => k(o) === k(x))) opts.push(x); }
  const sh = shuffle(opts, R); return { opts: sh, ans: sh.findIndex((o) => k(o) === k(correct)) };
}
const fact = (p) => "«" + p.t + "» — " + artistOf(p).name + ", " + p.y + ".";
export const Q = {
  title(p, R) { const { opts, ans } = withAnswer(R, p, PAINTINGS, 4, (x) => x.t);
    return { kind: "title", tag: "Название", prompt: "Как называется эта картина?", media: { type: "img", pid: p.id }, opts: opts.map((x) => ({ label: x.t })), ans, pid: p.id, explain: fact(p) }; },
  author(p, R) { const pool = Object.keys(ARTISTS).filter((k) => k !== p.a && (p.mv === "Постимпрессионизм" ? PAINTINGS.some((x) => x.a === k && x.mv === "Постимпрессионизм") : true));
    const { opts, ans } = withAnswer(R, p.a, pool, 4); return { kind: "author", tag: "Автор", prompt: "Кто автор этой картины?", media: { type: "img", pid: p.id }, opts: opts.map((k) => ({ label: ARTISTS[k].name })), ans, pid: p.id, explain: fact(p) }; },
  year(p, R) { const ys = uniq([p.y, p.y + 3, p.y - 4, p.y + 7, p.y - 9, p.y + 12]); const { opts, ans } = withAnswer(R, p.y, ys.slice(1), 4);
    return { kind: "year", tag: "Дата", prompt: "Когда написана «" + p.t + "»?", media: { type: "img", pid: p.id }, opts: opts.map((y) => ({ label: String(y) })), ans, pid: p.id, explain: fact(p) }; },
  find(a, R) { const mine = PAINTINGS.filter((p) => p.a === a); const p = mine[Math.floor(R() * mine.length)];
    const { opts, ans } = withAnswer(R, p, PAINTINGS.filter((x) => x.a !== a && x.mv === "Постимпрессионизм"), 4, (x) => x.id);
    return { kind: "find", tag: "Найди работу", prompt: "Найдите работу: " + ARTISTS[a].name, media: null, grid: true, opts: opts.map((x) => ({ pid: x.id, label: x.t })), ans, pid: p.id, explain: fact(p) }; },
  movement(p, R) { const { opts, ans } = withAnswer(R, p.mv, MOVEMENTS.filter((m) => m !== p.mv), 4);
    return { kind: "movement", tag: "Направление", prompt: "К какому направлению относится картина?", media: { type: "img", pid: p.id }, opts: opts.map((m) => ({ label: m })), ans, pid: p.id, explain: fact(p) + " " + p.mv + "." }; },
  anasyn(p, R) { const a = p.per === "synthetic" ? 1 : 0;
    return { kind: "anasyn", tag: "Этап", prompt: "Зрелый или поздний постимпрессионизм?", media: { type: "img", pid: p.id }, opts: [{ label: "Зрелый период" }, { label: "Поздний период" }], ans: a, pid: p.id, explain: fact(p) + " " + PERIODS[p.per] + "." }; },
  fragment(p, R) { const { opts, ans } = withAnswer(R, p, PAINTINGS.filter((x) => x.mv === p.mv || R() < 0.3), 4, (x) => x.t);
    return { kind: "fragment", tag: "Фрагмент", prompt: "Узнайте картину по фрагменту", media: { type: "frag", pid: p.id, x: 20 + Math.round(R() * 60), y: 20 + Math.round(R() * 60) }, opts: opts.map((x) => ({ label: x.t })), ans, pid: p.id, explain: fact(p) }; },
  story(p, R) { const { opts, ans } = withAnswer(R, p, PAINTINGS, 3, (x) => x.id);
    return { kind: "story", tag: "История", prompt: "О какой картине эта история?", media: { type: "text", text: p.story }, grid: true, opts: opts.map((x) => ({ pid: x.id, label: x.t })), ans, pid: p.id, explain: fact(p) }; },
  truth(p, R) { const others = shuffle(CUBIST.filter((x) => x.a !== p.a), R).slice(0, 2);
    const lie = (x, i) => i === 0 ? "«" + x.t + "» написал " + ARTISTS[shuffle(Object.keys(ARTISTS).filter((k) => k !== x.a && ARTISTS[k].years), R)[0]].name + "." : "«" + x.t + "» создана в " + (x.y + 6) + " году.";
    const st = [{ label: "«" + p.t + "» написал " + artistOf(p).name + ".", ok: 1 }, ...others.map((x, i) => ({ label: lie(x, i) }))]; const sh = shuffle(st, R);
    return { kind: "truth", tag: "Верное утверждение", prompt: "Какое утверждение верно?", media: null, opts: sh, ans: sh.findIndex((o) => o.ok), pid: p.id, explain: fact(p) }; },
  earlier(a, b, R) { const [x, y] = R() < 0.5 ? [a, b] : [b, a];
    return { kind: "earlier", tag: "Хронология", prompt: "Какая картина написана раньше?", media: null, grid: true, opts: [x, y].map((p) => ({ pid: p.id, label: p.t })), ans: x.y <= y.y ? 0 : 1, pid: (x.y <= y.y ? x : y).id, explain: "«" + x.t + "» — " + x.y + ", «" + y.t + "» — " + y.y + "." }; },
  period(p, R) { const pool = ["blue", "rose", "analytical", "synthetic", "proto", "late"].filter((k) => k !== p.per).map((k) => PERIODS[k]);
    const { opts, ans } = withAnswer(R, PERIODS[p.per], pool, 4); return { kind: "period", tag: "Период", prompt: "К какому периоду относится работа?", media: { type: "img", pid: p.id }, opts: opts.map((x) => ({ label: x })), ans, pid: p.id, explain: fact(p) + " " + PERIODS[p.per] + "." }; },
};

const TEXT = {
  deep: [["Что мы видим", "Предметы и фигуры собраны из заметных мазков и цветовых плоскостей."], ["Приём", "Цвет строит форму, а контур становится выразительным."], ["Обратите внимание", "Каждый художник ищет свой способ передать ощущение, а не только вид."]],
  traits: [["Цвет", "Цвет важнее точной светотени"], ["Мазок", "Мазок виден и сам становится частью образа"], ["Форма", "Объём строится цветовыми плоскостями"], ["Контур", "Чёткие очертания и плоские пятна"], ["Личный взгляд", "Художник передаёт своё ощущение"]],
};
function poolOf(sec) { return sec.pool.map((id) => PBY[id]); }
const NAMES = { "Сезанн": "cezanne", "Ван Гог": "vangogh", "Винсент": "vangogh", "Гоген": "gauguin", "Сёра": "seurat", "Тулуз": "toulouse" };
function artistIn(t) { for (const k in NAMES) if (t.includes(k)) return NAMES[k]; return null; }
function moveIn(t) { const m = /Постимпрессионизм и (\S+)/.exec(t); if (!m) return null; const w = m[1].slice(0, 6).toLowerCase(); return MOVEMENTS.find((x) => x.toLowerCase().startsWith(w)) || null; }

export function lesson(node, attempt = 0) {
  const sec = SECTIONS[node.si]; const R = rng(node.id + ":" + attempt); const pool = poolOf(sec);
  const rot = (k) => { const out = []; for (let i = 0; i < k; i++) out.push(pool[(node.i * 2 + i) % pool.length]); return uniq(out); };
  const byTitle = PAINTINGS.find((p) => node.title.includes(p.t));
  let screen, qs = [];
  switch (node.type) {
    case "deep": { const p = byTitle || rot(1)[0]; screen = { kind: "deep", pid: p.id, parts: TEXT.deep };
      qs = [Q.year(p, R), Q.author(p, R), Q.fragment(p, R)]; break; }
    case "compare": { let ps;
      const mv = moveIn(node.title);
      if (mv) ps = [pool.find((p) => p.mv === "Постимпрессионизм") || CUBIST[0], PAINTINGS.find((p) => p.mv === mv) || OTHERS[0]];
      else if (/Аналитический и синтетический/.test(node.title)) ps = [ANA[node.i % ANA.length], SYN[node.i % SYN.length]];
      else if (/Сезанн и Ван Гог|совместные/.test(node.title)) ps = [pool.find((p) => p.a === "cezanne") || PBY.demoiselles, pool.find((p) => p.a === "vangogh") || PBY.estaque];
      else ps = rot(3);
      ps = ps.filter(Boolean); if (ps.length < 2) ps = rot(3);
      screen = { kind: "compare", pids: ps.map((p) => p.id), common: ["Выразительный цвет", "Внимание к форме"], diff: ps.map((p) => artistOf(p).short + ": " + (PERIODS[p.per] || p.mv).toLowerCase()) };
      qs = [Q.earlier(ps[0], ps[1], R), Q.author(ps[ps.length - 1], R)]; if (ps[0].mv !== ps[1].mv) qs.push(Q.movement(ps[1], R)); break; }
    case "artist": { const a = artistIn(node.title) || (sec.id === "s07" ? "vangogh" : null) || pool[node.i % pool.length].a;
      const works = PAINTINGS.filter((p) => p.a === a).slice(0, 5); const p = works[Math.floor(R() * works.length)];
      screen = { kind: "artist", artist: a, pids: works.map((x) => x.id) };
      qs = [Q.author(p, R), works.length > 1 ? Q.title(works[(works.indexOf(p) + 1) % works.length], R) : Q.year(p, R)]; break; }
    case "history": { const ps = rot(3).sort((a, b) => a.y - b.y);
      const ev = [...ps.map((p) => ({ y: p.y, t: "«" + p.t + "»", s: artistOf(p).short, pid: p.id })), { y: 1874, t: "Первая выставка импрессионистов", s: "Париж" }, { y: 1886, t: "Последняя выставка импрессионистов", s: "появляются постимпрессионисты" }];
      screen = { kind: "history", events: uniq(ev.map((e) => e.t)).map((t) => ev.find((e) => e.t === t)).sort((a, b) => a.y - b.y), pids: ps.map((p) => p.id) };
      qs = [Q.year(ps[0], R), Q.truth(ps[ps.length - 1], R)]; break; }
    case "movement": { const ps = rot(3); const tr = shuffle(TEXT.traits, R).slice(0, 4);
      screen = { kind: "movement", traits: tr, artists: uniq(ps.map((p) => p.a)).concat(["cezanne", "vangogh", "gauguin"]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4), pids: ps.map((p) => p.id) };
      const sp = ps.find((p) => p.per === "analytical" || p.per === "synthetic");
      qs = [Q.movement(ps[0], R), sp ? Q.anasyn(sp, R) : Q.title(ps[1] || ps[0], R)]; break; }
    default: { const ps = rot(5); screen = { kind: "collection", theme: node.title, items: ps.map((p, i) => ({ pid: p.id, note: p.story })) };
      qs = [Q.title(ps[1] || ps[0], R), Q.story(ps[2] || ps[0], R)]; }
  }
  return { screen, quiz: qs, pids: uniq([screen.pid, ...(screen.pids || []), ...((screen.items || []).map((x) => x.pid)), ...qs.map((q) => q.pid)].filter(Boolean)) };
}

export const KINDS = ["title", "author", "find", "movement", "anasyn", "fragment", "story", "truth"];
export function challenge(node, attempt = 0) {
  const sec = SECTIONS[node.si]; const R = rng(node.id + ":ch:" + attempt); const final = node.si === SECTIONS.length - 1;
  const n = final ? 12 : 8; const pool = shuffle(poolOf(sec), R); const cub = pool.filter((p) => p.mv === "Постимпрессионизм");
  const kinds = shuffle(final ? KINDS.concat(["title", "author", "anasyn", "movement"]) : KINDS, R).slice(0, n);
  const used = new Set();
  const tasks = kinds.map((k, i) => {
    let p = (k === "anasyn" ? shuffle(pool.filter((x) => x.per === "analytical" || x.per === "synthetic").concat(ANA.slice(0, 1)), R)[0]
      : k === "movement" && sec.id !== "s12" ? (R() < 0.5 ? pool[i % pool.length] : OTHERS[Math.floor(R() * OTHERS.length)])
      : (cub.length ? cub : pool)[i % (cub.length || pool.length)]);
    if (used.has(p.id)) { const alt = (k === "anasyn" ? ANA.concat(SYN) : k === "movement" ? pool.concat(OTHERS) : cub.length ? cub : pool).find((x) => !used.has(x.id) && (k !== "anasyn" || x.per === "analytical" || x.per === "synthetic")); if (alt) p = alt; }
    used.add(p.id);
    if (k === "find") return Q.find(sec.id === "s07" ? "vangogh" : R() < 0.5 ? "cezanne" : "vangogh", R);
    return Q[k](p, R);
  });
  return { tasks, pass: Math.ceil(n * 0.7), total: n, pids: uniq(tasks.map((t) => t.pid)) };
}
export function nodeDesc(node) { return node.type === "challenge" ? "Набери 70% верных ответов, чтобы открыть следующий раздел." : TYPES_DESC[node.type]; }
const TYPES_DESC = { deep: "Одна картина крупным планом и 3 вопроса.", compare: "Картины рядом: найди сходства и различия.", artist: "Коротко о художнике и его главных работах.", history: "Эпоха на ленте времени.", movement: "Черты стиля и его представители.", collection: "Подборка работ с короткими комментариями." };
