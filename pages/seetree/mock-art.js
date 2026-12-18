// Процедурные SVG-иллюстрации (мок-данные, без внешних картинок) и 8 уровней редкости.

export const RARITIES = [
  null,
  { level: 1, key: "common",    name: "Common",    ru: "Обычный",      color: "#9a948a", bg: "rgba(154,148,138,.14)" },
  { level: 2, key: "uncommon",  name: "Uncommon",  ru: "Необычный",    color: "#6fcf97", bg: "rgba(111,207,151,.14)" },
  { level: 3, key: "rare",      name: "Rare",      ru: "Редкий",       color: "#56b4ff", bg: "rgba(86,180,255,.14)" },
  { level: 4, key: "epic",      name: "Epic",      ru: "Эпический",    color: "#b78bff", bg: "rgba(183,139,255,.14)" },
  { level: 5, key: "mythic",    name: "Mythic",    ru: "Мифический",   color: "#f274b7", bg: "rgba(242,116,183,.14)" },
  { level: 6, key: "legendary", name: "Legendary", ru: "Легендарный",  color: "#f2a93b", bg: "rgba(242,169,59,.15)" },
  { level: 7, key: "relic",     name: "Relic",     ru: "Реликтовый",   color: "#ff6b57", bg: "rgba(255,107,87,.16)" },
  { level: 8, key: "divine",    name: "Divine",    ru: "Божественный", color: "#ffe394", bg: "rgba(255,227,148,.2)" },
];

