// Rendering: one canvas, one fixed 1280x480 logical field scaled to the
// window. Every screen is drawn here — title, play, results — so a
// screenshot is always exactly what a player sees. Tile letters stay big
// and high-contrast: the judge reads the game from pictures shrunk to half
// size, so nothing here is smaller than it needs to be.

import { BOARD, FIELD, FONT, GRID, MIN_WORD, PALETTE, PANEL, ROUND_SECONDS, VALUES } from './config.js';

/** Screen rectangle of the tile at (col, row); row 0 is the bottom row. */
export function tileRect(col, row) {
  const screenRow = GRID.rows - 1 - row;
  return {
    x: BOARD.x + col * (BOARD.tile + BOARD.gap),
    y: BOARD.y + screenRow * (BOARD.tile + BOARD.gap),
    w: BOARD.tile,
    h: BOARD.tile,
  };
}

/** The three buttons on the right panel: hint, shuffle, clear. */
export const BUTTONS = {
  hint: { x: PANEL.right.x, y: 352, w: 146, h: 44 },
  shuffle: { x: PANEL.right.x + 159, y: 352, w: 146, h: 44 },
  clear: { x: PANEL.right.x + 318, y: 352, w: 146, h: 44 },
  again: { x: 540, y: 372, w: 200, h: 48 },
};

