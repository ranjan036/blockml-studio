// Original drawings for the Class 5 projects (CODE AI's own characters: no third-party art).
// Each export is an SVG string or a function returning one; rotation centres are given where used.
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const OUT = 'stroke="#1e293b" stroke-width="3" stroke-linejoin="round"';

// ---- backdrops (480 × 360) ------------------------------------------------------------
export const PARK = svg(480, 360, `<rect width="480" height="360" fill="#bae6fd"/><circle cx="410" cy="60" r="32" fill="#fde047"/>
<rect y="250" width="480" height="110" fill="#86efac"/><rect y="250" width="480" height="8" fill="#4ade80"/>
<circle cx="70" cy="200" r="45" fill="#22c55e"/><rect x="62" y="220" width="16" height="40" fill="#92400e"/>`);
export const SEA = svg(480, 360, `<rect width="480" height="360" fill="#38bdf8"/><rect y="300" width="480" height="60" fill="#fde68a"/>
<path d="M40 300 q10 -50 0 -90 M60 300 q-12 -40 4 -70 M420 300 q10 -60 -4 -100" stroke="#16a34a" stroke-width="6" fill="none"/>
<circle cx="120" cy="80" r="6" fill="#e0f2fe"/><circle cx="130" cy="60" r="4" fill="#e0f2fe"/><circle cx="350" cy="120" r="5" fill="#e0f2fe"/>`);
export const PARTY = svg(480, 360, `<rect width="480" height="360" fill="#fdf2f8"/><rect y="280" width="480" height="80" fill="#f9a8d4"/>
${[40, 120, 200, 280, 360, 440].map((x, i) => `<path d="M${x - 30} 0 L${x} 40 L${x + 30} 0" fill="${['#f472b6', '#facc15', '#60a5fa'][i % 3]}"/>`).join('')}
<text x="240" y="90" font-family="Arial" font-weight="bold" font-size="34" text-anchor="middle" fill="#db2777">Happy Birthday!</text>`);
export const SPACE = svg(480, 360, `<rect width="480" height="360" fill="#0f172a"/>${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 480}" cy="${(i * 53) % 360}" r="${1 + (i % 3) * 0.6}" fill="#e2e8f0"/>`).join('')}`);
export const STAGE_LIGHTS = svg(480, 360, `<rect width="480" height="360" fill="#312e81"/><path d="M60 0 L0 280 H140Z M240 0 L170 280 H310Z M420 0 L340 280 H480Z" fill="#fde68a" opacity="0.18"/><rect y="280" width="480" height="80" fill="#1e1b4b"/>`);
export const PLAIN = svg(480, 360, `<rect width="480" height="360" fill="#f8fafc"/>`);
export const ROAD = svg(480, 360, `<rect width="480" height="360" fill="#4ade80"/>
<path d="M240 -20 C 90 60, 400 140, 220 200 S 60 320, 240 390" fill="none" stroke="#475569" stroke-width="110"/>
<path d="M240 -20 C 90 60, 400 140, 220 200 S 60 320, 240 390" fill="none" stroke="#f8fafc" stroke-width="4" stroke-dasharray="14 12"/>`);
// The maze: walls are exactly #1e3a8a (dark blue), the finish is green; "touching colour" checks these.
export const MAZE = svg(480, 360, `<rect width="480" height="360" fill="#f1f5f9"/>
<g fill="#1e3a8a"><rect x="0" y="0" width="480" height="14"/><rect x="0" y="346" width="480" height="14"/><rect x="0" y="0" width="14" height="360"/><rect x="466" y="0" width="14" height="360"/>
<rect x="90" y="0" width="14" height="250"/><rect x="190" y="110" width="14" height="250"/><rect x="290" y="0" width="14" height="250"/><rect x="380" y="110" width="14" height="250"/></g>
<rect x="404" y="20" width="56" height="60" fill="#22c55e"/><text x="432" y="56" font-family="Arial" font-weight="bold" font-size="14" text-anchor="middle" fill="#fff">EXIT</text>`);
export const ROOM = svg(480, 360, `<rect width="480" height="360" fill="#fef3c7"/><rect y="270" width="480" height="90" fill="#d6a76c"/><rect x="330" y="60" width="110" height="80" fill="#bae6fd" ${OUT}/>`);

// ---- characters ---------------------------------------------------------------------
/** A cat walking: two leg positions. */
export const cat = (step) => svg(110, 90, `<path d="M18 30 Q2 20 6 6" stroke="#f97316" stroke-width="7" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="48" rx="32" ry="20" fill="#fb923c" ${OUT}/>
${step ? '<path d="M30 64 L24 84 M44 66 L48 86 M60 66 L56 86 M72 62 L80 82"' : '<path d="M30 64 L34 86 M44 66 L40 86 M60 66 L66 84 M72 62 L70 84"'} stroke="#1e293b" stroke-width="6" stroke-linecap="round"/>
<circle cx="84" cy="34" r="20" fill="#fb923c" ${OUT}/><path d="M70 20 L72 6 L82 16 M90 16 L98 6 L100 22" fill="#fb923c" ${OUT}/>
<circle cx="80" cy="32" r="3" fill="#1e293b"/><circle cx="93" cy="32" r="3" fill="#1e293b"/><path d="M84 40 q3 4 6 0" stroke="#1e293b" stroke-width="2" fill="none"/>`);
export const CAT_COSTUMES = [['walk 1', cat(0)], ['walk 2', cat(1)]];

export const FISH = (mouth) => svg(90, 60, `<path d="M10 30 L-0 12 L0 48Z" transform="translate(6 0)" fill="#f59e0b" ${OUT}/>
<ellipse cx="50" cy="30" rx="34" ry="22" fill="#fbbf24" ${OUT}/><circle cx="66" cy="24" r="5" fill="#fff" stroke="#1e293b" stroke-width="2"/><circle cx="67" cy="24" r="2" fill="#1e293b"/>
${mouth ? '<path d="M84 30 L72 36 L84 42Z" fill="#7c2d12"/>' : '<path d="M76 36 q4 2 8 -1" stroke="#1e293b" stroke-width="2" fill="none"/>'}<path d="M40 14 q8 16 0 32" stroke="#d97706" stroke-width="3" fill="none"/>`);
export const FISH_COSTUMES = [['swim', FISH(false)], ['munch', FISH(true)]];
export const FOOD = svg(30, 30, `<circle cx="15" cy="15" r="11" fill="#a16207" ${OUT}/><circle cx="11" cy="12" r="2" fill="#fde68a"/><circle cx="18" cy="17" r="2" fill="#fde68a"/>`);
export const MOUSE = svg(60, 44, `<path d="M6 30 Q-4 40 2 20" stroke="#64748b" stroke-width="3" fill="none"/><ellipse cx="30" cy="28" rx="22" ry="13" fill="#cbd5e1" ${OUT}/>
<circle cx="44" cy="14" r="8" fill="#f9a8d4" ${OUT}/><circle cx="48" cy="26" r="2.5" fill="#1e293b"/><circle cx="56" cy="30" r="3" fill="#f472b6"/>`);
export const CHEESE = svg(44, 34, `<path d="M4 30 L40 30 L40 10 L4 22Z" fill="#facc15" ${OUT}/><circle cx="20" cy="24" r="3" fill="#ca8a04"/><circle cx="32" cy="18" r="3" fill="#ca8a04"/>`);

/** A child character for the birthday card and the story, with two arm poses. */
export const kid = (wave) => svg(80, 120, `<circle cx="40" cy="26" r="20" fill="#fcd9b6" ${OUT}/><path d="M20 22 Q40 0 60 22" fill="#422006"/>
<circle cx="33" cy="26" r="2.5" fill="#1e293b"/><circle cx="47" cy="26" r="2.5" fill="#1e293b"/><path d="M33 35 q7 6 14 0" stroke="#1e293b" stroke-width="2.5" fill="none"/>
<rect x="22" y="46" width="36" height="42" rx="8" fill="#38bdf8" ${OUT}/>
${wave ? '<path d="M58 52 L74 28" stroke="#fcd9b6" stroke-width="8" stroke-linecap="round"/>' : '<path d="M58 52 L66 78" stroke="#fcd9b6" stroke-width="8" stroke-linecap="round"/>'}
<path d="M22 52 L14 78" stroke="#fcd9b6" stroke-width="8" stroke-linecap="round"/><path d="M32 88 V114 M48 88 V114" stroke="#1e293b" stroke-width="8" stroke-linecap="round"/>`);
export const KID_COSTUMES = [['stand', kid(false)], ['wave', kid(true)]];
export const CAKE = svg(90, 90, `<rect x="10" y="44" width="70" height="38" rx="6" fill="#f9a8d4" ${OUT}/><rect x="10" y="44" width="70" height="10" fill="#fff" opacity="0.7"/>
${[28, 45, 62].map((x) => `<rect x="${x - 3}" y="22" width="6" height="22" fill="#60a5fa"/><path d="M${x} 8 q6 8 0 14 q-6 -6 0 -14" fill="#f59e0b"/>`).join('')}`);
export const BALLOON = (fill) => svg(50, 80, `<ellipse cx="25" cy="26" rx="20" ry="24" fill="${fill}" ${OUT}/><path d="M25 50 l-4 6 h8z" fill="${fill}"/><path d="M25 56 q6 10 -2 22" stroke="#475569" stroke-width="2" fill="none"/><ellipse cx="18" cy="18" rx="5" ry="8" fill="#fff" opacity="0.5"/>`);
export const POP = svg(60, 60, `<path d="M30 4 L35 22 L54 16 L40 30 L56 44 L36 40 L30 58 L24 40 L4 44 L20 30 L6 16 L25 22Z" fill="#facc15" ${OUT}/>`);

/** The astronaut, the rocket and the planets. */
export const ASTRONAUT = svg(70, 90, `<rect x="16" y="38" width="38" height="40" rx="10" fill="#f8fafc" ${OUT}/><rect x="4" y="42" width="14" height="28" rx="5" fill="#cbd5e1" ${OUT}/>
<circle cx="35" cy="26" r="22" fill="#f8fafc" ${OUT}/><rect x="20" y="16" width="30" height="20" rx="9" fill="#38bdf8" ${OUT}/><path d="M26 20 h8" stroke="#e0f2fe" stroke-width="3"/>
<rect x="24" y="78" width="9" height="10" fill="#94a3b8"/><rect x="38" y="78" width="9" height="10" fill="#94a3b8"/><circle cx="35" cy="56" r="4" fill="#f43f5e"/>`);
export const planet = (name, fill, r, ring = false) => svg(2 * r + (ring ? 40 : 10), 2 * r + 10, `${ring ? `<path d="M2 ${r + 5} A ${r + 18} ${r / 3} 0 0 1 ${2 * r + 38} ${r + 5}" fill="none" stroke="#fde68a" stroke-width="6"/>` : ''}
<circle cx="${r + (ring ? 20 : 5)}" cy="${r + 5}" r="${r}" fill="${fill}" ${OUT}/>${name === 'Earth' ? `<path d="M${r - 6} ${r - 10} q10 -6 16 6 q-8 8 -16 -6 M${r + 4} ${r + 10} q12 2 10 12 q-12 -2 -10 -12" fill="#22c55e"/>` : ''}
${ring ? `<path d="M2 ${r + 5} A ${r + 18} ${r / 3} 0 0 0 ${2 * r + 38} ${r + 5}" fill="none" stroke="#fde68a" stroke-width="6"/>` : ''}
${name === 'Jupiter' ? `<path d="M${r - r + 8} ${r} h${2 * r - 6} M${8} ${r + 12} h${2 * r - 10}" stroke="#b45309" stroke-width="5"/>` : ''}`);
export const PLANETS = [['Earth', '#3b82f6', 30], ['Moon', '#cbd5e1', 18], ['Mars', '#ef4444', 24], ['Jupiter', '#f59e0b', 40], ['Saturn', '#eab308', 32, true]];
export const rocket = (flame) => svg(60, 110, `<path d="M30 4 Q52 30 48 70 H12 Q8 30 30 4Z" fill="#f1f5f9" ${OUT}/><circle cx="30" cy="40" r="9" fill="#38bdf8" ${OUT}/>
<path d="M12 56 L2 80 L14 74Z M48 56 L58 80 L46 74Z" fill="#ef4444" ${OUT}/>${flame ? '<path d="M18 72 Q30 112 42 72Z" fill="#f97316"/><path d="M24 72 Q30 96 36 72Z" fill="#fde047"/>' : ''}`);
export const ROCKET_COSTUMES = [['ready', rocket(false)], ['flying', rocket(true)]];

/** The dancer: three poses. */
export const dancer = (pose) => {
  const arms = [['M24 50 L8 70', 'M56 50 L72 70'], ['M24 50 L8 26', 'M56 50 L72 26'], ['M24 50 L6 46', 'M56 50 L76 30']][pose];
  const legs = [['M32 88 L28 116', 'M48 88 L52 116'], ['M32 88 L18 112', 'M48 88 L62 112'], ['M32 88 L30 116', 'M48 88 L66 100']][pose];
  return svg(80, 120, `<circle cx="40" cy="24" r="18" fill="#c08457" ${OUT}/><path d="M22 20 Q40 -2 58 20" fill="#1e293b"/><circle cx="34" cy="24" r="2.5" fill="#1e293b"/><circle cx="46" cy="24" r="2.5" fill="#1e293b"/><path d="M33 32 q7 6 14 0" stroke="#1e293b" stroke-width="2.5" fill="none"/>
