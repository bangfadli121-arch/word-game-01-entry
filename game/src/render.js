// WORDCLIMB — drawing.
// render.js owns every pixel: the dusk sky, the mountain, the ladder of
// word planks, the climber, the panels and the cards. It reads the state
// in ladder.js and never changes it — except it records the button rects
// input.js hit-tests, on the game object as game.buttons.

import {
  LADDER_BOTTOM,
  LADDER_TOP,
  LADDER_W,
  LADDER_X,
  LEFT_PANEL_W,
  LEFT_PANEL_X,
  MOUNTAIN_SECONDS,
  RIGHT_PANEL_W,
  RIGHT_PANEL_X,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { EXAMPLE_LADDER, MOUNTAINS } from './mountains.js';
import { dictionarySize } from './dictionary.js';
import { rankTitle } from './ladder.js';
import { soundOn } from './audio.js';

const INK = '#f5f0ff';
const MUTED = '#b9b3d6';
const ACCENT = '#ffd166';
const GOOD = '#7ee2a0';
const BAD = '#ff7a7a';
const PANEL = 'rgba(14, 16, 44, 0.93)';
const PANEL_LINE = 'rgba(255, 255, 255, 0.16)';
/** A modal card: solid, so the busy ladder behind it cannot bleed through. */
const CARD = '#12142f';

function text(ctx, str, x, y, size, color, weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function card(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = CARD;
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function button(ctx, x, y, w, h, label, sub, enabled = true) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = enabled ? 'rgba(255, 209, 102, 0.16)' : 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255, 209, 102, 0.55)' : 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + (sub ? 22 : 29), 17, enabled ? INK : MUTED, 800, 'center');
  if (sub) text(ctx, sub, x + w / 2, y + 38, 12, MUTED, 600, 'center');
  return { x, y, w, h };
}

function stars(ctx, x, y, n, size = 22) {
  for (let i = 0; i < 3; i++) {
    text(ctx, '★', x + i * (size + 4), y, size, i < n ? ACCENT : 'rgba(255,255,255,0.18)', 700, 'left');
  }
}

/** The dusk sky, stars, moon and the mountain silhouette. */
function drawBackdrop(ctx, game) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#171233');
  sky.addColorStop(0.55, '#4a2a6d');
  sky.addColorStop(0.8, '#c65f3c');
  sky.addColorStop(1, '#e8823f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars, only where the sky is visible: the gap between the panels.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const starSpots = [[500, 44], [590, 70], [660, 38], [740, 78], [830, 44], [470, 80], [800, 96]];
  for (const [sx, sy] of starSpots) {
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moon, in the same visible gap, clear of the peak and the flag.
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath();
  ctx.arc(772, 52, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 238, 194, 0.25)';
  ctx.beginPath();
  ctx.arc(772, 52, 36, 0, Math.PI * 2);
  ctx.fill();
  // The mountain: one big triangle with a snow cap, behind the ladder.
  const cx = LADDER_X + LADDER_W / 2;
  ctx.fillStyle = '#2c2140';
  ctx.beginPath();
  ctx.moveTo(cx - 330, VIEW_H);
  ctx.lineTo(cx, 84);
  ctx.lineTo(cx + 330, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5f0ff';
  ctx.beginPath();
  ctx.moveTo(cx - 92, 258);
  ctx.lineTo(cx, 84);
  ctx.lineTo(cx + 92, 258);
  ctx.lineTo(cx + 46, 236);
  ctx.lineTo(cx, 258);
  ctx.lineTo(cx - 46, 236);
  ctx.closePath();
  ctx.fill();
  // A winding path down the slope.
  ctx.strokeStyle = 'rgba(245, 240, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(cx + 150, 620);
  ctx.quadraticCurveTo(cx - 40, 520, cx + 90, 430);
  ctx.quadraticCurveTo(cx + 190, 350, cx + 40, 260);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** The little climber standing on a rung, with a backpack and an ice axe. */
function drawClimber(ctx, x, y) {
  // y is the top of the plank the climber stands on.
  const s = 1.25;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ff5d5d';
  // Legs.
  ctx.beginPath();
  ctx.moveTo(x, y - 26 * s);
  ctx.lineTo(x - 9 * s, y);
  ctx.moveTo(x, y - 26 * s);
  ctx.lineTo(x + 9 * s, y);
  ctx.stroke();
  // Body.
  ctx.beginPath();
  ctx.moveTo(x, y - 52 * s);
  ctx.lineTo(x, y - 26 * s);
  ctx.stroke();
  // Backpack.
  ctx.fillStyle = '#2f6fb2';
  roundRect(ctx, x - 13 * s, y - 50 * s, 9 * s, 20 * s, 3 * s);
  ctx.fill();
  // Arms: one holds the axe up.
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(x, y - 46 * s);
  ctx.lineTo(x + 14 * s, y - 60 * s);
  ctx.stroke();
  ctx.strokeStyle = '#f5f0ff';
  ctx.beginPath();
  ctx.moveTo(x + 14 * s, y - 60 * s);
  ctx.lineTo(x + 22 * s, y - 52 * s);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#ffcf9e';
  ctx.beginPath();
  ctx.arc(x, y - 62 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  // Helmet.
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.arc(x, y - 64 * s, 9 * s, Math.PI, 0);
  ctx.fill();
}

/** The flag on the summit plank, waving with the clock. */
function drawFlag(ctx, x, y, t) {
  ctx.strokeStyle = '#f5f0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 34);
  ctx.stroke();
  const wave = Math.sin(t * 3) * 4;
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(x, y - 34);
  ctx.lineTo(x + 26, y - 28 + wave);
  ctx.lineTo(x, y - 20);
  ctx.closePath();
  ctx.fill();
}

function plank(ctx, x, y, w, h, fill, line, lineWidth = 2) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, x + 6, y + 4, w - 12, 5, 3);
  ctx.fill();
}

/**
 * The ladder: the goal plank pinned at the top, the start plank at the
 * bottom, locked rungs climbing from the bottom, the editable rung above
 * them, and dashed outlines for the rungs still ahead.
 */
function drawLadder(ctx, game) {
  const goalReached = game.rungs.length > 0 && game.rungs[game.rungs.length - 1].word === game.mountain.goal;
  const totalSlots = Math.max(game.mountain.par + 1, game.rungs.length + (goalReached ? 0 : 1));
  const goalSlot = totalSlots - 1;
  const slotH = (LADDER_BOTTOM - LADDER_TOP) / (totalSlots - 1);
  const plankH = Math.min(56, slotH * 0.72);
  const slotY = (i) => LADDER_BOTTOM - i * slotH - plankH / 2;
  const cx = LADDER_X + LADDER_W / 2;
  const len = game.mountain.start.length;
  const typingGoal = !goalReached && game.screen === 'play' && game.rungs.length === goalSlot;

  /** The letter boxes of the rung being typed, centred on `y`. */
  const letterBoxes = (y) => {
    const boxW = 34;
    const gap = 10;
    const totalW = len * boxW + (len - 1) * gap;
    let bx = cx - totalW / 2;
    const blink = Math.floor(game.elapsed * 2) % 2 === 0;
    for (let i = 0; i < len; i++) {
      roundRect(ctx, bx, y + 8, boxW, plankH - 16, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const ch = game.typed[i] ?? '';
      if (ch) text(ctx, ch, bx + boxW / 2, y + plankH / 2 + 11, 26, INK, 900, 'center');
      else if (i === game.typed.length && blink) {
        ctx.fillStyle = ACCENT;
        ctx.fillRect(bx + boxW / 2 - 1.5, y + 14, 3, plankH - 28);
      }
      bx += boxW + gap;
    }
  };

  // The goal plank, always at the top slot. When the player is typing the
  // goal word itself, the letter boxes live on the goal plank instead of
  // on a second plank that would cover the goal word.
  const goalY = slotY(goalSlot);
  if (typingGoal) {
    plank(ctx, LADDER_X, goalY, LADDER_W, plankH, '#33270f', ACCENT, 3);
    text(ctx, `GOAL: ${game.mountain.goal}`, cx, goalY - 10, 15, ACCENT, 800, 'center');
    letterBoxes(goalY);
  } else {
    plank(ctx, LADDER_X, goalY, LADDER_W, plankH, '#f5c542', '#ffe9a8', 3);
    text(ctx, game.mountain.goal, cx, goalY + plankH / 2 + 13, 30, '#3a2a00', 900, 'center');
  }
  drawFlag(ctx, LADDER_X + LADDER_W - 8, goalY + 6, game.elapsed);

  // Dashed outlines for the rungs still ahead.
  const firstEmpty = game.rungs.length + (goalReached ? 0 : 1);
  for (let i = firstEmpty; i < goalSlot; i++) {
    const y = slotY(i);
    roundRect(ctx, LADDER_X, y, LADDER_W, plankH, 10);
    ctx.strokeStyle = 'rgba(245, 240, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '?', cx, y + plankH / 2 + 10, 22, 'rgba(245,240,255,0.4)', 800, 'center');
  }

  // Locked rungs, climbing from the bottom (slot 0 is the start word).
  game.rungs.forEach((rung, i) => {
    const y = slotY(i);
    const isStart = i === 0;
    const isGoal = rung.word === game.mountain.goal;
    const fill = isGoal ? '#f5c542' : isStart ? '#9c6b43' : '#3fae6a';
    const line = isGoal ? '#ffe9a8' : isStart ? '#c08d5e' : '#9be8b8';
    if (!isGoal) plank(ctx, LADDER_X, y, LADDER_W, plankH, fill, line, 2);
    text(ctx, rung.word, cx, y + plankH / 2 + 12, 28, isGoal ? '#3a2a00' : '#ffffff', 900, 'center');
    if (!isStart && !isGoal) text(ctx, '✓', LADDER_X + 26, y + plankH / 2 + 10, 20, '#eafff1', 800, 'left');
    if (isStart) text(ctx, 'BASE', LADDER_X + LADDER_W - 58, y + plankH / 2 + 9, 13, '#ffe1b8', 800, 'left');
  });

  // The editable rung above the highest locked one — unless it is the goal
  // slot, where the boxes already sit on the goal plank above.
  if (!goalReached && game.screen === 'play' && !typingGoal) {
    const y = slotY(game.rungs.length);
    plank(ctx, LADDER_X, y, LADDER_W, plankH, '#33270f', ACCENT, 3);
    letterBoxes(y);
  }

  // The climber stands on the highest locked rung.
  const topLocked = Math.min(game.rungs.length - 1, totalSlots - 1);
  const climberY = slotY(topLocked);
  drawClimber(ctx, LADDER_X - 34, climberY + plankH - 4);

  // Floating score popups.
  for (const p of game.popups) {
    const alpha = Math.max(0, 1 - p.age / 1.4);
    const py = slotY(game.rungs.length - 1) - 24 - p.age * 46;
    ctx.globalAlpha = alpha;
    text(ctx, p.text, cx, py, 24, p.kind === 'good' ? GOOD : INK, 900, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawLeftPanel(ctx, game) {
  const x = LEFT_PANEL_X;
  const w = LEFT_PANEL_W;
  panel(ctx, x, 24, w, 672);
  text(ctx, 'WORDCLIMB', x + 24, 66, 34, INK, 900);
  text(ctx, 'Climb one letter at a time.', x + 24, 92, 15, MUTED, 600);
  text(ctx, `MOUNTAIN ${game.mountainIndex + 1} OF ${MOUNTAINS.length} — ${game.mountain.name.toUpperCase()}`, x + 24, 132, 15, ACCENT, 800);
  text(ctx, `${game.mountain.start}  →  ${game.mountain.goal}`, x + 24, 164, 26, INK, 900);
  text(ctx, `Par ${game.mountain.par} rungs · ${game.mountain.start.length}-letter words`, x + 24, 190, 14, MUTED, 600);

  // Timer. The epsilon keeps floating-point noise (47.0000001) from
  // showing as 48 seconds.
  text(ctx, `TIME  ${Math.max(0, Math.ceil(game.timeLeft - 0.0001))}s`, x + 24, 232, 15, MUTED, 800);
  const frac = Math.max(0, game.timeLeft / MOUNTAIN_SECONDS);
  roundRect(ctx, x + 24, 242, w - 48, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  roundRect(ctx, x + 24, 242, (w - 48) * frac, 14, 7);
  ctx.fillStyle = frac > 0.5 ? GOOD : frac > 0.2 ? ACCENT : BAD;
  ctx.fill();

  text(ctx, 'SCORE', x + 24, 300, 15, MUTED, 800);
  text(ctx, String(game.score), x + 24, 352, 54, ACCENT, 900);
  text(ctx, `BEST  ${game.best}`, x + 24, 382, 15, MUTED, 700);

  text(ctx, 'STARS SO FAR', x + 24, 424, 15, MUTED, 800);
  const totalStars = game.stars.reduce((a, b) => a + b, 0);
  stars(ctx, x + 24, 452, Math.min(3, totalStars), 26);
  text(ctx, `${totalStars} of ${MOUNTAINS.length * 3}`, x + 130, 452, 16, INK, 700);

  text(ctx, 'CHAIN', x + 24, 496, 15, MUTED, 800);
  text(ctx, game.chain >= 2 ? `x${game.chain} — quick rungs pay +5` : 'Lock rungs fast to build a chain.', x + 24, 522, 15, game.chain >= 2 ? GOOD : MUTED, 700);

  // Buttons.
  const by = 556;
  game.buttons = {
    hint: button(ctx, x + 24, by, 118, 52, 'HINT', `${game.hintsLeft} left · -5`, game.hintsLeft > 0),
    skip: button(ctx, x + 154, by, 118, 52, 'SKIP', '-10 pts', true),
    sound: button(ctx, x + 284, by, 92, 52, 'SOUND', soundOn() ? 'on' : 'off', true),
  };
  text(ctx, 'Type letters · Enter locks a rung · SPACE hint · DEL skip', x + 24, 648, 13, MUTED, 600);
  text(ctx, 'Change exactly ONE letter each rung. Every rung must be a word.', x + 24, 672, 13, MUTED, 600);
}

function drawRightPanel(ctx, game) {
  const x = RIGHT_PANEL_X;
  const w = RIGHT_PANEL_W;
  panel(ctx, x, 24, w, 672);
  text(ctx, 'YOUR RUNG', x + 24, 66, 15, MUTED, 800);
  const len = game.mountain.start.length;
  const boxW = 52;
  const gap = 10;
  const totalW = len * boxW + (len - 1) * gap;
  let bx = x + (w - totalW) / 2;
  for (let i = 0; i < len; i++) {
    roundRect(ctx, bx, 84, boxW, 64, 10);
    ctx.fillStyle = game.typed[i] ? 'rgba(255, 209, 102, 0.2)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = game.typed[i] ? ACCENT : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (game.typed[i]) text(ctx, game.typed[i], bx + boxW / 2, 128, 36, INK, 900, 'center');
    bx += boxW + gap;
  }
  text(ctx, `must differ from ${game.baseWord} by ONE letter`, x + 24, 180, 14, MUTED, 600);
  const fb = game.feedback;
  if (fb.text && game.elapsed < fb.until) {
    text(ctx, fb.text, x + 24, 212, 16, fb.kind === 'good' ? GOOD : fb.kind === 'bad' ? BAD : INK, 700);
  }
  text(ctx, 'PATH SO FAR', x + 24, 258, 15, MUTED, 800);
  const rows = [...game.rungs].reverse();
  rows.slice(0, 9).forEach((rung, i) => {
    const y = 288 + i * 30;
    const label = i === 0 && rung.word === game.mountain.goal ? 'SUMMIT' : i === rows.length - 1 ? 'BASE' : `RUNG ${game.rungs.length - i}`;
    text(ctx, rung.word, x + 24, y, 20, i === 0 ? ACCENT : INK, 800);
    text(ctx, label, x + 220, y, 14, MUTED, 700);
  });
  text(ctx, 'HOW TO CLIMB', x + 24, 580, 15, MUTED, 800);
  text(ctx, '1 · Type a word one letter away from the last rung.', x + 24, 606, 14, INK, 600);
  text(ctx, '2 · Press Enter: a real word locks in and you climb.', x + 24, 630, 14, INK, 600);
  text(ctx, '3 · Reach the goal word before the clock runs out.', x + 24, 654, 14, INK, 600);
  text(ctx, '4 · Space gives a hint (−5). Del skips the mountain (−10).', x + 24, 678, 14, INK, 600);
}

function drawTitle(ctx, game) {
  card(ctx, 300, 96, 680, 528);
  text(ctx, 'WORDCLIMB', 640, 176, 72, ACCENT, 900, 'center');
  text(ctx, 'Climb a mountain one letter at a time.', 640, 214, 22, INK, 700, 'center');
  text(ctx, '1 · Each rung is a word — change exactly ONE letter from the rung below.', 640, 268, 17, INK, 600, 'center');
  text(ctx, '2 · Every rung must be a real word. Reach the goal word at the summit.', 640, 296, 17, INK, 600, 'center');
  text(ctx, '3 · Five mountains, 90 seconds each. At par: 3 stars. Hints cost 5 points.', 640, 324, 17, INK, 600, 'center');  // The example ladder, drawn as mini planks with arrows.
  const y = 380;
  const plankW = 92;
  const gap = 34;
  const totalW = EXAMPLE_LADDER.length * plankW + (EXAMPLE_LADDER.length - 1) * gap;
  let px = 640 - totalW / 2;
  EXAMPLE_LADDER.forEach((word, i) => {
    roundRect(ctx, px, y, plankW, 52, 10);
    ctx.fillStyle = i === 0 ? '#9c6b43' : i === EXAMPLE_LADDER.length - 1 ? '#f5c542' : '#3fae6a';
    ctx.fill();
    text(ctx, word, px + plankW / 2, y + 36, 26, i === EXAMPLE_LADDER.length - 1 ? '#3a2a00' : '#ffffff', 900, 'center');
    if (i < EXAMPLE_LADDER.length - 1) text(ctx, '→', px + plankW + 6, y + 36, 22, ACCENT, 800, 'left');
    px += plankW + gap;
  });
  text(ctx, 'CAT to DOG — one letter at a time', 640, y + 88, 15, MUTED, 600, 'center');
  text(ctx, 'CLICK OR PRESS ENTER TO START  ·  5 MOUNTAINS', 640, 540, 19, INK, 800, 'center');
  text(ctx, `Keyboard: type to spell · Enter locks · Space hint · Del skip — ${dictionarySize().toLocaleString()} words`, 640, 574, 14, MUTED, 600, 'center');
  game.buttons = { start: { x: 300, y: 96, w: 680, h: 528 } };
}

function drawSummit(ctx, game) {
  const s = game.summit;
  card(ctx, 390, 170, 500, 380);
  const title = s.failed ? (s.skipped ? 'MOUNTAIN SKIPPED' : "OUT OF TIME!") : 'SUMMIT!';
  text(ctx, title, 640, 240, 48, s.failed ? BAD : ACCENT, 900, 'center');
  text(ctx, `${game.mountain.name} — ${game.mountain.start} to ${game.mountain.goal}`, 640, 278, 17, INK, 700, 'center');
  stars(ctx, 640 - 40, 330, s.stars, 34);
  if (!s.failed) {
    text(ctx, `${s.used} rungs · par ${s.par} · +${s.bonus} par bonus`, 640, 380, 17, INK, 700, 'center');
    text(ctx, `+${s.timeBonus} time bonus`, 640, 408, 17, INK, 700, 'center');
  } else {
    text(ctx, `${s.used} rungs climbed · par ${s.par}`, 640, 380, 17, INK, 700, 'center');
  }
  text(ctx, `SCORE  ${game.score}`, 640, 462, 26, ACCENT, 900, 'center');
  text(ctx, game.mountainIndex + 1 >= MOUNTAINS.length ? 'Results next…' : 'Next mountain coming…', 640, 506, 15, MUTED, 600, 'center');
}

function drawOver(ctx, game) {
  card(ctx, 340, 80, 600, 560);
  text(ctx, 'SUMMIT REACHED!', 640, 150, 52, ACCENT, 900, 'center');
  text(ctx, rankTitle(game.score), 640, 192, 22, INK, 700, 'center');
  text(ctx, String(game.score), 640, 268, 84, ACCENT, 900, 'center');
  text(ctx, `BEST  ${game.best}`, 640, 300, 16, MUTED, 700);
  const totalStars = game.stars.reduce((a, b) => a + b, 0);
  stars(ctx, 640 - 40, 348, Math.min(3, totalStars), 30);
  text(ctx, `${totalStars} of ${MOUNTAINS.length * 3} stars · ${game.wordsClimbed} words climbed`, 640, 386, 16, INK, 700, 'center');
  MOUNTAINS.forEach((m, i) => {
    const y = 424 + i * 32;
    text(ctx, `${i + 1}. ${m.name}`, 400, y, 16, INK, 700);
    text(ctx, `${m.start} → ${m.goal}`, 700, y, 16, MUTED, 700);
    stars(ctx, 860, y, game.stars[i] ?? 0, 18);
  });
  game.buttons = {
    again: button(ctx, 490, 580, 300, 52, 'PLAY AGAIN', 'Enter', true),
  };
}

/** Draw one frame of `game` onto `ctx`. */
export function draw(ctx, game) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackdrop(ctx, game);
  if (game.screen === 'title') {
    // No ladder behind the title card: the card already shows the example
    // ladder, and the real planks would only be sliced by the card's edges.
    drawTitle(ctx, game);
    return;
  }
  drawLadder(ctx, game);
  // The side panels only belong to live play. On the summit and results
  // screens the modal card is the whole screen; drawing the panels behind
  // it would only slice their text at the card's edges.
  if (game.screen === 'play') {
    drawLeftPanel(ctx, game);
    drawRightPanel(ctx, game);
  }
  if (game.screen === 'summit') drawSummit(ctx, game);
  if (game.screen === 'over') drawOver(ctx, game);
}