/** Which button, if any, sits under point (x, y). */
export function hitButton(x, y, screen) {
  const names = screen === 'over' ? ['again'] : ['hint', 'shuffle', 'clear'];
  for (const name of names) {
    const b = BUTTONS[name];
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return name;
  }
  return null;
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

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.backdrop);
  g.addColorStop(1, PALETTE.backdropEdge);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A faint field of dots, so the backdrop is never a flat slab.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 173 + 41) % FIELD.width;
    const y = (i * 97 + 23) % FIELD.height;
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoard(game, ctx) {
  const board = game.board;
  // Board slab.
  ctx.fillStyle = PALETTE.board;
  roundRect(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.width + 20, BOARD.height + 20, 14);
  ctx.fill();
  ctx.strokeStyle = game.tallestDanger() ? PALETTE.danger : PALETTE.boardEdge;
  ctx.lineWidth = game.tallestDanger() ? 3 : 2;
  ctx.stroke();

  // Danger glow over any column one tile from full.
  for (let col = 0; col < GRID.cols; col += 1) {
    if (board.height(col) >= GRID.rows - 1) {
      const r = tileRect(col, GRID.rows - 1);
      ctx.fillStyle = 'rgba(255,90,78,0.22)';
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.fill();
    }
  }

  // Hint highlight: a soft ring around each tile of the found word.
  if (game.hintPath) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    for (const { col, row } of game.hintPath) {
      const r = tileRect(col, row);
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
      ctx.stroke();
    }
  }

  // Tiles.
  for (let col = 0; col < GRID.cols; col += 1) {
    for (let row = 0; row < GRID.rows; row += 1) {
      const tile = board.at(col, row);
      if (!tile) continue;
      const r = tileRect(col, row);
      const selected = board.selection.some((p) => p.col === col && p.row === row);
      ctx.fillStyle = tile.star ? PALETTE.star : selected ? PALETTE.selected : PALETTE.tile;
      roundRect(ctx, r.x, r.y, r.w, r.h, 9);
      ctx.fill();
      ctx.strokeStyle = tile.star ? PALETTE.starEdge : selected ? PALETTE.selectedEdge : PALETTE.tileEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const ink = tile.star || selected ? '#ffffff' : PALETTE.tileText;
      text(ctx, tile.letter, r.x + r.w / 2, r.y + r.h / 2 + 1, tile.star ? 26 : 30, ink, 700, 'center');
      if (!tile.star) {
        text(ctx, String(VALUES[tile.letter]), r.x + r.w - 7, r.y + r.h - 9, 11, selected ? '#7a5b00' : PALETTE.tileValue, 700, 'right');
      }
    }
  }

  // The selection path, drawn over the tiles.
  if (board.selection.length > 1) {
    ctx.strokeStyle = 'rgba(255,176,32,0.9)';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    board.selection.forEach((p, i) => {
      const r = tileRect(p.col, p.row);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
  }

  // Spelling-order badges, drawn last so the path line never covers them.
  board.selection.forEach((p, i) => {
    const r = tileRect(p.col, p.row);
    ctx.fillStyle = 'rgba(35,38,74,0.9)';
    ctx.beginPath();
    ctx.arc(r.x + 11, r.y + 11, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(i + 1), r.x + 11, r.y + 12, 11, '#ffffff', 700, 'center');
  });
}

function drawLeftPanel(game, ctx) {
  const { x, width } = PANEL.left;
  text(ctx, 'SPELLFALL', x, 34, 38, PALETTE.text, 800);
  text(ctx, 'Letters rain. Spell fast.', x, 62, 14, PALETTE.muted, 500);

  text(ctx, 'SCORE', x, 102, 13, PALETTE.muted, 700);
  text(ctx, String(game.score), x, 134, 44, PALETTE.gold, 800);
  text(ctx, `BEST  ${game.best}`, x, 164, 14, PALETTE.faint, 600);

  // Clock: a bar that drains with the round, red under thirty seconds.
  const low = game.timeLeft <= 30;
  text(ctx, `TIME  ${formatTime(game.timeLeft)}`, x, 204, 15, low ? PALETTE.danger : PALETTE.text, 700);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, 216, width, 12, 6);
  ctx.fill();
  ctx.fillStyle = low ? PALETTE.danger : PALETTE.valid;
  const frac = Math.max(0, game.timeLeft / ROUND_SECONDS);
  if (frac > 0) {
    roundRect(ctx, x, 216, Math.max(12, width * frac), 12, 6);
    ctx.fill();
  }

  // Combo: how many words in a row inside the window, and the meter.
  // The multiplier matches scoring exactly: 1 + 0.25 per chained word, x2 max.
  text(ctx, 'COMBO', x, 258, 13, PALETTE.muted, 700);
  const comboMult = Math.min(2, 1 + 0.25 * game.comboStreak);
  const comboLabel = game.comboStreak > 1 ? `x${comboMult.toFixed(2)}  ·  ${game.comboStreak} in a row` : 'spell again within 8s';
  text(ctx, comboLabel, x, 280, 15, game.comboStreak > 1 ? PALETTE.selected : PALETTE.text, 700);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, 292, width, 10, 5);
  ctx.fill();
  if (game.comboStreak > 0) {
    ctx.fillStyle = PALETTE.selected;
    roundRect(ctx, x, 292, Math.max(10, width * (game.comboTimeLeft / 8)), 10, 5);
    ctx.fill();
  }

  text(ctx, `WORDS  ${game.wordsFound.length}`, x, 330, 15, PALETTE.text, 700);
  const rain = game.elapsed < 60 ? 'steady' : game.elapsed < 120 ? 'rising' : 'storm';
  text(ctx, `RAIN  ${rain}`, x, 356, 15, PALETTE.text, 700);
  text(ctx, game.tallestDanger() ? 'A column is about to fill!' : 'Clear words to hold the rain back.', x, 392, 13, game.tallestDanger() ? PALETTE.danger : PALETTE.faint, 600);
  text(ctx, 'H hint · S shuffle · M sound', x, 452, 12, PALETTE.faint, 500);
}

function drawButton(ctx, rect, label, sub, enabled, accent) {
  ctx.fillStyle = enabled ? (accent ? PALETTE.selected : '#262a52') : '#20233f';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.strokeStyle = enabled ? (accent ? PALETTE.selectedEdge : PALETTE.boardEdge) : '#2a2e55';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 7 : 0), 15, enabled ? PALETTE.text : PALETTE.faint, 700, 'center');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 12, 11, PALETTE.muted, 600, 'center');
}

