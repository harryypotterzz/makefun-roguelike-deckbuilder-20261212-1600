// All art is code: inline SVG icons, enemy silhouettes and the tower scene.
// No image files, no fonts, no network — the dossier carries every pixel's
// recipe, and screenshots render identically everywhere.

const PATHS = {
  sword: 'M4 20 L16.5 7.5 M14 4 l6 6 -2.5 1 L16 9.5 14.5 11 13 9.5 11.5 8 13 6.5 Z M4 16 l4 4 M3 21 l2-2',
  shield: 'M12 3 l7 2.5 V11 c0 5 -3 8.5 -7 10 C8 19.5 5 16 5 11 V5.5 Z M12 6 v12',
  flame: 'M12 3 c1 4 -4 6 -4 10 a4.5 4.5 0 0 0 9 0 c0 -2 -1 -3.5 -2 -5 0 2 -1 2.5 -1.5 2.5 C14 8 13 5 12 3 Z',
  bolt: 'M13 2 L5 13 h5 l-1.5 9 L18 10 h-5.5 Z',
  lantern: 'M9 3 h6 M10 3 v2 M14 3 v2 M8 5 h8 l1 3 v9 l-1 3 H8 L7 17 V8 Z M12 9 c1.6 2 1.6 4 0 6 c-1.6 -2 -1.6 -4 0 -6 Z',
  sun: 'M12 8 a4 4 0 1 0 0 8 a4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.5 4.5 L6.5 6.5 M17.5 17.5 L19.5 19.5 M19.5 4.5 L17.5 6.5 M6.5 17.5 L4.5 19.5',
  moon: 'M20 14.5 A8.5 8.5 0 1 1 9.5 4 a7 7 0 0 0 10.5 10.5 Z',
  bell: 'M12 3 a1.8 1.8 0 0 1 1.8 1.8 C16 6 17 8 17 11 l1.5 5 h-13 L7 11 c0-3 1-5 3.2-6.2 A1.8 1.8 0 0 1 12 3 Z M10 19 a2.2 2.2 0 0 0 4 0',
  wave: 'M2 9 c3-3 6-3 9 0 s6 3 9 0 M2 15 c3-3 6-3 9 0 s6 3 9 0',
  drop: 'M12 3 c3 5 6 8 6 11 a6 6 0 0 1-12 0 c0-3 3-6 6-11 Z',
  wind: 'M3 8 h10 a3 3 0 1 0-3-3 M2 12 h14 a3 3 0 1 1-3 3 M3 16 h7',
  boot: 'M7 3 v9 l7 3 c2.5 1 4 2 4 4 v2 H5 v-3 l2-1.5 Z',
  chain: 'M9 15 l6-6 M10.5 6.5 l1.8-1.8 a3.5 3.5 0 0 1 5 5 L15.5 11.5 M13.5 17.5 l-1.8 1.8 a3.5 3.5 0 0 1-5-5 L8.5 12.5',
  anvil: 'M4 7 h13 l3 3 h-6 v3 h3 v4 H7 v-4 h3 v-3 H6 Z',
  dome: 'M4 20 a8 8 0 0 1 16 0 Z M12 4 v3 M4 20 h16 M8.5 20 a3.5 6 0 0 1 7 0',
  leaf: 'M5 19 C5 10 10 5 20 4 c0 10-5 15-13 15 M5 19 c2-6 6-10 11-12',
  rain: 'M7 15 a5 5 0 1 1 1.5-9.8 A6 6 0 0 1 20 8 a4 4 0 0 1-1 7 Z M8 18 l-1 3 M13 18 l-1 3 M18 18 l-1 3',
  crown: 'M4 18 L3 8 l6 4 3-7 3 7 6-4 -1 10 Z M4 21 h16',
  heart: 'M12 20 C6 15.5 3.5 12 3.5 8.8 A4.6 4.6 0 0 1 12 6 a4.6 4.6 0 0 1 8.5 2.8 C20.5 12 18 15.5 12 20 Z',
  gate: 'M5 21 V8 a7 7 0 0 1 14 0 v13 M5 13 h14 M12 5 v16 M9 21 v-8 M15 21 v-8',
  eye: 'M2.5 12 C6 5.5 18 5.5 21.5 12 C18 18.5 6 18.5 2.5 12 Z M12 9 a3 3 0 1 0 0 6 a3 3 0 0 0 0-6',
};

