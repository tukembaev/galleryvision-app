// Аспекты каталога: детерминированно по названию, тегам, жанру, технике и приору направления.
import { ASPECTS, ASPECT_KEYS, FAMILIES, validateAspects } from "../../assets/js/core/aspects.js";

const RARITIES = ["common", "uncommon", "rare", "epic", "iconic", "sublime", "legendary", "divine"];
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const TIERS_IV = RARITIES.slice(0, 7);

const WORDS = {
  light: ["sun", "sunlight", "sunshine", "sunbeam", "sunset", "sunrise", "dawn", "daybreak", "candle", "candlelight", "candlelit", "lamp", "lamplight", "lantern", "illuminat*", "moonlight", "daylight", "morning", "evening", "dusk", "twilight", "noon", "gleam", "glow", "radiant"],
  shadow: ["night", "nighttime", "nocturne", "dark", "darkness", "eclipse", "shadow", "gloom", "midnight", "moonlight", "moonlit", "tenebr*"],
  fire: ["fire", "fires", "flame", "flaming", "burn", "burns", "burnt", "burning", "forge", "furnace", "kiln", "volcano", "volcanic", "vesuvius", "eruption", "lava", "smoke", "smoker", "smokers", "smoking", "hearth", "fireplace", "pyre", "torch", "blaze", "blazing", "inferno", "ember", "embers", "bonfire", "campfire", "firework", "fireworks", "phoenix", "hibachi", "crucible", "immolat*", "conflagration", "kitchen", "cooking", "cook", "pipe", "pipes", "incense", "anvil", "blacksmith", "cauldron", "oven", "stove", "brazier", "hell", "steam", "steamboat", "steamboats"],
  water: ["water", "waters", "sea", "seas", "ocean", "river", "rivers", "lake", "lakes", "wave", "waves", "harbor", "harbour", "rain", "rainfall", "bath", "bathing", "bathe", "fountain", "boat", "boats", "boating", "ship", "ships", "sail", "sails", "sailing", "coast", "shore", "beach", "bay", "canal", "stream", "creek", "waterfall", "port", "ports", "tide", "flood", "island", "isle", "ferry", "gulf", "strait", "pond", "seashore", "seacoast", "seascape", "seaside", "wharf", "quay", "brook", "cascade", "yacht", "ford", "seine", "thames", "rhine", "loire", "hudson", "bievre", "shower", "showers", "whale", "whales", "whaler", "whalers"],
  sky: ["sky", "skies", "cloud", "clouds", "cloudy", "moon", "moonrise", "star", "stars", "starry", "starlit", "weather", "fuji", "fugaku", "mist", "fog", "haze", "rainbow", "heaven", "firmament", "celestial", "planet", "planets", "constellation", "aurora", "overcast", "air"],
  earth: ["field", "fields", "harvest", "haystack", "haystacks", "hay", "wheat", "grain", "mountain", "mountains", "mount", "rock", "rocks", "valley", "plow", "plough", "plowing", "ploughing", "hill", "hills", "meadow", "pasture", "farm", "farmhouse", "vineyard", "cliff", "quarry", "desert", "dune", "moor", "heath", "plain", "plateau", "terrain", "soil", "peasant", "mill", "landscape", "landscapes", "road", "roads", "sandy", "pastoral", "campagna", "shepherd", "shepherds", "mont", "harvester", "harvesters", "reaper", "reapers"],
  nature: ["forest", "woods", "woodland", "wooded", "grove", "tree", "trees", "flower", "flowers", "garden", "animal", "animals", "bird", "birds", "horse", "horses", "dog", "dogs", "fish", "fishes", "fishing", "bamboo", "pine", "willow", "reed", "reeds", "blossom", "blossoms", "fruit", "fruits", "cattle", "cow", "cows", "sheep", "deer", "lion", "tiger", "crane", "cranes", "peacock", "leaf", "leaves", "rose", "roses", "iris", "irises", "peony", "plum", "cherry", "cherries", "fox", "cat", "cats", "bull", "swan", "swans", "duck", "ducks", "eagle", "hawk", "hare", "rabbit", "gibbon", "gibbons", "orchid", "lily", "tulip", "poppy", "poppies", "butterfly", "insect", "ox", "goat", "monkey", "squirrel", "goose", "geese", "falcon", "boar", "stag", "parrot", "partridge", "partridges", "ivy", "vine", "grape", "grapes", "apple", "apples", "peach", "peaches", "sunflower", "sunflowers", "primrose", "primroses", "cypress", "cypresses", "oak", "palms", "palm", "fauna", "flora", "beast", "wolf", "owl", "magpie", "arbor"],
  city: ["city", "cities", "street", "streets", "square", "squares", "bridge", "bridges", "venice", "paris", "view of", "views of", "architect", "architecture", "village", "town", "castle", "house", "houses", "gate", "gates", "piazza", "rome", "edo", "yoshiwara", "palace", "tower", "inn", "market", "boulevard", "avenue", "alley", "viaduct", "aqueduct", "rouen", "amsterdam", "toledo", "florence", "london", "kyoto", "metropolis", "courtyard", "terrace", "station", "pontoise", "louveciennes", "eragny", "argenteuil", "giverny", "strasbourg", "tivoli", "carriage", "shop"],
  face: ["portrait of", "portrait", "portraits", "self-portrait", "self portrait", "head of", "bust", "actor", "actors", "kabuki", "in the role", "role of", "as a", "player", "players", "musician", "musicians", "singer", "man", "men", "woman", "women", "child", "children", "girl", "girls", "boy", "boys", "lady", "madame", "mademoiselle", "baby", "infant", "figure", "figures", "couple", "group", "company", "companions", "cavalier", "odalisque", "hostess", "lacemaker", "spinner", "washerwoman", "party", "gathering", "attendants", "family", "bashi-bazouk", "sibylle", "ladies", "comtesse", "condesa", "countess", "goldsmith", "merrymaker", "merrymakers"],
  motion: ["dance", "dances", "dancing", "dancer", "dancers", "ballet", "battle", "battles", "hunt", "hunting", "hunters", "race", "racing", "storm", "storms", "stormy", "tempest", "wind", "winds", "gale", "procession", "war", "soldier", "soldiers", "cavalry", "siege", "combat", "skate", "skating", "rider", "riders", "gallop", "charge", "chase", "warrior", "warriors", "samurai", "regiment", "troops", "skirmish", "joust", "tournament", "parade", "marching", "duel", "wrestl*", "acrobat", "running", "cavalcade", "horse fair", "regatta", "rowing", "brawl", "defense", "defence", "captured", "capture", "abduction", "dragoon", "riding", "horseback", "equestrian", "flight", "gendarmes"],
  time: ["vanitas", "skull", "skulls", "clock", "hourglass", "hour-glass", "ruin", "ruins", "ruined", "season", "seasons", "autumn", "winter", "spring", "springtime", "summer", "snow", "snowy", "tomb", "tombs", "grave", "graves", "ancient", "frost", "memento", "ephemer*", "shrovetide", "ages of", "hour", "afternoon", "time", "burying", "burial"],
  memory: ["mourning", "mourn", "letter", "letters", "reading", "reader", "departure", "departing", "commemorat*", "farewell", "widow", "funeral", "exile", "elegy", "poem", "poems", "dispatch", "messenger", "lament", "lamentation", "grief", "memorial", "epitaph", "requiem", "death of", "ode", "souvenir", "recollection", "homer", "weeping", "poet", "poetry", "tale", "tales", "genji", "monogatari", "calligraphy", "album", "chapter", "song", "songs", "ballad", "collector", "collection", "accomplishments", "drama", "book", "books"],
  myth: ["venus", "apollo", "diana", "bacchus", "bacchante", "bacchantes", "hercules", "heracles", "psyche", "nymph", "nymphs", "legend", "legends", "demon", "demons", "otsu-e", "otsu e", "cupid", "jupiter", "zeus", "minerva", "athena", "juno", "neptune", "poseidon", "mercury", "hermes", "mars", "pluto", "proserpine", "persephone", "europa", "leda", "andromeda", "perseus", "theseus", "odysseus", "ulysses", "aeneas", "dido", "achilles", "troy", "trojan", "amazon", "amazons", "satyr", "satyrs", "medusa", "orpheus", "eurydice", "olympus", "ariadne", "adonis", "pandora", "prometheus", "icarus", "daedalus", "narcissus", "sphinx", "oedipus", "artemis", "aphrodite", "dionysus", "faun", "centaur", "centaurs", "siren", "sirens", "triton", "galatea", "pygmalion", "danae", "ganymede", "phaeton", "pegasus", "jason", "medea", "silenus", "pomona", "flora", "vertumnus", "ceres", "charon", "amor", "eros", "mythology", "mythical", "fable", "allegory", "goddess", "goddesses", "gods", "putti", "muse", "muses", "sibyl", "sibylle", "calypso", "telemachus", "angelica", "medoro", "herodias", "witch", "witches", "sorcer*", "magic", "dragon", "dragons", "echo", "rinaldo", "armida", "midas", "underworld", "immortals", "charon", "orion", "judgment of paris", "judgement of paris"],
  dream: ["dream", "dreams", "dreaming", "sleep", "sleeping", "asleep", "reverie", "vision", "visions", "fantas*", "fairy", "fairies", "ghost", "ghosts", "apparition", "phantom", "slumber", "trance", "nightmare", "enchant*", "siesta", "daydream", "illusion", "mirage", "imaginary", "imagination", "underworld", "charon", "miracle", "miracles"],
  sacred: ["madonna", "virgin", "christ", "saint", "saints", "annunciation", "crucifixion", "crucifix", "buddha", "kannon", "temple", "shrine", "angel", "angels", "nativity", "magi", "apostle", "apostles", "martyr", "martyrdom", "pieta", "resurrection", "ascension", "trinity", "moses", "abraham", "noah", "adam", "eve", "monk", "monks", "nun", "nuns", "holy", "baptism", "baptist", "prophet", "altar", "calvary", "savior", "saviour", "messiah", "assumption", "visitation", "pentecost", "deposition", "entombment", "adoration", "magdalen", "magdalene", "pilgrim", "hermit", "prayer", "mosque", "church", "chapel", "cathedral", "cross", "golgotha", "bodhisattva", "shakyamuni", "passion", "paradise", "creation of the world", "holy family", "last supper", "pietà", "hell", "solomon", "jacob", "isaac", "esther", "ahasuerus", "samson", "philistine", "philistines", "tamar", "tobit", "egypt", "samaritan", "immaculate", "conception", "blessing", "parable", "hagar", "ishmael", "fudo", "myoo", "daoist", "taoist", "preaching", "charity", "miracle", "miracles", "salome", "carthusian", "hail mary", "joan of arc"],
  silence: ["interior", "interiors", "solitude", "contemplation", "contemplating", "meditation", "still life", "room", "parlor", "parlour", "chamber", "kitchen", "vase", "quiet", "alone", "boudoir", "studio", "rest", "repose", "leisure", "trompe", "egg", "eggs", "meal"],
};

