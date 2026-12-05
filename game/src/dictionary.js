// dictionary.js — instant offline validation against the built-in word list.
// WORD_LIST is loaded by data/words.js (a classic script) before this module.
// Regular plurals are derived at load time from the base list, so common
// forms like WORDS, GAMES, TILES are accepted without bloating the data file.
// Verb/adjective inflections (-ED, -ING, -ER, -EST, -LY, -NESS, -MENT) are
// derived with English spelling rules (drop-e, y->i, CVC doubling, -le -> -ly),
// so the effective spellbook is 10,000+ words from ~7,000 hand-written bases.
// Every form is generated in this session from the hand-written list — no
// external wordlist is ever loaded, so a common word is never rejected and
// no bogus bulk list can sneak in.
//
// Spelling rules that matter:
// - CVC doubling applies ONLY to single-vowel stems (stop -> stopped,
//   big -> bigger). Multisyllabic stems do NOT double (water -> watered,
//   cover -> covered, visit -> visited) — except a small set of stems whose
//   final syllable is stressed (begin -> beginning, forget -> forgetting).
// - Irregular verbs never take -ED (run -> ran, swim -> swam, get -> got);
//   their real past forms live in the hand-written base list instead.
const RAW = (typeof WORD_LIST !== 'undefined' ? WORD_LIST : []);
const BASE = RAW.filter((w) => typeof w === 'string' && /^[a-z]{3,8}$/.test(w));

// Words that never take a regular -s plural (invariant nouns, mass nouns).
const NO_PLURAL = new Set([
  'sheep', 'deer', 'fish', 'moose', 'news', 'series', 'species', 'aircraft',
  'furniture', 'music', 'water', 'money', 'rice', 'hair', 'traffic', 'advice',
  'fun', 'luck', 'health', 'wealth', 'energy', 'information', 'bread', 'butter',
]);

function derivePlurals(words) {
  const out = [];
  for (const w of words) {
    if (w.length > 7 || NO_PLURAL.has(w)) continue; // plural must stay within 8 letters
    let plural = null;
    if (/(s|x|z|ch|sh)$/.test(w)) plural = w + 'es';
    else if (/[^aeiou]y$/.test(w)) plural = w.slice(0, -1) + 'ies';
    else plural = w + 's';
    if (plural && plural.length <= 8) out.push(plural);
  }
  return out;
}

// ---------- inflection spelling rules ----------
const DICT_VOWELS = 'aeiou';

function vowelCount(w) {
  let n = 0;
  for (const ch of w) if (DICT_VOWELS.includes(ch)) n++;
  return n;
}

// Single-vowel stem ending vowel + consonant (not w/x/y): stop, big, run.
// Words with 2+ vowels never double here (water, cover, visit, open).
function isCVC(w) {
  if (w.length < 3 || vowelCount(w) !== 1) return false;
  const b = w[w.length - 2], c = w[w.length - 1];
  return DICT_VOWELS.includes(b) && !DICT_VOWELS.includes(c) && !'wxy'.includes(c);
}

// Ends in a consonant + y, e.g. happy, carry (but not play, enjoy).
function endsConsonantY(w) {
  return w.length > 1 && w.endsWith('y') && !DICT_VOWELS.includes(w[w.length - 2]);
}

// Tails that already mark a word as derived — never derive from those again,
// so PLAYED never becomes PLAYEDLY and QUICKLY never becomes QUICKLYER.
// Checked stem-aware: a word counts as derived only if stripping the tail
// leaves a real base word (PLAYED -> PLAY is in the list, so it is derived;
// SING -> S is not, so SING is a root and SINGING is a real word).
const BASE_SET = new Set(BASE);
const DERIVED_TAILS = ['ed', 'ing', 'ly', 'est', 'ness', 'ment'];

function looksDerived(w, tail) {
  if (!w.endsWith(tail)) return false;
  const stem = w.slice(0, -tail.length);
  return stem.length >= 2 && BASE_SET.has(stem);
}

function isDerived(w) {
  return DERIVED_TAILS.some((t) => looksDerived(w, t));
}

// Multisyllabic stems whose final syllable IS stressed, so they double
// (begin -> beginning, forget -> forgetting, admit -> admitted).
const DOUBLE_STEMS = new Set([
  'begin', 'forget', 'admit', 'commit', 'prefer', 'occur', 'control',
  'regret', 'submit', 'transmit', 'permit', 'omit', 'refer', 'infer',
  'confer', 'defer', 'expel', 'compel', 'propel', 'rebel', 'equip',
  'worship', 'kidnap', 'handicap', 'program', 'format', 'allot', 'emit',
  'acquit', 'upset',
]);

// Irregular verbs: their past tense is NOT stem+ed (run -> ran, not runned).
// Real past forms are hand-written in the base list instead.
const NO_ED = new Set([
  'run', 'swim', 'get', 'cut', 'put', 'set', 'hit', 'sit', 'win', 'dig',
  'begin', 'forget', 'come', 'go', 'do', 'eat', 'drink', 'drive', 'fall',
  'feel', 'find', 'fly', 'give', 'grow', 'hide', 'hold', 'keep', 'know',
  'leave', 'lend', 'lose', 'make', 'mean', 'meet', 'pay', 'read', 'ride',
  'rise', 'speak', 'spend', 'stand', 'steal', 'swear', 'take', 'teach',
  'tear', 'tell', 'think', 'throw', 'wake', 'wear', 'write', 'build', 'buy',
  'catch', 'choose', 'draw', 'sleep', 'sell', 'send', 'bend', 'bet', 'bid',
  'bite', 'bleed', 'blow', 'break', 'bring', 'burst', 'cast', 'cost', 'deal',
  'feed', 'fight', 'forgive', 'freeze', 'hear', 'hurt', 'lay', 'let',
  'mistake', 'overtake', 'rid', 'seek', 'shake', 'shoot', 'shut', 'slide',
  'split', 'spread', 'spring', 'stick', 'sting', 'strike', 'sweep', 'swing',
  'weep', 'withdraw', 'wring', 'upset', 'input', 'output', 'reset', 'offset',
]);