const svgImg = (body, size = 160) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${body}</svg>`;
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return img;
};

// Картины для фонов ореолов и тематических кругов (400x400)
const PAINTING_DEFS = {
  // 3 ореола
  halo_light: `
    <defs>
      <radialGradient id="g" cx="35%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#ffd57e"/>
        <stop offset="45%" stop-color="#8b5a19"/>
        <stop offset="100%" stop-color="#120e0a"/>
      </radialGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <circle cx="148" cy="136" r="64" fill="#ffe7a8" opacity="0.28"/>
    <path d="M0 290 Q120 220 220 275 T400 245 L400 400 L0 400 Z" fill="#17110b" opacity="0.88"/>
    <path d="M125 60 L265 360 L70 360 Z" fill="#ffdf94" opacity="0.1"/>
  `,
  halo_form: `
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2a2344"/>
        <stop offset="55%" stop-color="#1b172b"/>
        <stop offset="100%" stop-color="#0d0b14"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <g stroke="#c4b5fd" stroke-opacity="0.28" fill="none" stroke-width="2">
      <rect x="65" y="65" width="270" height="270"/>
      <line x1="65" y1="155" x2="335" y2="155"/>
      <line x1="65" y1="245" x2="335" y2="245"/>
      <line x1="155" y1="65" x2="155" y2="335"/>
      <line x1="245" y1="65" x2="245" y2="335"/>
      <circle cx="200" cy="200" r="108"/>
      <path d="M65 335 L335 65" stroke-opacity="0.2"/>
    </g>
  `,
  halo_memory: `
    <defs>
      <radialGradient id="g" cx="50%" cy="42%" r="65%">
        <stop offset="0%" stop-color="#4e8c72"/>
        <stop offset="55%" stop-color="#1d3b31"/>
        <stop offset="100%" stop-color="#0c1512"/>
      </radialGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <ellipse cx="200" cy="185" rx="78" ry="102" fill="#8fd0b0" opacity="0.16"/>
    <path d="M90 340 C120 250 280 250 310 340 Z" fill="#10211b" opacity="0.9"/>
    <circle cx="200" cy="155" r="42" fill="#c9eedc" opacity="0.22"/>
    <path d="M60 285 Q140 230 200 270 T340 260" stroke="#8fd0b0" stroke-opacity="0.32" stroke-width="2" fill="none"/>
  `,

  // 4 тематических круга
  theme_nocturne: `
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0e1b38"/>
        <stop offset="60%" stop-color="#223e6e"/>
        <stop offset="100%" stop-color="#0a101e"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#sky)"/>
    <circle cx="275" cy="112" r="38" fill="#fef3c7" opacity="0.88"/>
    <circle cx="275" cy="112" r="64" fill="#fde68a" opacity="0.18"/>
    <path d="M0 255 Q95 210 190 245 T400 230 L400 400 L0 400 Z" fill="#070d1a"/>
    <path d="M40 285 Q200 265 360 288" stroke="#93c5fd" stroke-opacity="0.45" stroke-width="3" fill="none"/>
    <path d="M235 305 L310 305 M248 320 L298 320 M260 335 L288 335" stroke="#fde68a" stroke-opacity="0.42" stroke-width="3"/>
    <circle cx="96" cy="95" r="2.2" fill="#fff"/><circle cx="155" cy="70" r="1.8" fill="#fff"/><circle cx="330" cy="165" r="2" fill="#fff"/>
  `,
  theme_baroque: `
    <defs>
      <radialGradient id="b" cx="30%" cy="28%" r="75%">
        <stop offset="0%" stop-color="#ffbe5c"/>
        <stop offset="35%" stop-color="#9e3d21"/>
        <stop offset="75%" stop-color="#361414"/>
        <stop offset="100%" stop-color="#120808"/>
      </radialGradient>
    </defs>
    <rect width="400" height="400" fill="url(#b)"/>
    <path d="M0 400 L145 75 L340 400 Z" fill="#ffd894" opacity="0.12"/>
    <ellipse cx="210" cy="278" rx="115" ry="26" fill="#220d0b"/>
    <circle cx="170" cy="238" r="36" fill="#d97706" opacity="0.72"/>
    <circle cx="222" cy="248" r="28" fill="#b91c1c" opacity="0.78"/>
    <path d="M250 265 L268 185 L292 265 Z" fill="#fbbf24" opacity="0.65"/>
  `,
  theme_temple: `
    <defs>
      <linearGradient id="t" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2a2438"/>
        <stop offset="50%" stop-color="#3f3159"/>
        <stop offset="100%" stop-color="#13101c"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#t)"/>
    <path d="M85 330 L85 170 A115 115 0 0 1 315 170 L315 330 Z" fill="#d8b4fe" opacity="0.14"/>
    <g fill="#e9d5ff" opacity="0.28">
      <rect x="108" y="190" width="18" height="140"/>
      <rect x="155" y="190" width="18" height="140"/>
      <rect x="227" y="190" width="18" height="140"/>
      <rect x="274" y="190" width="18" height="140"/>
      <rect x="92" y="176" width="216" height="14"/>
    </g>
    <circle cx="200" cy="128" r="34" fill="#f3e8ff" opacity="0.34"/>
  `,
  theme_museum: `
    <defs>
      <radialGradient id="m" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stop-color="#b9935a"/>
        <stop offset="48%" stop-color="#4e3824"/>
        <stop offset="100%" stop-color="#140f0a"/>
      </radialGradient>
    </defs>
    <rect width="400" height="400" fill="url(#m)"/>
    <rect x="88" y="88" width="224" height="224" rx="8" fill="#1d140c" stroke="#e6c07b" stroke-width="6" stroke-opacity="0.55"/>
    <rect x="114" y="114" width="172" height="172" fill="#705132" opacity="0.45"/>
    <circle cx="200" cy="182" r="44" fill="#f4d89f" opacity="0.35"/>
    <path d="M114 286 Q170 218 225 250 T286 225 L286 286 Z" fill="#2a1d11" opacity="0.88"/>
  `,
};

// Картинки для узлов / сундуков / паков / божественных карт (160x160)
const NODE_ART_BODIES = [
  // 0: Глаз истока
  `<defs><radialGradient id="a" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#fff4d2"/><stop offset="55%" stop-color="#9c7a44"/><stop offset="100%" stop-color="#1b150e"/></radialGradient></defs>
   <rect width="160" height="160" fill="url(#a)"/>
   <path d="M18 80 Q80 26 142 80 Q80 134 18 80 Z" fill="#17110a" stroke="#f6e3b4" stroke-width="4"/>
   <circle cx="80" cy="80" r="24" fill="#e0a91b"/><circle cx="80" cy="80" r="10" fill="#140e07"/><circle cx="72" cy="72" r="5" fill="#fff"/>`,
  // 1: Золотой сундук света
  `<rect width="160" height="160" fill="#261b0e"/>
   <circle cx="80" cy="70" r="56" fill="#f59e0b" opacity="0.22"/>
   <rect x="34" y="64" width="92" height="58" rx="8" fill="#7c4a1d" stroke="#fbbf24" stroke-width="4"/>
   <path d="M34 68 Q80 34 126 68 Z" fill="#9a5c24" stroke="#fbbf24" stroke-width="4"/>
   <rect x="72" y="72" width="16" height="22" rx="3" fill="#fde68a"/>`,
  // 2: Тёплый мазок и солнце
  `<rect width="160" height="160" fill="#29170b"/>
   <circle cx="58" cy="54" r="34" fill="#fbbf24" opacity="0.82"/>
   <path d="M0 115 Q55 78 105 108 T160 95 L160 160 L0 160 Z" fill="#78350f"/>
   <path d="M22 132 Q88 94 148 136" stroke="#fde68a" stroke-width="5" fill="none" opacity="0.7"/>`,
  // 3: Синяя призма композиции
  `<rect width="160" height="160" fill="#16142b"/>
   <polygon points="80,22 136,126 24,126" fill="#6366f1" opacity="0.4" stroke="#c4b5fd" stroke-width="4"/>
   <line x1="12" y1="74" x2="148" y2="74" stroke="#fde68a" stroke-width="3" opacity="0.7"/>
   <circle cx="80" cy="86" r="14" fill="#e0e7ff" opacity="0.85"/>`,
  // 4: Изумрудный портретный медальон
  `<rect width="160" height="160" fill="#10241d"/>
   <circle cx="80" cy="80" r="56" fill="#1c3d32" stroke="#8fd0b0" stroke-width="3"/>
   <circle cx="80" cy="64" r="20" fill="#d1fae5" opacity="0.82"/>
   <path d="M44 126 C52 94 108 94 116 126 Z" fill="#6ee7b7" opacity="0.65"/>`,
  // 5: Свеча и тень (кьяроскуро)
  `<rect width="160" height="160" fill="#120c08"/>
   <radialGradient id="c" cx="50%" cy="40%" r="50%"><stop offset="0%" stop-color="#fde68a" stop-opacity="0.8"/><stop offset="100%" stop-color="#120c08" stop-opacity="0"/></radialGradient>
   <circle cx="80" cy="64" r="64" fill="url(#c)"/>
   <rect x="68" y="76" width="24" height="56" rx="4" fill="#f5ead4"/>
   <path d="M80 34 Q94 56 80 72 Q66 56 80 34 Z" fill="#fbbf24"/>`,
  // 6: Золотое сечение (спираль)
  `<rect width="160" height="160" fill="#1b1528"/>
   <rect x="26" y="34" width="108" height="92" fill="none" stroke="#c4b5fd" stroke-width="3" opacity="0.7"/>
   <path d="M134 126 A92 92 0 0 1 42 34 A56 56 0 0 1 98 90 A34 34 0 0 1 64 124" fill="none" stroke="#fde68a" stroke-width="4"/>`,
  // 7: Античная ваза / натюрморт
  `<rect width="160" height="160" fill="#1e1712"/>
   <ellipse cx="80" cy="128" rx="44" ry="10" fill="#0d0906"/>
   <path d="M58 46 L102 46 L94 64 C112 80 108 112 88 124 L72 124 C52 112 48 80 66 64 Z" fill="#c08457" stroke="#f5d0a9" stroke-width="3"/>`,
  // 8: Пак карт (Ореол)
  `<defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs>
   <rect width="160" height="160" fill="#19120b"/>
   <rect x="44" y="28" width="72" height="104" rx="10" fill="url(#p)" stroke="#fff3d1" stroke-width="4"/>
   <polygon points="80,48 98,80 80,112 62,80" fill="#fff3d1" opacity="0.88"/>`,
  // 9: Божественная карта (Тематический круг)
  `<defs><radialGradient id="d" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#fff8dc"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#3b1d0a"/></radialGradient></defs>
   <rect width="160" height="160" fill="url(#d)"/>
   <rect x="46" y="26" width="68" height="108" rx="8" fill="#1f140c" stroke="#ffe599" stroke-width="4"/>
   <circle cx="80" cy="70" r="18" fill="#ffe599"/>
   <path d="M80 40 L86 62 L108 70 L86 78 L80 100 L74 78 L52 70 L74 62 Z" fill="#fff7d6"/>`,
  // 10: Ночная волна / море
  `<rect width="160" height="160" fill="#0d1b2a"/>
   <circle cx="112" cy="46" r="18" fill="#fde68a" opacity="0.9"/>
   <path d="M0 98 Q40 76 80 96 T160 92 L160 160 L0 160 Z" fill="#1d4ed8" opacity="0.7"/>
   <path d="M0 118 Q50 102 100 120 T160 116 L160 160 L0 160 Z" fill="#0f172a"/>`,
  // 11: Багряный бархат / палитра
  `<rect width="160" height="160" fill="#2a1015"/>
   <circle cx="56" cy="58" r="22" fill="#ef4444" opacity="0.85"/>
   <circle cx="104" cy="58" r="20" fill="#f59e0b" opacity="0.85"/>
   <circle cx="80" cy="102" r="24" fill="#a855f7" opacity="0.75"/>
   <circle cx="80" cy="76" r="12" fill="#fef3c7" opacity="0.9"/>`,
];

export const paintingImages = {};
for (const [k, body] of Object.entries(PAINTING_DEFS)) {
  paintingImages[k] = svgImg(body, 400);
}

export const nodeImages = NODE_ART_BODIES.map((body) => svgImg(body, 160));
