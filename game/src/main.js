// main.js — boot SPELLCRAFT: build the game, expose the debug/test API,
// and render the title screen. All game logic lives in game.js.
import { SpellcraftGame } from './game.js';
import { wordCount, isValidWord } from './dictionary.js';

const game = new SpellcraftGame();

// Debug / headless-playtest API (also handy for staged screenshots).
window.__spellcraft = game;
window.__dict = { isValidWord, wordCount };

document.getElementById('dict-size').textContent = wordCount().toLocaleString('en-US');
document.getElementById('title-screen').classList.remove('hidden');
game.renderAll();