<rect x="24" y="42" width="32" height="46" rx="8" fill="#a855f7" ${OUT}/>${[...arms, ...legs].map((d) => `<path d="${d}" stroke="#c08457" stroke-width="8" stroke-linecap="round"/>`).join('')}`);
};
export const DANCER_COSTUMES = [['pose 1', dancer(0)], ['pose 2', dancer(1)], ['pose 3', dancer(2)]];

/** Emoji faces for the Emoji Mirror. */
export const emoji = (kind) => svg(140, 140, `<circle cx="70" cy="70" r="62" fill="#fde047" ${OUT}/>
${kind === 'sleepy' ? '<path d="M38 58 q10 8 20 0 M82 58 q10 8 20 0" stroke="#1e293b" stroke-width="4" fill="none"/>' : '<circle cx="48" cy="56" r="8" fill="#1e293b"/><circle cx="92" cy="56" r="8" fill="#1e293b"/>'}
${{ happy: '<path d="M38 86 Q70 120 102 86" fill="#fff" stroke="#1e293b" stroke-width="4"/>', surprised: '<ellipse cx="70" cy="96" rx="14" ry="18" fill="#7f1d1d"/>', sleepy: '<path d="M52 96 h36" stroke="#1e293b" stroke-width="4"/><text x="104" y="40" font-family="Arial" font-weight="bold" font-size="22" fill="#1d4ed8">z</text>', calm: '<path d="M50 94 h40" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>' }[kind]}`);
export const EMOJI_COSTUMES = ['calm', 'happy', 'surprised', 'sleepy'].map((k) => [k, emoji(k)]);

/** Parachute Pal: a small robot falling, or flying up under its parachute. */
export const pal = (chute) => svg(110, 150, `${chute ? `<path d="M8 50 Q55 -10 102 50Z" fill="#f43f5e" ${OUT}/><path d="M8 50 Q30 40 55 50 Q80 40 102 50" fill="#fda4af" ${OUT}/><path d="M12 50 L44 96 M98 50 L66 96 M55 50 L55 96" stroke="#475569" stroke-width="2"/>` : '<rect x="44" y="76" width="22" height="20" rx="5" fill="#f43f5e" stroke="#1e293b" stroke-width="3"/><path d="M48 84 h14" stroke="#fda4af" stroke-width="3"/>'}
<rect x="36" y="94" width="38" height="34" rx="10" fill="#0ea5e9" ${OUT}/><circle cx="48" cy="108" r="5" fill="#fff"/><circle cx="62" cy="108" r="5" fill="#fff"/><circle cx="48" cy="108" r="2" fill="#1e293b"/><circle cx="62" cy="108" r="2" fill="#1e293b"/>
${chute ? '<path d="M48 119 q7 5 14 0" stroke="#1e293b" stroke-width="2.5" fill="none"/>' : '<ellipse cx="55" cy="120" rx="5" ry="4" fill="#1e293b"/>'}<path d="M42 128 v14 M68 128 v14" stroke="#1e293b" stroke-width="5" stroke-linecap="round"/>`);
export const PAL_COSTUMES = [['falling', pal(false)], ['flying', pal(true)]];
export const SKY = svg(480, 360, `<rect width="480" height="360" fill="#bfdbfe"/><ellipse cx="90" cy="80" rx="50" ry="18" fill="#fff"/><ellipse cx="360" cy="130" rx="60" ry="20" fill="#fff"/><rect y="320" width="480" height="40" fill="#4ade80"/>`);
export const STAR = svg(40, 40, `<path d="M20 2 L25 15 L39 15 L28 24 L32 38 L20 30 L8 38 L12 24 L1 15 L15 15Z" fill="#facc15" ${OUT}/>`);

export const BASKET = svg(100, 60, `<path d="M6 14 H94 L82 56 H18Z" fill="#b45309" ${OUT}/><path d="M18 26 H82 M24 40 H76" stroke="#78350f" stroke-width="3"/>`);
export const fruit = (fill, leaf = '#16a34a') => svg(44, 48, `<circle cx="22" cy="28" r="17" fill="${fill}" ${OUT}/><path d="M22 12 q2 -8 10 -8 q-2 8 -10 8" fill="${leaf}"/><ellipse cx="16" cy="22" rx="4" ry="6" fill="#fff" opacity="0.45"/>`);
export const FRUIT_COSTUMES = [['apple', fruit('#ef4444')], ['orange', fruit('#f97316')], ['grapes', fruit('#a855f7')]];
export const BRUSH = svg(24, 24, `<circle cx="12" cy="12" r="9" fill="#f43f5e" ${OUT}/>`);

/** The talking pet (a dog): sit, jump, dance and sleep. */
export const dog = (pose) => {
  const body = pose === 'jump' ? 'translate(0 -18)' : '';
  return svg(120, 110, `<g transform="${body}"><ellipse cx="58" cy="${pose === 'sit' ? 70 : 64}" rx="34" ry="${pose === 'sit' ? 24 : 20}" fill="#d6a76c" ${OUT}/>