const GENRE = {
  marine: "water",
  animals: "nature",
  city: "city",
  portrait: "face",
  winter: "time",
  history: "memory",
  myth: "myth",
  religious: "sacred",
  stilllife: "silence",
  night: "shadow",
};

const TAG = {
  Men: "face", Women: "face", Boys: "face", Girls: "face", Children: "face", "Human Figures": "face",
  Actors: "face", Profiles: "face", Couples: "face", Family: "face", Princes: "face", Princesses: "face",
  Portraits: "face", "Female Nudes": "face", "Male Nudes": "face",
  Mountains: "earth", Hills: "earth", Roads: "earth", Farmers: "earth",
  Trees: "nature", Birds: "nature", Flowers: "nature", Animals: "nature", Bamboo: "nature", Leaves: "nature",
  Gardens: "nature", Horses: "nature", Dogs: "nature", Fish: "nature", Eagles: "nature", Cows: "nature",
  Pigs: "nature", Insects: "nature", Ducks: "nature", Roses: "nature", Sheep: "nature", Deer: "nature",
  Cranes: "nature", Peacocks: "nature", Monkeys: "nature", Rabbits: "nature", Pigeons: "nature", Geese: "nature",
  Squirrels: "nature", Lions: "nature", Cats: "nature", Donkeys: "nature", Dragonflies: "nature", Poppies: "nature",
  Falcons: "nature", Roosters: "nature", Crayfish: "nature",
  Boats: "water", Lakes: "water", Rivers: "water", Ships: "water", Streams: "water", Harbors: "water",
  Waterfalls: "water", Beaches: "water", Rain: "water", Washing: "water",
  Bridges: "city", Houses: "city", Gates: "city", Cities: "city", Paris: "city", "Street Scene": "city",
  Buildings: "city", Streets: "city", Inns: "city", Crowd: "city",
  "Virgin Mary": "sacred", Christ: "sacred", "Madonna and Child": "sacred", Angels: "sacred", Saints: "sacred",
  Buddhism: "sacred", "Mary Magdalene": "sacred", "Saint Jerome": "sacred", Crucifixion: "sacred",
  "Saint Francis": "sacred", "Saint John the Baptist": "sacred", "Saint Peter": "sacred", Buddha: "sacred",
  Shakyamuni: "sacred", Avalokiteshvara: "sacred", Bodhisattvas: "sacred", "Adoration of the Magi": "sacred",
  "Archangel Gabriel": "sacred", "Saint Anthony": "sacred", Resurrection: "sacred", "Saint Lucy": "sacred",
  Cross: "sacred", Joseph: "sacred", "Saint Christopher": "sacred", "Saint John the Evangelist": "sacred",
  Monks: "sacred", Jesus: "sacred", Annunciation: "sacred",
  Moon: "sky",
  Night: "shadow",
  Snow: "time", Winter: "time", Skulls: "time", Skeletons: "time", Watches: "time", Death: "time", Tombs: "time",
  Writing: "memory", Books: "memory", Sadness: "memory", Suffering: "memory", Lamentation: "memory",
  Interiors: "silence", "Still Life": "silence", Beds: "silence", Bedrooms: "silence", Pitchers: "silence",
  Dancing: "motion", Dancers: "motion", Hunting: "motion", Soldiers: "motion", Swords: "motion", Sports: "motion",
  Acrobats: "motion", "Bow and Arrow": "motion", Weapons: "motion",
  Volcanoes: "fire",
  Lamps: "light", Evening: "light",
  Dragons: "myth", Deities: "myth", Cupid: "myth", Centaurs: "myth", Midas: "myth", Orpheus: "myth",
  Eurydice: "myth", "Mythical Creatures": "myth", Apollo: "myth", Hercules: "myth", Jupiter: "myth",
  Minerva: "myth", Venus: "myth", Zodiac: "myth", Satyrs: "myth", Diana: "myth", Ariadne: "myth", Bacchus: "myth",
  "Don Quixote": "myth",
};

