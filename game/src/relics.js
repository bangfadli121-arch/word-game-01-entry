// relics.js — the 1-of-3 draft between rounds. Each relic carries its own
// inline SVG illustration (drawn in code, no image files) so the draft
// screen reads as illustrated cards, not plain text.
export const RELICS = [
  {
    id: 'vowel-charm',
    name: 'Vowel Charm',
    desc: '+15 points for every vowel (A E I O U) in a word you cast.',
    art: 'vowel',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><defs><linearGradient id="vg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5a524"/><stop offset="1" stop-color="#ff7847"/></linearGradient></defs><circle cx="60" cy="42" r="30" fill="none" stroke="url(#vg)" stroke-width="4"/><text x="60" y="56" text-anchor="middle" font-size="30" font-weight="bold" fill="#ffd76a" font-family="Georgia,serif">AEIOU</text><path d="M30 74 Q60 62 90 74" stroke="#ff9d2e" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'mult-blast',
    name: 'Multiplier Blast',
    desc: 'Words of 5+ letters trigger a multiplier blast: +x1 word multiplier.',
    art: 'blast',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><defs><radialGradient id="bg" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="#fff1b8"/><stop offset="0.5" stop-color="#f5a524"/><stop offset="1" stop-color="#ff5a2a"/></radialGradient></defs><path d="M60 6 L70 30 L96 26 L76 44 L92 66 L64 58 L52 84 L46 58 L18 62 L38 42 L22 24 L50 32 Z" fill="url(#bg)" stroke="#ffd76a" stroke-width="2"/><text x="60" y="52" text-anchor="middle" font-size="22" font-weight="bold" fill="#3a1500" font-family="Georgia,serif">x2</text></svg>`,
  },
  {
    id: 'prism-pouch',
    name: 'Prism Pouch',
    desc: 'A Prism Wildcard (any letter) is always waiting in your rack.',
    art: 'prism',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5a8a"/><stop offset="0.35" stop-color="#ffb347"/><stop offset="0.65" stop-color="#7ee787"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><polygon points="60,10 98,72 22,72" fill="url(#pg)" stroke="#fff" stroke-width="2" opacity="0.95"/><polygon points="60,26 84,66 36,66" fill="#0e1420" opacity="0.55"/><text x="60" y="60" text-anchor="middle" font-size="22" font-weight="bold" fill="#fff">★</text></svg>`,
  },
  {
    id: 'ember-core',
    name: 'Ember Core',
    desc: 'A Flame Tile is always in your rack. Flame doubles a word score.',
    art: 'ember',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><defs><radialGradient id="eg" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="#fff1b8"/><stop offset="0.45" stop-color="#ff9d2e"/><stop offset="1" stop-color="#ff3d00"/></radialGradient></defs><path d="M60 8 C74 26 92 36 92 58 A32 32 0 1 1 28 58 C28 44 40 38 44 24 C50 34 54 34 60 8 Z" fill="url(#eg)"/><circle cx="60" cy="60" r="12" fill="#fff1b8" opacity="0.85"/></svg>`,
  },
  {
    id: 'extra-time',
    name: 'Extra Time',
    desc: '+20 seconds on the clock every round from now on.',
    art: 'time',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><circle cx="60" cy="45" r="32" fill="#161d2e" stroke="#38bdf8" stroke-width="4"/><path d="M60 22 L60 45 L78 56" stroke="#7ee787" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="60" cy="45" r="4" fill="#ffd76a"/><text x="60" y="86" text-anchor="middle" font-size="13" font-weight="bold" fill="#38bdf8">+20s</text></svg>`,
  },
  {
    id: 'golden-quill',
    name: 'Golden Quill',
    desc: '+25% score on every word you cast for the rest of the run.',
    art: 'quill',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><defs><linearGradient id="qg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#b8860b"/><stop offset="1" stop-color="#ffd76a"/></linearGradient></defs><path d="M18 78 C34 44 62 22 100 12 C92 46 66 70 30 82 Z" fill="url(#qg)"/><path d="M30 78 L88 24" stroke="#7a5c00" stroke-width="2"/><path d="M100 12 L108 6" stroke="#ffd76a" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'coin-purse',
    name: 'Coin Purse',
    desc: 'Gold Tiles pay double coins (+20) and +10 points each.',
    art: 'coins',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><circle cx="42" cy="56" r="22" fill="#f5a524" stroke="#b8860b" stroke-width="3"/><circle cx="78" cy="50" r="22" fill="#ffd76a" stroke="#b8860b" stroke-width="3"/><text x="42" y="64" text-anchor="middle" font-size="22" font-weight="bold" fill="#7a5c00">$</text><text x="78" y="58" text-anchor="middle" font-size="22" font-weight="bold" fill="#7a5c00">$</text><circle cx="60" cy="28" r="14" fill="#ffcf3f" stroke="#b8860b" stroke-width="2"/><text x="60" y="34" text-anchor="middle" font-size="15" font-weight="bold" fill="#7a5c00">$</text></svg>`,
  },
  {
    id: 'longword-lore',
    name: 'Longword Lore',
    desc: 'Words of 7+ letters earn a +50 point lore bonus.',
    art: 'lore',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><rect x="26" y="12" width="68" height="62" rx="6" fill="#1c2740" stroke="#c084fc" stroke-width="3"/><path d="M38 30 H82 M38 42 H82 M38 54 H68" stroke="#c084fc" stroke-width="4" stroke-linecap="round"/><path d="M60 4 L66 14 L60 12 L54 14 Z" fill="#ffd76a"/><text x="60" y="86" text-anchor="middle" font-size="12" font-weight="bold" fill="#c084fc">7+ LETTERS +50</text></svg>`,
  },
  {
    id: 'grand-rack',
    name: 'Grand Rack',
    desc: 'Your rack grows to 10 tiles — more letters, bigger words.',
    art: 'rack',
    svg: `<svg viewBox="0 0 120 90" class="relic-art"><g font-family="Georgia,serif" font-weight="bold" font-size="16" text-anchor="middle"><rect x="8" y="26" width="20" height="26" rx="4" fill="#e8dcc3"/><text x="18" y="44" fill="#1a1207">S</text><rect x="32" y="26" width="20" height="26" rx="4" fill="#e8dcc3"/><text x="42" y="44" fill="#1a1207">P</text><rect x="56" y="26" width="20" height="26" rx="4" fill="#ff9d2e"/><text x="66" y="44" fill="#fff">E</text><rect x="80" y="26" width="20" height="26" rx="4" fill="#e8dcc3"/><text x="90" y="44" fill="#1a1207">L</text><rect x="98" y="26" width="14" height="26" rx="4" fill="#e8dcc3" opacity="0.6"/></g><text x="60" y="72" text-anchor="middle" font-size="13" font-weight="bold" fill="#ffd76a">10 TILES</text></svg>`,
  },
];

export function pickRelicDraft(rng, ownedRelics, count = 3) {
  const pool = RELICS.filter((r) => !ownedRelics.has(r.id));
  return rng.shuffle(pool).slice(0, Math.min(count, pool.length));
}

export function relicById(id) {
  return RELICS.find((r) => r.id === id);
}