<path d="${pose === 'dance' ? 'M34 76 L18 92 M80 76 L98 90' : 'M36 80 L34 102 M78 80 L80 102'}" stroke="#1e293b" stroke-width="7" stroke-linecap="round"/>
<path d="M24 58 q-16 -10 -12 -26" stroke="#d6a76c" stroke-width="7" fill="none" stroke-linecap="round"/>
<circle cx="88" cy="40" r="22" fill="#d6a76c" ${OUT}/><path d="M72 26 q-8 18 2 26 M102 26 q8 18 -2 26" fill="#92400e" ${OUT}/>
${pose === 'sleep' ? '<path d="M80 38 h6 M92 38 h6" stroke="#1e293b" stroke-width="3"/>' : '<circle cx="82" cy="38" r="3" fill="#1e293b"/><circle cx="96" cy="38" r="3" fill="#1e293b"/>'}<ellipse cx="89" cy="48" rx="5" ry="4" fill="#1e293b"/></g>`);
};
export const DOG_COSTUMES = ['stand', 'sit', 'jump', 'dance', 'sleep'].map((k) => [k, dog(k)]);

/** A friendly helper robot for the apps (calculator, quiz, tutor). */
export const helper = (mood = 'smile') => svg(110, 120, `<rect x="51" y="2" width="8" height="16" fill="#475569"/><circle cx="55" cy="6" r="6" fill="#facc15"/>
<rect x="10" y="18" width="90" height="74" rx="18" fill="#1d4ed8" ${OUT}/><circle cx="38" cy="48" r="9" fill="#fff"/><circle cx="72" cy="48" r="9" fill="#fff"/><circle cx="39" cy="49" r="4" fill="#1e293b"/><circle cx="73" cy="49" r="4" fill="#1e293b"/>
${mood === 'smile' ? '<path d="M38 70 Q55 82 72 70" fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>' : mood === 'oops' ? '<circle cx="55" cy="74" r="7" fill="#facc15"/>' : '<path d="M40 74 H70" stroke="#facc15" stroke-width="5" stroke-linecap="round"/>'}
<rect x="30" y="96" width="50" height="20" rx="6" fill="#facc15" ${OUT}/>`);
export const HELPER_COSTUMES = [['smile', helper('smile')], ['oops', helper('oops')], ['think', helper('think')]];
export const voteCard = (label, fill) => svg(120, 120, `<rect x="4" y="4" width="112" height="112" rx="18" fill="${fill}" ${OUT}/><text x="60" y="72" font-family="Arial" font-weight="bold" font-size="22" text-anchor="middle" fill="#fff">${label}</text>`);

export const RUNNER = svg(30, 30, `<circle cx="15" cy="15" r="12" fill="#f43f5e" ${OUT}/><circle cx="11" cy="12" r="2" fill="#fff"/><circle cx="19" cy="12" r="2" fill="#fff"/>`);
export const SHIP = svg(70, 60, `<path d="M35 4 L64 54 L35 44 L6 54Z" fill="#38bdf8" ${OUT}/><circle cx="35" cy="30" r="7" fill="#e0f2fe" ${OUT}/>`);
export const METEOR = svg(56, 56, `<circle cx="28" cy="28" r="22" fill="#78716c" ${OUT}/><circle cx="20" cy="22" r="5" fill="#57534e"/><circle cx="34" cy="34" r="6" fill="#57534e"/>`);
export const CAR = svg(40, 70, `<rect x="6" y="6" width="28" height="58" rx="10" fill="#ef4444" ${OUT}/><rect x="10" y="16" width="20" height="12" rx="3" fill="#bae6fd"/><rect x="0" y="12" width="6" height="14" fill="#1e293b"/><rect x="34" y="12" width="6" height="14" fill="#1e293b"/><rect x="0" y="46" width="6" height="14" fill="#1e293b"/><rect x="34" y="46" width="6" height="14" fill="#1e293b"/>`);
export const NUMBER_BOT = helper('think');