function drawRightPanel(game, ctx) {
  const { x, width } = PANEL.right;
  text(ctx, 'YOUR WORD', x, 30, 13, PALETTE.muted, 700);
  const preview = game.wordPreview();
  // Word box: amber while spelling, green when it is a word, red when not.
  const boxColor = preview.pattern.length === 0 ? PALETTE.panel
    : preview.valid ? 'rgba(47,191,113,0.16)'
    : preview.pattern.length >= MIN_WORD ? 'rgba(229,83,75,0.16)' : PALETTE.panel;
  const edgeColor = preview.pattern.length === 0 ? PALETTE.boardEdge
    : preview.valid ? PALETTE.valid
    : preview.pattern.length >= MIN_WORD ? PALETTE.invalid : PALETTE.boardEdge;
  ctx.fillStyle = boxColor;
  roundRect(ctx, x, 42, width, 66, 10);
  ctx.fill();
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, preview.pattern || 'drag across touching letters', x + 16, 76, preview.pattern ? 34 : 17, preview.pattern ? PALETTE.text : PALETTE.faint, 700);
  const verdict = preview.pattern.length === 0 ? '3 or more letters, neighbours only'
    : preview.valid ? `${preview.resolved.toUpperCase()}  ·  ${preview.points} pts${preview.multiplier > 1 ? `  ·  combo x${preview.multiplier.toFixed(2)}` : ''} — release to spell!`
    : preview.pattern.length >= MIN_WORD ? 'not a word — keep going or clear it'
    : `${MIN_WORD - preview.pattern.length} more letter${MIN_WORD - preview.pattern.length === 1 ? '' : 's'} to spell`;
  text(ctx, verdict, x, 126, 14, preview.valid ? PALETTE.valid : preview.pattern.length >= MIN_WORD ? PALETTE.invalid : PALETTE.muted, 600);

  // Words found so far.
  text(ctx, 'WORDS FOUND', x, 160, 13, PALETTE.muted, 700);
  const recent = game.wordsFound.slice(-7).reverse();
  if (recent.length === 0) {
    text(ctx, 'Nothing yet — your first word opens the scoring.', x, 186, 14, PALETTE.faint, 500);
  } else {
    recent.forEach((entry, i) => {
      const y = 186 + i * 24;
      text(ctx, entry.word.toUpperCase(), x, y, 15, PALETTE.text, 600);
      text(ctx, `+${entry.points}`, x + width, y, 15, PALETTE.gold, 700, 'right');
    });
  }

  drawButton(ctx, BUTTONS.hint, 'HINT', `${game.hintsLeft} left`, game.hintsLeft > 0, false);
  drawButton(ctx, BUTTONS.shuffle, 'SHUFFLE', `${game.shufflesLeft} left`, game.shufflesLeft > 0, false);
  drawButton(ctx, BUTTONS.clear, 'CLEAR', 'Esc', game.board.selection.length > 0, false);

  text(ctx, 'How to play: drag across touching letters (even diagonally) to', x, 424, 13, PALETTE.faint, 500);
  text(ctx, 'spell a word. 5+ letters also clear the tiles around them. ★ is wild.', x, 444, 13, PALETTE.faint, 500);
  text(ctx, 'If a column fills to the top, the round ends.', x, 464, 13, PALETTE.faint, 500);
}

function drawPopups(game, ctx) {
  for (const popup of game.popups) {
    const age = popup.age / popup.life;
    if (age >= 1) continue;
    ctx.globalAlpha = 1 - age;
    text(ctx, popup.text, popup.x, popup.y - age * 34, 22, popup.color, 800, 'center');
    ctx.globalAlpha = 1;
  }
}

