'use strict';
/* Grid: place a word chain as one connected snake, fill the rest, validate
   plays, and hunt for a findable word (hints + the screenshot autopilot). */
const DIRS = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [-1, 1], [1, -1], [1, 1],
];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/* Lay `chain` on a fresh grid: each word starts on the previous word's last
   cell and heads off in a new direction. Backtracking search over feasible
   placements only — a long word can never fit from the board's middle, so
   random-start-and-hope fails most chains. Throws when this chain cannot
   be placed at all (the caller picks a different chain and retries). */
function buildGrid(chain, rng) {
  const grid = tryPlaceChain(chain, rng);
  if (!grid) throw new Error('buildGrid: chain cannot be placed on the grid');
  return grid;
}

/* One backtracking placement attempt. Returns { letters, placed } or null. */
function tryPlaceChain(chain, rng) {
  const N = CONFIG.GRID_SIZE;
  const letters = Array.from({ length: N }, () => Array(N).fill(null));
  const placed = [];
  let budget = 20000;

  /* Feasible placements of `word` from (sr, sc): in bounds, no letter
     conflicts, never the exact reverse of the previous direction. */
  function candidates(word, sr, sc, prevDir) {
    const out = [];
    for (const [dr, dc] of rng.shuffle(DIRS)) {
      if (prevDir && dr === -prevDir[0] && dc === -prevDir[1]) continue;
      const path = [];
      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const rr = sr + dr * i;
        const cc = sc + dc * i;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) { ok = false; break; }
        if (letters[rr][cc] !== null && letters[rr][cc] !== word[i]) { ok = false; break; }
        path.push({ r: rr, c: cc });
      }
      if (ok) out.push({ dr, dc, path });
    }
    return out;
  }

  function rec(wi, r, c, prevDir) {
    if (wi === chain.length) return true;
    if (--budget <= 0) return false;
    const word = chain[wi];
    let options;
    if (wi === 0) {
      // every feasible (start cell, direction) pair, shuffled
      options = [];
      for (let sr = 0; sr < N; sr++) {
        for (let sc = 0; sc < N; sc++) {
          for (const cand of candidates(word, sr, sc, null)) {
            options.push({ r: sr, c: sc, cand });
          }
        }
      }
      options = rng.shuffle(options);
    } else {
      options = candidates(word, r, c, prevDir).map((cand) => ({ r, c, cand }));
    }
    for (const opt of options) {
      const { dr, dc, path } = opt.cand;
      const saved = path.map((p) => letters[p.r][p.c]);
      for (let i = 0; i < word.length; i++) letters[path[i].r][path[i].c] = word[i];
      placed.push({ word, path });
      const end = path[path.length - 1];
      if (rec(wi + 1, end.r, end.c, [dr, dc])) return true;
      placed.pop();
      for (let i = 0; i < path.length; i++) letters[path[i].r][path[i].c] = saved[i];
      if (budget <= 0) return false;
    }
    return false;
  }

  if (!rec(0, 0, 0, null)) return null;
  for (let rr = 0; rr < N; rr++) {
    for (let cc = 0; cc < N; cc++) {
      if (letters[rr][cc] === null) letters[rr][cc] = LETTERS[rng.int(26)];
    }
  }
  return { letters, placed };
}

function inGrid(r, c) {
  return r >= 0 && r < CONFIG.GRID_SIZE && c >= 0 && c < CONFIG.GRID_SIZE;
}

function adjacent(a, b) {
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1 && !(a.r === b.r && a.c === b.c);
}

/* Is `path` a legal selection: in-grid, no repeats, each step adjacent? */
function validPath(path) {
  if (!path || path.length === 0) return false;
  const seen = new Set();
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    if (!inGrid(p.r, p.c)) return false;
    const k = p.r + ',' + p.c;
    if (seen.has(k)) return false;
    seen.add(k);
    if (i > 0 && !adjacent(path[i - 1], p)) return false;
  }
  return true;
}

function wordOfPath(letters, path) {
  return path.map((p) => letters[p.r][p.c]).join('');
}

/* Why a word is rejected, or null when it is good. `requiredStart` is the
   letter the next word must begin with (null = any letter). */
function validateWord(word, category, foundSet, requiredStart) {
  if (word.length < CONFIG.MIN_WORD_LEN) return 'Too short — words need at least ' + CONFIG.MIN_WORD_LEN + ' letters.';
  if (requiredStart && word[0] !== requiredStart) {
    return 'Must start with ' + requiredStart + ' — the last letter of your previous word.';
  }
  if (foundSet.has(word)) return 'Already found — weave a new word.';
  if (!category.words.includes(word)) return 'Not in ' + category.name + ' — try another word in this category.';
  return null;
}

/* Depth-first hunt for any category word on the grid that starts with
   `startLetter` (or any letter when null) and is not in `foundSet`.
   Returns { word, path } or null. Pruned by the category's prefix set. */
function findWordOnGrid(letters, category, startLetter, foundSet) {
  const N = CONFIG.GRID_SIZE;
  const wordSet = new Set(category.words);
  const prefixes = new Set();
  for (const w of category.words) for (let i = 1; i < w.length; i++) prefixes.add(w.slice(0, i));
  const path = [];
  const used = new Set();
  function dfs(r, c, word) {
    if (word.length >= CONFIG.MIN_WORD_LEN && wordSet.has(word) &&
        (!startLetter || word[0] === startLetter) && !foundSet.has(word)) {
      return { word, path: path.slice() };
    }
    if (word.length >= CONFIG.MAX_WORD_LEN) return null;
    if (!prefixes.has(word) && word.length >= 1) return null;
    for (const [dr, dc] of DIRS) {
      const rr = r + dr;
      const cc = c + dc;
      if (!inGrid(rr, cc)) continue;
      const k = rr + ',' + cc;
      if (used.has(k)) continue;
      used.add(k);
      path.push({ r: rr, c: cc });
      const hit = dfs(rr, cc, word + letters[rr][cc]);
      if (hit) return hit;
      path.pop();
      used.delete(k);
    }
    return null;
  }
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (startLetter && letters[r][c] !== startLetter) continue;
      used.add(r + ',' + c);
      path.push({ r, c });
      const hit = dfs(r, c, letters[r][c]);
      path.pop();
      used.delete(r + ',' + c);
      if (hit) return hit;
    }
  }
  return null;
}