const MOVEMENT_PRIOR = { impressionism: "light", symbolism: "dream" };
const CARAVAGGIO = /caravaggio|ter brugghen|honthorst|baburen|manfredi|valentin de boulogne|gentileschi|stomer|ribera|georges de la tour|guercino/i;
const LUMINOUS = /kensett|heade|sanford robinson gifford|fitz henry lane|frederic edwin church/i;

const fold = (s) => String(s || "").normalize("NFD").replace(/\p{M}/gu, "").replace(/æ/g, "ae").replace(/œ/g, "oe").replace(/ø/g, "o").replace(/ß/g, "ss").toLowerCase();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function compile(list) {
  return list.map((raw) => {
    const stem = raw.endsWith("*");
    const body = esc(fold(stem ? raw.slice(0, -1) : raw)).replace(/\s+/g, "[^a-z0-9]+");
    const tail = stem ? "[a-z]*" : "(?:s|es)?";
    return new RegExp("(?:^|[^a-z0-9])" + body + tail + "(?![a-z0-9])", "i");
  });
}
const RX = Object.fromEntries(ASPECT_KEYS.map((k) => [k, compile(WORDS[k])]));

function hits(text, key) {
  const t = fold(text);
  let n = 0;
  for (const re of RX[key]) if (re.test(t)) n++;
  return n;
}