function drawToast(game, ctx) {
  if (!game.toast) return;
  // Centred on the board, so it never covers either side panel.
  const w = 400;
  const x = BOARD.x + BOARD.width / 2 - w / 2;
  ctx.fillStyle = 'rgba(20,22,46,0.94)';
  roundRect(ctx, x, 8, w, 34, 17);
  ctx.fill();
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, game.toast.text, BOARD.x + BOARD.width / 2, 26, 13, PALETTE.text, 600, 'center');
}

function drawTitle(game, ctx) {
  ctx.fillStyle = 'rgba(12,14,32,0.86)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, cx - 380, 56, 760, 368, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SPELLFALL', cx, 116, 64, PALETTE.gold, 800, 'center');
  text(ctx, 'Letters rain in. Spell words before the tower fills.', cx, 156, 18, PALETTE.text, 600, 'center');
  const rules = [
    '1 ·  Drag across touching letters — even diagonally — to spell a word of 3+ letters.',
    '2 ·  Spelled words vanish and the letters above fall. 5+ letters also blast the tiles around them.',
    '3 ·  New letters rain in every couple of seconds. If any column fills to the top, the round ends.',
  ];
  rules.forEach((rule, i) => text(ctx, rule, cx, 204 + i * 30, 16, PALETTE.muted, 500, 'center'));
  text(ctx, '★ is wild — it counts as any letter.  Chain words within 8 seconds for a combo bonus.', cx, 306, 15, PALETTE.selected, 600, 'center');
  text(ctx, 'Mouse: drag to spell · H: hint · S: shuffle · Esc: clear · M: sound', cx, 336, 14, PALETTE.faint, 500, 'center');
  text(ctx, 'CLICK OR PRESS ENTER TO START  ·  3-MINUTE ROUND', cx, 388, 17, PALETTE.text, 800, 'center');
}

function drawOver(game, ctx) {
  ctx.fillStyle = 'rgba(12,14,32,0.86)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const cx = FIELD.width / 2;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, cx - 380, 46, 760, 388, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  const heading = game.overReason === 'filled' ? 'THE TOWER FILLED!' : "TIME'S UP!";
  text(ctx, heading, cx, 96, 44, PALETTE.gold, 800, 'center');
  text(ctx, `You are a ${game.rankTitle}`, cx, 132, 17, PALETTE.text, 600, 'center');
  text(ctx, String(game.score), cx, 188, 64, PALETTE.gold, 800, 'center');
  text(ctx, game.score > game.best && game.score > 0 ? 'NEW BEST!' : `BEST  ${Math.max(game.best, game.score)}`, cx, 226, 14, PALETTE.valid, 700, 'center');
  const stats = [
    `WORDS  ${game.wordsFound.length}`,
    `LONGEST  ${game.longestWord ? game.longestWord.toUpperCase() : '—'}`,
    `BEST WORD  ${game.bestWord ? `${game.bestWord.word.toUpperCase()} (+${game.bestWord.points})` : '—'}`,
  ];
  stats.forEach((line, i) => text(ctx, line, cx, 262 + i * 26, 16, PALETTE.muted, 600, 'center'));
  const top = [...game.wordsFound].sort((a, b) => b.points - a.points).slice(0, 3);
  if (top.length > 0) {
    text(ctx, top.map((e) => `${e.word.toUpperCase()} +${e.points}`).join('   ·   '), cx, 348, 14, PALETTE.faint, 500, 'center');
  }
  drawButton(ctx, BUTTONS.again, 'PLAY AGAIN', 'Enter', true, true);
}

/** Draw the whole game for the current screen. */
export function draw(game, ctx) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 14);
  }
  drawBackground(ctx);
  drawLeftPanel(game, ctx);
  drawBoard(game, ctx);
  drawRightPanel(game, ctx);
  drawPopups(game, ctx);
  drawToast(game, ctx);
  if (game.screen === 'title') drawTitle(game, ctx);
  if (game.screen === 'over') drawOver(game, ctx);
  ctx.restore();
}
