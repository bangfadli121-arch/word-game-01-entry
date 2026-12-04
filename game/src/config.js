// WORDCLIMB — climb a mountain one letter at a time.
// config.js owns every tunable number: the canvas size, the per-mountain
// clock, the scoring and the hint/skip economy. Nothing else in the game
// hard-codes a number that belongs here.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// One mountain lasts 90 seconds; the whole game is the five mountains.
export const MOUNTAIN_SECONDS = 90;
export const MOUNTAIN_COUNT = 5;

// A rung is one word on the ladder. Only these lengths appear.
export const MIN_WORD = 3;
export const MAX_WORD = 5;

// Scoring: a locked rung pays 10; locking again within the chain window
// pays a 5-point chain bonus and grows the chain.
export const RUNG_POINTS = 10;
export const CHAIN_WINDOW_SECONDS = 8;
export const CHAIN_BONUS = 5;
// Finishing a mountain: at par pays 30 and 3 stars, one over par pays 15
// and 2 stars, any longer climb pays 1 star. Every second left on the
// clock pays 1 more point, capped here.
export const PAR_BONUS = 30;
export const PAR_PLUS_ONE_BONUS = 15;
export const TIME_BONUS_PER_SECOND = 1;
export const TIME_BONUS_CAP = 30;
// A hint costs 5 points and reveals the next rung; three per mountain.
// Skipping a mountain costs 10 points and earns no star.
export const HINT_COST = 5;
export const HINTS_PER_MOUNTAIN = 3;
export const SKIP_COST = 10;

// Stars: the results screen totals them, 3 per mountain at most.
export const MAX_STARS = 3;

// Layout: the ladder lives in the middle band; the panels flank it.
export const LADDER_X = 470;
export const LADDER_W = 340;
export const LADDER_TOP = 108;
export const LADDER_BOTTOM = 640;
export const LEFT_PANEL_X = 24;
export const LEFT_PANEL_W = 400;
export const RIGHT_PANEL_X = 856;
export const RIGHT_PANEL_W = 400;