function nameLike(title) {
  if (/\(\s*(?:ca\.?\s*)?\d{3,4}/i.test(title)) return true;
  if (/\b(died|born)\b/i.test(title)) return true;
  return false;
}

const who = (work) => [work.a, work.ak, work.b].filter(Boolean).join(" ");
function shadowPrior(work) {
  return CARAVAGGIO.test(who(work));
}
function lightPrior(work) {
  return work.m === "impressionism" || LUMINOUS.test(who(work));
}

function scoreWork(work) {
  const tags = work.tg || [];
  const genres = work.g || [];
  const title = work.t || "";
  const named = nameLike(title) && !hits(title, "face");
  const rows = ASPECT_KEYS.map((k, order) => {
    let titleHits = hits(title, k);
    let tagHits = 0;
    for (const tag of tags) {
      if (TAG[tag] === k) tagHits++;
      else tagHits += hits(tag, k) ? 1 : 0;
    }
    let genreHits = 0;
    for (const g of genres) if (GENRE[g] === k) genreHits++;
    const techHits = hits(work.md || "", k) ? 1 : 0;
    let prior = 0;
    if (MOVEMENT_PRIOR[work.m] === k) prior = 0.5;
    if (k === "light" && lightPrior(work) && work.m !== "impressionism") prior = 0.5;
    if (k === "shadow" && shadowPrior(work)) prior = 0.5;
    if (k === "dream" && work.m === "symbolism") prior = 0.5;
    if (k === "face" && named) titleHits += 1;
    if (k === "city" && /judgment of paris|judgement of paris/i.test(title)) titleHits = 0;
    const direct = titleHits > 0 || tagHits > 0 || genreHits > 0;
    let score = 0;
    if (titleHits) score += 3;
    if (tagHits || genreHits) score += 2;
    if (techHits) score += 1;
    if (prior) score += 0.5;
    return { k, order, score, titleHits, tagHits, genreHits, techHits, prior, direct };
  });
  return rows;
}

function ukiyoPair(work, rows) {
  const by = Object.fromEntries(rows.map((r) => [r.k, r]));
  const waterish = by.water.titleHits + by.water.tagHits;
  const skyish = by.sky.titleHits + by.sky.tagHits;
  if (waterish > skyish) return "water";
  if (skyish > waterish) return "sky";
  return "sky";
}

function companion(work, have) {
  const g = new Set(work.g || []);
  const has = (k) => have.has(k);
  if ((g.has("portrait") || nameLike(work.t || "")) && !has("face")) return "face";
  if (g.has("stilllife") && !has("silence")) return "silence";
  if (work.m === "ukiyoe" && (g.has("landscape") || g.has("marine"))) {
    const pick = ukiyoPair(work, scoreWork(work));
    if (!has(pick)) return pick;
    const other = pick === "sky" ? "water" : "sky";
    if (!has(other)) return other;
  }
  if (lightPrior(work) && !has("light")) return "light";
  if (work.m === "symbolism" && !has("dream")) return "dream";
  if (shadowPrior(work) && !has("shadow")) return "shadow";
  if (g.has("religious") && !has("face")) return "face";
  if ((g.has("portrait") || nameLike(work.t || "")) && !has("silence")) return "silence";
  if (g.has("landscape") && !has("earth")) return "earth";
  if (g.has("landscape") && has("earth") && !has("sky") && !has("nature") && !has("water") && !has("city")) return "sky";
  if (g.has("animals") && !has("earth")) return "earth";
  if (g.has("history") && !has("face")) return "face";
  if (g.has("night") && !has("sky")) return "sky";
  if (g.has("winter") && !has("earth")) return "earth";
  if (g.has("myth") && !has("face")) return "face";
  if (g.has("marine") && !has("sky")) return "sky";
  if (!has("silence")) return "silence";
  if (!has("time")) return "time";
  return "earth";
}

function select(work) {
  const rows = scoreWork(work).filter((r) => r.score > 0);
  rows.sort((a, b) => b.score - a.score || b.titleHits - a.titleHits || (b.tagHits + b.genreHits) - (a.tagHits + a.genreHits) || a.order - b.order);
  const picked = rows.slice(0, 4);
  const have = new Set(picked.map((r) => r.k));
  let guard = 0;
  while (picked.length < 2 && guard++ < 4) {
    const k = companion(work, have);
    if (have.has(k)) break;
    picked.push({ k, order: ASPECT_KEYS.indexOf(k), score: 0, titleHits: 0, tagHits: 0, genreHits: 0, techHits: 0, prior: 0.5, direct: false, filled: true });
    have.add(k);
  }
  const main = picked.filter((r) => r.direct).sort((a, b) => b.score - a.score || b.titleHits - a.titleHits || a.order - b.order)[0] || picked[0];
  return { picked, main };
}

function down(tier, n) {
  return RARITIES[Math.max(0, RARITIES.indexOf(tier) - n)];
}
function up(tier) {
  const i = RARITIES.indexOf(tier);
  return i >= 0 && i < RARITIES.length - 1 ? RARITIES[i + 1] : null;
}

export function planAspects(museum, tierOf) {
  const plans = [];
  for (const work of museum) {
    const tier = tierOf.get(work.id);
    const { picked, main } = select(work);
    const strength = main.titleHits * 3 + (main.tagHits + main.genreHits) * 2 + main.techHits;
    const shineOk = !!(main.direct && main.titleHits > 0 && (main.tagHits > 0 || main.genreHits > 0) && tier !== "common" && up(tier));
    plans.push({ id: work.id, tier, picked, main: main.k, strength, shineOk, title: work.t || "", g: work.g || [], m: work.m });
  }
  const cap = Math.floor(museum.length * 0.12);
  const cand = plans.filter((p) => p.shineOk);
  const levels = [...new Set(cand.map((p) => p.strength))].sort((a, b) => a - b);
  let threshold = levels.length ? levels[levels.length - 1] + 1 : 1;
  for (const t of levels) {
    if (cand.filter((p) => p.strength >= t).length <= cap) { threshold = t; break; }
  }
  for (const p of plans) p.shine = p.shineOk && p.strength >= threshold;
  return { plans, threshold, cap, shining: plans.filter((p) => p.shine).length };
}

export function aspectsFromPlan(plan) {
  const tier = plan.tier;
  const out = [];
  const main = plan.picked.find((r) => r.k === plan.main) || plan.picked[0];
  const mainR = plan.shine ? up(tier) : tier;
  out.push([main.k, mainR, 1]);
  const rest = plan.picked.filter((r) => r.k !== main.k);
  for (const r of rest) {
    const drop = r.direct ? 1 : 2;
    out.push([r.k, down(tier, drop), 0]);
  }
  return out;
}

export function assignAll(museum, tierOf) {
  const { plans, threshold, cap, shining } = planAspects(museum, tierOf);
  const map = new Map();
  for (const p of plans) map.set(p.id, aspectsFromPlan(p));
  return { map, plans, threshold, cap, shining };
}

export function applyAspectOverrides(map, raw) {
  const notes = [];
  for (const [id, o] of Object.entries(raw || {})) {
    if (!o || !Array.isArray(o.as)) continue;
    if (!map.has(id)) { notes.push("as нет в каталоге: " + id); continue; }
    map.set(id, o.as);
    notes.push(id + " as" + (o.why ? " (" + o.why + ")" : ""));
  }
  return notes;
}

export function validateAll(museum, tierOf, map) {
  const errs = [];
  for (const work of museum) {
    const as = map.get(work.id);
    const e = validateAspects({ rarity: tierOf.get(work.id), aspects: as });
    if (e.length) errs.push(work.id + ": " + e.join("; "));
  }
  return errs;
}

export function balance(museum, tierOf, map) {
  const N = museum.length;
  const cell = () => Object.fromEntries(RARITIES.map((t) => [t, 0]));
  const byA = Object.fromEntries(ASPECT_KEYS.map((k) => [k, cell()]));
  const byF = Object.fromEntries(Object.keys(FAMILIES).map((k) => [k, cell()]));
  const totA = Object.fromEntries(ASPECT_KEYS.map((k) => [k, 0]));
  const totF = Object.fromEntries(Object.keys(FAMILIES).map((k) => [k, 0]));
  for (const work of museum) {
    const tier = tierOf.get(work.id);
    const keys = (map.get(work.id) || []).map((r) => r[0]);
    const fams = new Set();
    for (const k of keys) {
      byA[k][tier]++; totA[k]++;
      fams.add(ASPECTS[k].family);
    }
    for (const f of fams) { byF[f][tier]++; totF[f]++; }
  }
  return { N, byA, byF, totA, totF };
}

export function balanceText(bal) {
  const head = "аспект".padEnd(10) + ROMAN.map((r) => r.padStart(5)).join("") + "всего".padStart(7) + "%".padStart(7);
  const lines = [head];
  const row = (name, cells, tot) => name.padEnd(10) + RARITIES.map((t) => String(cells[t]).padStart(5)).join("") + String(tot).padStart(7) + (100 * tot / bal.N).toFixed(1).padStart(6) + "%";
  for (const k of ASPECT_KEYS) lines.push(row(ASPECTS[k].label, bal.byA[k], bal.totA[k]));
  lines.push("");
  for (const f of Object.keys(FAMILIES)) lines.push(row(FAMILIES[f].label, bal.byF[f], bal.totF[f]));
  const short = [];
  for (const k of ASPECT_KEYS) {
    if (bal.totA[k] / bal.N < 0.02) short.push(ASPECTS[k].label + " " + (100 * bal.totA[k] / bal.N).toFixed(1) + "%");
    for (const t of RARITIES.slice(0, 5)) if (bal.byA[k][t] < 3) short.push(ASPECTS[k].label + " " + ROMAN[RARITIES.indexOf(t)] + "=" + bal.byA[k][t]);
  }
  return { text: lines.join("\n"), short };
}

export function sampleLines(plans, map, n = 10) {
  let s = 20261217;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pool = [...plans];
  const pick = [];
  while (pick.length < n && pool.length) {
    const i = Math.floor(rnd() * pool.length);
    pick.push(pool.splice(i, 1)[0]);
  }
  return pick.map((p) => {
    const as = map.get(p.id).map(([k, r, main]) => (main ? "●" : "") + ASPECTS[k].label + " " + ROMAN[RARITIES.indexOf(r)]).join(", ");
    return ROMAN[RARITIES.indexOf(p.tier)] + " " + p.id + " " + (p.title || "").slice(0, 62) + " — " + as;
  });
}

export { TIERS_IV, RARITIES, ROMAN };
