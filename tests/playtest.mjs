// playtest.mjs — headless Playwright verification for SPELLCRAFT.
// Serves game/ on :8901 (already running), drives desktop + mobile,
// checks 0 console errors / 0 page errors, and stages the 4 screenshots.
import { chromium } from '/home/hatch/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:8905/index.html';
const SHOTS = '/home/hatch/workspace/makefun/word-game-01/rebuild-final/screenshots';
const TMP = '/tmp/spellcraft-test';
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

let passed = 0, failed = 0;
const failures = [];
function check(name, cond, extra = '') {
  if (cond) { passed++; console.log(`PASS  ${name}`); }
  else { failed++; failures.push(name); console.log(`FAIL  ${name} ${extra}`); }
}

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const consoleErrors = [];
const pageErrors = [];
const externalRequests = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:8905')) externalRequests.push(r.url()); });

// ---------- 1. boot + title screen ----------
await page.goto(BASE + '?seed=20261205', { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
check('boot: title screen visible', await page.locator('#title-screen:not(.hidden)').isVisible());
check('boot: title says SPELLCRAFT', (await page.locator('.title-name').innerText()) === 'SPELLCRAFT');
check('boot: how-to panel present on title', (await page.locator('.title-howto').innerText()).includes('FORGE'));
const dictSize = await page.locator('#dict-size').innerText();
check('boot: dictionary size shown (>=10000)', parseInt(dictSize.replace(/,/g, ''), 10) >= 10000, dictSize);

// ---------- 1b. dictionary: 200 common words incl. inflections ----------
const dictRes = await page.evaluate(() => {
  const words = 'WORDS GAMES BOXES BABIES CHURCHES PLAYED PLAYING PLAYER FASTER FASTEST QUICKLY HAPPIER HAPPIEST HAPPILY BAKED BAKING MAKING LOVED LOVING STOPPED STOPPING BIGGER BIGGEST CARRIED CARRYING DARKNESS KINDNESS PAYMENT MOVEMENT RUNNING RUNNER JUMPED JUMPING DANCING DANCED WALKED WALKING TALKED TALKING WORKED WORKING LOOKED LOOKING WATCHED WATCHING COOKED COOKING CLEANED CLEANING GENTLY SIMPLY WATERED COVERED OPENED VISITED ADMITTED BEGINNER FORGOT COMMIT PREFER CONTROLS REGRET SUBMIT RUNNING SWIMMING GETTING CUTTING PUTTING SITTING WINNING DIGGING SINGING PLANNED PLANNING DROPPED SHOPPED CHATTED GRABBED TRIMMED BEGAN BROKE BROUGHT CAUGHT CHOSE DRAWN DRANK DROVE EATEN FALLEN FORGOT GIVEN GONE GOTTEN GROWN HIDDEN KEPT KNEW LEFT LOST MADE MEANT PAID READ RODE RANG ROSE SANG SLEPT SPOKE SPENT STOOD STOLE SWAM TOOK TAUGHT TOLD THOUGHT THREW WOKE WORE WROTE BUILT BOUGHT SOLD SENT SOUGHT SHOOK SHOT SHUT SLID SPLIT SPREAD SPRANG STUCK STUNG STRUCK SWEPT SWUNG TORE WRUNG SPELL CRAFT WIZARD DRAGON GOLDEN SILVER BRAVE QUICK HAPPY LETTER COMBO WINTER SUMMER CASTLE FLAME PRISM YOGA ZEBRA QUILT OASIS MUSHROOM TOGETHER THOUSAND TRANSFER SURROUND STRAIGHT FORGAVE FROZE HEARD HURT LAID BENT BLED BLEW BURST COST DEALT FED FOUGHT MISTOOK OVERTOOK PROVEN REBUILT REWROTE SHOWN SHRANK SUNK SLUNG SPUN STANK STRODE STROVE SWORE SWOLLEN THROVE TROD UNDID UPHELD WITHHELD EARLIER FRIENDS LOVELIER'.split(' ');
  const missing = words.filter((w) => !window.__dict.isValidWord(w));
  const bad = ['SHEEPS', 'ZZZ', 'QXZ', 'WORDSES', 'RUNNED', 'SWIMMED', 'GETTED', 'CUTTED', 'PUTTED', 'HITTED', 'SITTED', 'WINNED', 'DIGGED', 'GOODER', 'BADDER', 'BEGINNED', 'FORGETTED', 'WATERRED', 'COVERRED', 'VISITTED', 'OPENNED', 'UPSETTED', 'TEACHED', 'TAKED', 'WRITED', 'GIVED', 'COMED', 'MAKED'].filter((w) => window.__dict.isValidWord(w));
  return { missing, bad, size: window.__dict.wordCount() };
});
check('dictionary: 200 common/inflected words all valid', dictRes.missing.length === 0, dictRes.missing.join(','));
check('dictionary: invalid forms rejected', dictRes.bad.length === 0, dictRes.bad.join(','));
check('dictionary: effective size >= 10000', dictRes.size >= 10000, String(dictRes.size));
await page.screenshot({ path: SHOTS + '/2-howto.jpg', type: 'jpeg', quality: 82 });

// ---------- 2. determinism: same seed -> same rack ----------
await page.click('#btn-start');
await page.waitForTimeout(300);
const rackA = await page.evaluate(() => window.__spellcraft.getState().rack.map(t => t.letter + ':' + t.kind).join(','));
await page.goto(BASE + '?seed=20261205', { waitUntil: 'networkidle' });
await page.click('#btn-start');
await page.waitForTimeout(300);
const rackB = await page.evaluate(() => window.__spellcraft.getState().rack.map(t => t.letter + ':' + t.kind).join(','));
check('deterministic: same seed -> same opening rack', rackA === rackB, `\n  A: ${rackA}\n  B: ${rackB}`);
check('rack has 9 tiles', (await page.evaluate(() => window.__spellcraft.getState().rack.length)) === 9);

// ---------- 3. keyboard: find a formable word, type it, Enter ----------
// Find any dictionary word formable from the rack (prism counts as any letter).
const wordToPlay = await page.evaluate(() => {
  const st = window.__spellcraft.getState();
  const letters = st.rack.filter(t => t.kind !== 'prism').map(t => t.letter);
  const prisms = st.rack.filter(t => t.kind === 'prism').length;
  for (const w of WORD_LIST) {
    if (w.length < 3 || w.length > 8) continue;
    const need = {};
    for (const ch of w.toUpperCase()) need[ch] = (need[ch] || 0) + 1;
    let wild = prisms, ok = true;
    const avail = {};
    for (const l of letters) avail[l] = (avail[l] || 0) + 1;
    for (const [ch, n] of Object.entries(need)) {
      const have = avail[ch] || 0;
      if (have < n) { wild -= (n - have); if (wild < 0) { ok = false; break; } }
    }
    if (ok) return w.toUpperCase();
  }
  return null;
});
check('test setup: found a formable word', !!wordToPlay, String(wordToPlay));
const scoreBefore = await page.evaluate(() => window.__spellcraft.getState().score);
await page.keyboard.type(wordToPlay.toLowerCase());
await page.waitForTimeout(150);
check('keyboard: tray shows typed word', (await page.evaluate(() => window.__spellcraft.getState().word)) === wordToPlay);
await page.keyboard.press('Enter');
await page.waitForTimeout(500);
const st1 = await page.evaluate(() => window.__spellcraft.getState());
check('valid word: score increased', st1.score > scoreBefore, `score ${scoreBefore} -> ${st1.score}`);
check('valid word: log has entry', st1.log.length >= 1 && st1.log[0].word === wordToPlay);
check('valid word: message shows points', (await page.locator('#message').innerText()).includes('pts'));

// ---------- 4. mouse/touch: click a tile ----------
const rackNow = await page.evaluate(() => window.__spellcraft.getState().rack);
const clickable = rackNow.find(t => !t.used);
if (clickable) {
  await page.click(`.rack-tile[data-tile-id="${clickable.id}"]`);
  await page.waitForTimeout(120);
  check('mouse: clicking a rack tile adds it to tray', (await page.evaluate(() => window.__spellcraft.getState().tray.length)) >= 1);
  await page.click('#btn-clear');
  await page.waitForTimeout(120);
  check('CLEAR empties the tray', (await page.evaluate(() => window.__spellcraft.getState().tray.length)) === 0);
}

// ---------- 5. SHUFFLE changes order ----------
const orderA = await page.evaluate(() => window.__spellcraft.getState().rack.map(t => t.letter).join(''));
let orderB = orderA;
for (let i = 0; i < 3 && orderB === orderA; i++) {
  await page.click('#btn-shuffle');
  await page.waitForTimeout(120);
  orderB = await page.evaluate(() => window.__spellcraft.getState().rack.map(t => t.letter).join(''));
}
check('SHUFFLE reorders the rack', orderA !== orderB, `(${orderA} vs ${orderB})`);
// Backspace removes last tray letter
await page.keyboard.type('a');
await page.waitForTimeout(80);
const trayBefore = await page.evaluate(() => window.__spellcraft.getState().tray.length);
if (trayBefore > 0) {
  await page.keyboard.press('Backspace');
  const trayAfter = await page.evaluate(() => window.__spellcraft.getState().tray.length);
  check('Backspace removes last tray tile', trayAfter === trayBefore - 1);
} else {
  check('Backspace removes last tray tile', false, '(no tile typed — rack had no A/prism)');
}

// ---------- 6. invalid word rejected ----------
await page.evaluate(() => {
  window.__spellcraft.forceRack('QXZABCDEF');
  window.__spellcraft.clearTray();
});
await page.evaluate(() => window.__spellcraft.playWord('QXZ'));
await page.waitForTimeout(200);
const stInv = await page.evaluate(() => window.__spellcraft.getState());
check('invalid word: score unchanged', stInv.score === st1.score);
check('invalid word: streak reset to 0', stInv.streak === 0);
check('invalid word: logged as not in spellbook', stInv.log[0].word === 'QXZ' && stInv.log[0].valid === false);
check('invalid word: message explains', (await page.locator('#message').innerText()).includes('not in the spellbook'));

// ---------- 7. combo 5+ with Flame tile (x2 length x2 flame) ----------
await page.evaluate(() => {
  window.__spellcraft.forceRack([
    { letter: 'S', kind: 'normal' }, { letter: 'P', kind: 'flame' },
    { letter: 'E', kind: 'normal' }, { letter: 'L', kind: 'gold' },
    { letter: 'L', kind: 'normal' }, { letter: 'A', kind: 'normal' },
    { letter: 'R', kind: 'normal' }, { letter: 'T', kind: 'normal' },
    { letter: 'E', kind: 'normal' },
  ]);
});
const comboRes = await page.evaluate(() => window.__spellcraft.playWord('SPELL'));
await page.waitForTimeout(350);
await page.screenshot({ path: SHOTS + '/3-combo.jpg', type: 'jpeg', quality: 82 });
check('combo: SPELL accepted', !!comboRes);
check('combo: length multiplier x2 for 5 letters', comboRes && comboRes.lenMult === 2, JSON.stringify(comboRes));
check('combo: Flame tile doubles word (flameMult x2)', comboRes && comboRes.flameMult === 2);
check('combo: Gold tile paid coins', comboRes && comboRes.coins >= 10, JSON.stringify(comboRes));
check('combo: total multiplier >= x4', comboRes && (comboRes.lenMult * comboRes.flameMult) >= 4);
const stCombo = await page.evaluate(() => window.__spellcraft.getState());
check('combo: score pop element animated', await page.locator('#score-pop.pop-anim').count() === 1);

// ---------- 8. 8-letter word = x5 ----------
await page.evaluate(() => { window.__spellcraft.forceRack('COMPUTER'); });
const eight = await page.evaluate(() => window.__spellcraft.playWord('COMPUTER'));
check('8-letter word: multiplier x5', eight && eight.lenMult === 5, JSON.stringify(eight));

// ---------- 8b. live score preview: status line matches CAST for 20 words ----------
// Score is pinned at -1000 so no cast can reach the round target mid-test.
const previewRes = await page.evaluate(() => {
  const g = window.__spellcraft;
  const words = ['WORDS', 'SPELL', 'FLAME', 'CASTLE', 'DRAGON', 'WIZARD', 'GOLDEN', 'SILVER', 'BRAVE', 'QUICK', 'HAPPY', 'PLAYED', 'MAKING', 'RUNNER', 'DARKNESS', 'JUMPED', 'WINTER', 'SUMMER', 'LETTER', 'COMBO'];
  const out = [];
  for (const w of words) {
    g.debugSetScore(-1000);
    g.forceRack(w.split(''));
    g.clearTray();
    for (const ch of w) g.typeLetter(ch);
    const prev = g.previewScore();
    const infoText = document.getElementById('word-info').innerText;
    const res = g.castWord();
    out.push({
      w,
      prevTotal: prev ? prev.total : null,
      castTotal: res ? res.total : null,
      match: !!prev && !!res && prev.total === res.total,
      lineHasEstimate: infoText.includes('→') && infoText.includes('pts'),
    });
  }
  return out;
});
const previewBad = previewRes.filter((r) => !r.match || !r.lineHasEstimate);
check('live preview: matches CAST total for 20 words', previewBad.length === 0, JSON.stringify(previewBad));
check('live preview: status line shows → +pts estimate', previewRes.every((r) => r.lineHasEstimate));

// Flame tile: preview multiplier includes the Flame x2 (and the live streak)
const flamePrev = await page.evaluate(() => {
  const g = window.__spellcraft;
  g.debugSetScore(-1000);
  g.forceRack([
    { letter: 'S', kind: 'flame' }, { letter: 'P', kind: 'normal' },
    { letter: 'E', kind: 'normal' }, { letter: 'L', kind: 'normal' },
    { letter: 'L', kind: 'normal' },
  ]);
  g.clearTray();
  for (const ch of 'SPELL') g.typeLetter(ch);
  const streakBefore = g.getState().streak;
  const prev = g.previewScore();
  const res = g.castWord();
  const expectedMult = 2 * (streakBefore + 1 >= 3 ? 2 : 1) * 2; // len x2 * streak * flame x2
  return { prev, castTotal: res ? res.total : null, expectedMult };
});
check('live preview: Flame x2 in multiplier and total', flamePrev.prev && flamePrev.prev.mult === flamePrev.expectedMult && flamePrev.prev.total === flamePrev.castTotal, JSON.stringify(flamePrev));

// Invalid word: preview is null, status line says not in the spellbook
const invPrev = await page.evaluate(() => {
  const g = window.__spellcraft;
  g.debugSetScore(-1000);
  g.forceRack('QXZABCDEF');
  g.clearTray();
  for (const ch of 'QXZ') g.typeLetter(ch);
  return { prev: g.previewScore(), line: document.getElementById('word-info').innerText };
});
check('live preview: null + warning for invalid word', invPrev.prev === null && invPrev.line.includes('not in the spellbook'), invPrev.line);

// ---------- 8c. juice: particles burst on a big-combo cast ----------
await page.evaluate(() => {
  const g = window.__spellcraft;
  g.debugSetScore(-1000);
  g.forceRack('DARKNESS');
  g.clearTray();
});
await page.keyboard.type('darkness');
await page.keyboard.press('Enter');
await page.waitForTimeout(120);
const pCount = await page.evaluate(() => window.__spellcraft.getState().particles);
check('juice: particle burst fires on big-combo cast', pCount > 10, `particles ${pCount}`);
check('juice: score pop animated on cast', await page.locator('#score-pop.pop-anim').count() === 1);

// ---------- 8d. header gap + status-line layout (desktop) ----------
const hudGap = await page.evaluate(() => {
  const s = document.getElementById('hud-streak').closest('.hud-block').getBoundingClientRect();
  const c = document.getElementById('hud-coins').closest('.hud-block').getBoundingClientRect();
  return Math.round(c.left - s.right);
});
check('header: STREAK–COINS gap >= 12px on desktop', hudGap >= 12, `gap ${hudGap}px`);
const layoutOk = await page.evaluate(() => {
  const wi = document.getElementById('word-info').getBoundingClientRect();
  const rack = document.getElementById('rack').getBoundingClientRect();
  return wi.bottom <= rack.top + 1 && document.documentElement.scrollWidth <= 1281;
});
check('layout: status line never overlaps the rack (desktop)', layoutOk);

// ---------- 9. relic draft after clearing target ----------
await page.evaluate(() => {
  const g = window.__spellcraft;
  g.debugSetScore(g.getState().target - 1);
  g.forceRack('CATDOGSUN');
});
await page.evaluate(() => window.__spellcraft.playWord('CAT'));
await page.waitForTimeout(1100); // roundClear fires after 650ms
check('relic draft: screen appears after target beaten', await page.locator('#relic-screen:not(.hidden)').isVisible());
const relicCount = await page.locator('.relic-card').count();
check('relic draft: exactly 3 illustrated cards', relicCount === 3, `got ${relicCount}`);
check('relic draft: cards carry SVG illustrations', await page.locator('.relic-card svg.relic-art').count() === 3);
const relicNames = await page.locator('.relic-card .relic-name').allInnerTexts();
check('relic draft: distinct relic names', new Set(relicNames).size === 3, relicNames.join(', '));
const sheen = await page.evaluate(() => getComputedStyle(document.querySelector('.relic-card'), '::after').animationName);
check('relic glint: gold sheen animation on draft cards', sheen === 'relic-sheen', String(sheen));
await page.screenshot({ path: SHOTS + '/4-end.jpg', type: 'jpeg', quality: 82 });
await page.locator('.relic-card').first().click();
await page.waitForTimeout(400);
const stRound2 = await page.evaluate(() => window.__spellcraft.getState());
check('relic pick: round 2 starts', stRound2.round === 2 && stRound2.screen === 'play', `round ${stRound2.round} screen ${stRound2.screen}`);
check('relic pick: relic owned', stRound2.relics.length === 1, stRound2.relics.join(','));
check('relic pick: new target higher', stRound2.target > 120, `target ${stRound2.target}`);

// ---------- 10. cover: staged mid-round gameplay ----------
await page.evaluate(() => {
  const g = window.__spellcraft;
  g.forceRack([
    { letter: 'S', kind: 'normal' }, { letter: 'P', kind: 'flame' },
    { letter: 'E', kind: 'normal' }, { letter: 'L', kind: 'gold' },
    { letter: 'L', kind: 'normal' }, { letter: 'A', kind: 'normal' },
    { letter: 'R', kind: 'prism' }, { letter: 'T', kind: 'normal' },
    { letter: 'E', kind: 'normal' },
  ]);
});
await page.evaluate(() => window.__spellcraft.playWord('SPELL'));
await page.waitForTimeout(250);
await page.evaluate(() => {
  window.__spellcraft.forceRack([
    { letter: 'F', kind: 'flame' }, { letter: 'L', kind: 'normal' },
    { letter: 'A', kind: 'normal' }, { letter: 'M', kind: 'gold' },
    { letter: 'E', kind: 'normal' }, { letter: 'R', kind: 'normal' },
    { letter: 'D', kind: 'normal' }, { letter: 'O', kind: 'prism' },
    { letter: 'G', kind: 'normal' },
  ]);
});
await page.evaluate(() => window.__spellcraft.playWord('FLAME'));
await page.waitForTimeout(1100); // let the score pop fade
await page.evaluate(() => {
  window.__spellcraft.forceRack([
    { letter: 'W', kind: 'normal' }, { letter: 'O', kind: 'gold' },
    { letter: 'R', kind: 'normal' }, { letter: 'D', kind: 'flame' },
    { letter: 'S', kind: 'normal' }, { letter: 'T', kind: 'normal' },
    { letter: 'A', kind: 'prism' }, { letter: 'E', kind: 'normal' },
    { letter: 'L', kind: 'normal' },
  ]);
});
await page.keyboard.type('words'); // mid-forge: tray shows WORDS, not yet cast
await page.waitForTimeout(250);
const stCover = await page.evaluate(() => window.__spellcraft.getState());
check('cover staging: log has 2+ entries, score > 0', stCover.log.length >= 2 && stCover.score > 0, `log ${stCover.log.length} score ${stCover.score}`);
await page.screenshot({ path: SHOTS + '/1-cover.jpg', type: 'jpeg', quality: 82 });

// ---------- 11. game over on timeout ----------
await page.evaluate(() => window.__spellcraft.debugSetTimeLeft(0.6));
await page.waitForTimeout(1500);
check('timeout: game over screen appears', await page.locator('#over-screen:not(.hidden)').isVisible());
check('timeout: final stats shown', (await page.locator('#over-stats').innerText()).includes('FINAL SCORE'));
await page.screenshot({ path: TMP + '/gameover.png' });
// Play again restarts
await page.click('#btn-again');
await page.waitForTimeout(300);
const stAgain = await page.evaluate(() => window.__spellcraft.getState());
check('play again: fresh round 1, score 0', stAgain.round === 1 && stAgain.score === 0 && stAgain.screen === 'play');

// ---------- 12. mobile 390x844 ----------
const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mobErrors = [];
mob.on('pageerror', (e) => mobErrors.push(String(e)));
mob.on('console', (m) => { if (m.type() === 'error') mobErrors.push(m.text()); });
await mob.goto(BASE + '?seed=20261205', { waitUntil: 'networkidle' });
await mob.click('#btn-start');
await mob.waitForTimeout(400);
const overflow = await mob.evaluate(() => document.documentElement.scrollWidth > 391);
check('mobile: no horizontal overflow', !overflow);
const btnBoxes = await mob.evaluate(() => {
  const vw = 390;
  return ['btn-shuffle', 'btn-clear', 'btn-cast'].map((id) => {
    const r = document.getElementById(id).getBoundingClientRect();
    return { id, ok: r.left >= 0 && r.right <= vw && r.width > 40 };
  });
});
check('mobile: SHUFFLE/CLEAR/CAST fully visible', btnBoxes.every(b => b.ok), JSON.stringify(btnBoxes));
const mobTile = await mob.evaluate(() => {
  const r = document.querySelector('.rack-tile').getBoundingClientRect();
  return r.width >= 40 && r.height >= 40;
});
check('mobile: rack tiles tappable size', mobTile);
await mob.evaluate(() => { window.__spellcraft.forceRack('CATDOGSUN'); window.__spellcraft.playWord('CAT'); });
await mob.waitForTimeout(300);
check('mobile: playWord works via touch layout', (await mob.evaluate(() => window.__spellcraft.getState().score)) > 0);
const mobGap = await mob.evaluate(() => {
  const s = document.getElementById('hud-streak').closest('.hud-block').getBoundingClientRect();
  const c = document.getElementById('hud-coins').closest('.hud-block').getBoundingClientRect();
  return Math.round(c.left - s.right);
});
check('mobile: STREAK–COINS gap >= 8px', mobGap >= 8, `gap ${mobGap}px`);
await mob.evaluate(() => {
  const g = window.__spellcraft;
  g.debugSetScore(-1000);
  g.forceRack('WORDS');
  g.clearTray();
  for (const ch of 'WORDS') g.typeLetter(ch);
});
await mob.waitForTimeout(150);
const mobPreview = await mob.evaluate(() => ({
  line: document.getElementById('word-info').innerText,
  prev: window.__spellcraft.previewScore(),
}));
check('mobile: live preview shows in status line', mobPreview.prev !== null && mobPreview.line.includes('→') && mobPreview.line.includes('pts'), mobPreview.line);
const mobLayout = await mob.evaluate(() => {
  const wi = document.getElementById('word-info').getBoundingClientRect();
  const rack = document.getElementById('rack').getBoundingClientRect();
  return wi.bottom <= rack.top + 1 && document.documentElement.scrollWidth <= 391;
});
check('mobile: status line never overlaps rack, no overflow', mobLayout);
await mob.screenshot({ path: TMP + '/mobile.png' });

// ---------- 13. error budget ----------
check('desktop: 0 console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
check('desktop: 0 page errors', pageErrors.length === 0, pageErrors.join(' | '));
check('mobile: 0 errors', mobErrors.length === 0, mobErrors.join(' | '));
check('no external network requests', externalRequests.length === 0, externalRequests.join(', '));

// screenshot sizes
for (const f of ['1-cover.jpg', '2-howto.jpg', '3-combo.jpg', '4-end.jpg']) {
  const s = fs.statSync(SHOTS + '/' + f);
  check(`screenshot ${f} <= 256 KiB`, s.size <= 256 * 1024, `${Math.round(s.size / 1024)} KiB`);
}

await browser.close();
console.log(`\n==== RESULT: ${passed} passed, ${failed} failed ====`);
if (failures.length) console.log('FAILED:', failures.join(' | '));
process.exit(failed ? 1 : 0);