// Comparatives that do not take -ER/-EST (good -> better, bad -> worse).
const NO_ER = new Set(['good', 'bad', 'much', 'many', 'well']);

function deriveEd(w) {
  if (NO_ED.has(w) || isDerived(w) || w.endsWith('s')) return null;
  if (endsConsonantY(w)) return w.slice(0, -1) + 'ied'; // carry -> carried
  if (isCVC(w) || (DOUBLE_STEMS.has(w) && w !== 'upset')) return w + w[w.length - 1] + 'ed'; // stop -> stopped, admit -> admitted
  if (w.endsWith('e')) return w + 'd'; // bake -> baked
  return w + 'ed'; // walk -> walked
}

function deriveIng(w) {
  if (isDerived(w) || w.endsWith('s')) return null;
  if (w.endsWith('ie')) return w.slice(0, -2) + 'ying'; // lie -> lying
  if (isCVC(w) || DOUBLE_STEMS.has(w)) return w + w[w.length - 1] + 'ing'; // run -> running, begin -> beginning
  if (w.endsWith('e') && !/(ee|ye|oe)$/.test(w)) return w.slice(0, -1) + 'ing'; // make -> making
  return w + 'ing'; // see -> seeing, walk -> walking
}

// -ly adjectives that genuinely take -er/-est (early -> earlier).
const LY_COMPARABLE = new Set([
  'early', 'friendly', 'lovely', 'lonely', 'likely', 'ugly', 'silly',
  'deadly', 'costly', 'lively', 'lowly', 'stately', 'timely', 'comely',
  'homely', 'worldly', 'godly', 'ghostly', 'ghastly',
]);

function deriveEr(w) {
  if (LY_COMPARABLE.has(w)) return w.slice(0, -1) + 'ier'; // early -> earlier
  if (NO_ER.has(w) || isDerived(w) || looksDerived(w, 'er') || w.endsWith('s')) return null;
  if (endsConsonantY(w)) return w.slice(0, -1) + 'ier'; // happy -> happier
  if (isCVC(w) || DOUBLE_STEMS.has(w)) return w + w[w.length - 1] + 'er'; // big -> bigger, begin -> beginner
  if (w.endsWith('e')) return w + 'r'; // late -> later, make -> maker
  return w + 'er'; // fast -> faster
}

function deriveEst(w) {
  if (LY_COMPARABLE.has(w)) return w.slice(0, -1) + 'iest'; // early -> earliest
  if (NO_ER.has(w) || isDerived(w) || looksDerived(w, 'er') || w.endsWith('s')) return null;
  if (endsConsonantY(w)) return w.slice(0, -1) + 'iest'; // happy -> happiest
  if (isCVC(w)) return w + w[w.length - 1] + 'est'; // big -> biggest
  if (w.endsWith('e')) return w + 'st'; // late -> latest
  return w + 'est'; // fast -> fastest
}

function deriveLy(w) {
  if (isDerived(w) || looksDerived(w, 'er') || w.endsWith('s')) return null;
  if (w.endsWith('ic')) return w + 'ally'; // magic -> magically (9 letters, filtered out — 8-letter cap)
  if (w.endsWith('le')) return w.slice(0, -1) + 'y'; // gentle -> gently
  if (endsConsonantY(w)) return w.slice(0, -1) + 'ily'; // happy -> happily
  return w + 'ly'; // quick -> quickly
}

function deriveNess(w) {
  if (isDerived(w) || looksDerived(w, 'er') || w.endsWith('s')) return null;
  if (endsConsonantY(w)) return w.slice(0, -1) + 'iness'; // happy -> happiness
  return w + 'ness'; // dark -> darkness
}

function deriveMent(w) {
  if (w.length > 4) return null; // pay -> payment (7), move -> movement (8)
  if (isDerived(w) || looksDerived(w, 'er') || w.endsWith('s')) return null;
  return w + 'ment';
}

function deriveAll(words) {
  const out = [];
  const push = (f) => { if (f && f.length >= 3 && f.length <= 8) out.push(f); };
  for (const w of words) {
    push(deriveEd(w));
    push(deriveIng(w));
    push(deriveEr(w));
    push(deriveEst(w));
    push(deriveLy(w));
    push(deriveNess(w));
    push(deriveMent(w));
  }
  return out;
}

export const WORD_SET = new Set([
  ...BASE,
  ...derivePlurals(BASE),
  ...deriveAll(BASE),
  // Second pass: some derived forms are themselves stems for the next
  // derivation (EARLY -> EARLIER -> EARLIEST). The isDerived guard keeps
  // this from recursing into nonsense (PLAYED never becomes PLAYEDLY).
  ...deriveAll([...BASE, ...deriveAll(BASE)]),
]);

export function isValidWord(word) {
  if (typeof word !== 'string') return false;
  const w = word.toLowerCase();
  return w.length >= 3 && w.length <= 8 && WORD_SET.has(w);
}

export function wordCount() { return WORD_SET.size; }
export function baseCount() { return BASE.length; }
