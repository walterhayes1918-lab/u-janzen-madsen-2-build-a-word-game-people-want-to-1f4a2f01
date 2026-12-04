'use strict';
/* WORDWEAVE — configuration: every tunable number and colour in one place. */
const CONFIG = {
  GRID_SIZE: 7,
  TILE: 62,
  GAP: 8,
  GRID_X: 40,
  GRID_Y: 96,
  CHAIN_WORDS: 5,          // words hidden as one snake on the grid at round start
  GAME_SECONDS: 120,       // seconds per game
  TIME_BONUS: 4,           // seconds added per valid word
  HINTS: 3,                // hints per game
  RESHUFFLES: 2,           // reshuffles per game
  HINT_COST: 25,           // points a hint costs
  MAX_MULTIPLIER: 5,       // chain multiplier cap (x5)
  MIN_WORD_LEN: 3,
  MAX_WORD_LEN: 7,
  CANVAS_W: 1280,
  CANVAS_H: 720,
  PALETTE: {
    bg: '#191423',
    bgDeep: '#100d18',
    paper: '#f7ead7',
    paperDim: '#e8d9bf',
    ink: '#241f2e',
    inkSoft: '#4a4358',
    cream: '#f5efe0',
    muted: '#a89fb8',
    teal: '#2ec4b6',
    tealDeep: '#1d8f84',
    amber: '#f4a261',
    amberDeep: '#d97f36',
    coral: '#e76f51',
    gold: '#f2c14e',
    tile: '#2b2540',
    tileEdge: '#453d63',
    tileSel: '#2ec4b6',
    tileGlow: '#f4a261',
    found: '#3a7d5d',
  },
};