export function icon(name, cls = 'ic') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
    `stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `<path d="${PATHS[name] ?? PATHS.flame}"/></svg>`;
}

// Enemy silhouettes: a dark body, a rim of their hue, two lit eyes, and one
// identifying flourish each. `kind` keys match enemies.js `art` values.
// Each silhouette: a closed filled `body` plus stroked `detail` flourishes
// (arms, crowns, chains) drawn over it in the enemy's rim colour.
const BODIES = {
  thrall: { body: 'M50 10 a14 14 0 1 1-.1 0 M33 118 C33 72 38 42 50 38 C62 42 67 72 67 118 L58 107 L50 118 L42 107 Z',
    detail: 'M35 68 L15 96 M65 68 L85 96 M42 60 h16' },
  hound: { body: 'M20 80 C24 52 46 40 68 45 L88 32 L94 48 L80 58 C87 74 83 92 70 100 L68 118 L57 118 L53 102 L37 102 L31 118 L20 118 L22 97 C13 92 14 86 20 80 Z',
    detail: 'M88 32 L99 22 M30 66 C42 58 58 57 70 63 M84 52 l6 3' },
  wraith: { body: 'M50 7 C67 7 75 26 73 47 L81 114 L64 99 L50 115 L36 99 L19 114 L27 47 C25 26 33 7 50 7 Z',
    detail: 'M30 58 L11 78 M70 58 L89 78 M40 44 a10 13 0 0 0 20 0' },
  imp: { body: 'M50 22 a16 16 0 1 1-.1 0 M35 106 C37 66 42 47 50 45 C58 47 63 66 65 106 L56 95 L50 106 L44 95 Z',
    detail: 'M38 28 L24 6 L45 19 M62 28 L76 6 L55 19 M36 66 L17 52 M64 66 L83 52' },
  knight: { body: 'M37 12 h26 v22 l-13 9 -13-9 Z M29 118 C31 76 36 50 50 46 C64 50 69 76 71 118 Z',
    detail: 'M50 12 v31 M39 24 h22 M70 58 L90 32 M90 32 l5-14 M31 58 a13 16 0 0 0 1 30 Z M42 66 h16' },
  serpent: { body: 'M63 8 C80 12 85 29 74 40 C61 53 34 50 27 65 C20 80 39 90 58 88 C79 86 88 100 79 112 L58 119 C69 109 61 99 45 101 C24 103 10 88 17 69 C23 51 52 52 60 41 C67 32 60 21 49 22 L40 11 Z',
    detail: 'M40 11 L30 20 M52 70 C62 64 74 66 80 74' },
  husk: { body: 'M50 9 a15 15 0 1 1-.1 0 M31 118 C33 71 38 45 50 41 C62 45 67 71 69 118 L58 106 L50 118 L42 106 Z',
    detail: 'M39 60 a11 13 0 0 0 22 0 a11 13 0 0 0-22 0 M35 84 h30' },
  eater: { body: 'M50 14 a23 21 0 1 1-.1 0 M27 118 C29 83 36 60 50 56 C64 60 71 83 73 118 L60 106 L50 118 L40 106 Z',
    detail: 'M33 42 a17 13 0 0 0 34 0 M40 46 l3 6 M50 48 v7 M60 46 l-3 6' },
  revenant: { body: 'M50 18 a14 14 0 1 1-.1 0 M27 118 C29 69 36 43 50 39 C64 43 71 69 73 118 L60 104 L50 118 L40 104 Z',
    detail: 'M36 22 L50 4 L64 22 L50 15 Z M28 64 L7 90 M72 64 L93 90 M41 62 h18' },
  confessor: { body: 'M50 20 a13 13 0 1 1-.1 0 M29 118 C31 73 38 47 50 43 C62 47 69 73 71 118 L58 107 L50 118 L42 107 Z',
    detail: 'M50 3 L59 20 H41 Z M50 56 v30 M39 69 h22 M32 62 L16 82 M68 62 L84 82' },
  cantor: { body: 'M50 30 a15 15 0 1 1-.1 0 M23 122 C25 74 34 50 50 46 C66 50 75 74 77 122 L62 105 L50 122 L38 105 Z',
    detail: 'M30 28 L50 5 L70 28 L59 19 L50 30 L41 19 Z M27 68 L5 40 M73 68 L95 40 M5 40 v-9 M95 40 v-9 M42 72 a8 10 0 0 0 16 0' },
};
const EYE_Y = { hound: 46, serpent: 26, eater: 34, imp: 36, knight: 26 };

export function enemyArt(kind, hue, boss = false) {
  const eyeY = EYE_Y[kind] ?? 30;
  const eyeGap = kind === 'eater' ? 9 : 6;
  return `<svg class="enemy-svg${boss ? ' boss' : ''}" viewBox="0 0 100 126" aria-hidden="true">
    <defs><linearGradient id="eg-${kind}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${hue} 52% 40%)"/>
      <stop offset="1" stop-color="hsl(${hue} 62% 17%)"/></linearGradient></defs>
    <ellipse cx="50" cy="120" rx="34" ry="5" fill="rgba(0,0,0,.45)"/>
    <path d="${(BODIES[kind] ?? BODIES.thrall).body}" fill="url(#eg-${kind})"
      stroke="hsl(${hue} 80% 62%)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="${(BODIES[kind] ?? BODIES.thrall).detail}" fill="none"
      stroke="hsl(${hue} 85% 70%)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="50" cy="78" rx="13" ry="20" fill="hsl(${hue} 90% 65% / .14)"/>
    <circle cx="${50 - eyeGap}" cy="${eyeY}" r="2.6" fill="#ffd98a"/>
    <circle cx="${50 + eyeGap}" cy="${eyeY}" r="2.6" fill="#ffd98a"/>
    <circle cx="${50 - eyeGap}" cy="${eyeY}" r="5.5" fill="rgba(255,190,90,.18)"/>
    <circle cx="${50 + eyeGap}" cy="${eyeY}" r="5.5" fill="rgba(255,190,90,.18)"/>
  </svg>`;
}

/** Wren, the lantern-keeper: hooded cloak, raised lamp, warm halo. */
export function heroArt() {
  return `<svg class="hero-svg" viewBox="0 0 100 126" aria-hidden="true">
    <defs><radialGradient id="lampGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="rgba(255,196,96,.85)"/>
      <stop offset="1" stop-color="rgba(255,196,96,0)"/></radialGradient>
    <linearGradient id="cloak" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7a3b2e"/><stop offset="1" stop-color="#2c1a24"/></linearGradient></defs>
    <ellipse cx="50" cy="120" rx="32" ry="5" fill="rgba(0,0,0,.5)"/>
    <circle cx="76" cy="52" r="30" fill="url(#lampGlow)"/>
    <path d="M50 12 C62 12 68 24 66 38 L74 118 L60 106 L50 118 L40 106 L26 118 L34 38 C32 24 38 12 50 12 Z"
      fill="url(#cloak)" stroke="#e8a56b" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M38 34 a12 12 0 0 1 24 0 a12 10 0 0 1-24 0" fill="#17101c"/>
    <circle cx="45" cy="34" r="2.2" fill="#ffd98a"/><circle cx="55" cy="34" r="2.2" fill="#ffd98a"/>
    <path d="M62 58 L76 44" stroke="#e8a56b" stroke-width="3" stroke-linecap="round"/>
    <g stroke="#ffd98a" fill="rgba(255,180,80,.25)" stroke-width="1.8">
      <rect x="69" y="40" width="14" height="18" rx="3"/>
      <path d="M73 40 v-4 h6 v4 M76 46 c2.4 3 2.4 6 0 9 c-2.4-3-2.4-6 0-9" fill="#ffcf87"/>
    </g>
  </svg>`;
}

/** The drowned tower backdrop: moon, flooded arches, lit windows, tide. */
export function sceneArt(floor = 1) {
  let windows = '';
  for (let i = 0; i < 26; i++) {
    const x = 60 + ((i * 173) % 1160), y = 90 + ((i * 97) % 380);
    const lit = (i * 7 + floor) % 3 !== 0;
    windows += `<rect x="${x}" y="${y}" width="7" height="11" rx="3" fill="${lit ? 'rgba(255,190,100,.5)' : 'rgba(120,150,190,.18)'}"/>`;
  }
  return `<svg class="scene" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0b1026"/><stop offset=".55" stop-color="#16263f"/>
        <stop offset="1" stop-color="#0d2b33"/></linearGradient>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#123a44"/><stop offset="1" stop-color="#06141c"/></linearGradient>
    </defs>
    <rect width="1280" height="720" fill="url(#sky)"/>
    <circle cx="1085" cy="105" r="46" fill="#e9e2c8" opacity=".92"/>
    <circle cx="1068" cy="94" r="42" fill="#101a33" opacity=".55"/>
    <circle cx="1085" cy="105" r="86" fill="rgba(233,226,200,.07)"/>
    ${windows}
    <path d="M0 560 L150 470 L300 545 L470 455 L640 540 L820 450 L990 540 L1140 465 L1280 545 L1280 720 L0 720 Z" fill="#0a1622" opacity=".85"/>
    <path d="M545 720 L565 250 L600 180 L640 120 L680 180 L715 250 L735 720 Z" fill="#0d1c2c"/>
    <path d="M565 250 h150 M575 360 h130 M585 470 h110" stroke="rgba(140,180,220,.22)" stroke-width="5"/>
    <circle cx="640" cy="112" r="17" fill="#ffcf87"/><circle cx="640" cy="112" r="42" fill="rgba(255,190,100,.16)"/>
    <path d="M0 618 Q160 596 320 618 T640 618 T960 618 T1280 618 L1280 720 L0 720 Z" fill="url(#sea)" opacity=".92"/>
    <path d="M0 642 Q200 624 400 642 T800 642 T1280 642" fill="none" stroke="rgba(150,220,230,.28)" stroke-width="2.5"/>
    <path d="M0 676 Q240 658 480 676 T960 676 T1280 676" fill="none" stroke="rgba(150,220,230,.16)" stroke-width="2"/>
  </svg>`;
}
