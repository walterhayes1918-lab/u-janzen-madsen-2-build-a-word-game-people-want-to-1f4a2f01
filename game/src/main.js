'use strict';
/* Game state machine + wiring. All rules live here; render only draws,
   input only calls these methods, shots drives them like a real player. */
function freshState() {
  return {
    screen: 'title',
    now: 0,
    seed: 1,
    titleCategory: 0,
    category: CATEGORIES[0],
    letters: [],
    placed: [],
    found: [],
    current: { path: [], word: '', born: {} },
    score: 0,
    timeLeft: CONFIG.GAME_SECONDS,
    hintsLeft: CONFIG.HINTS,
    reshufflesLeft: CONFIG.RESHUFFLES,
    message: '',
    messageKind: 'info',
    messageUntil: 0,
    hintText: '',
    hintUntil: 0,
    shakeUntil: 0,
    glows: [],
    floats: [],
    stats: { longest: '', bestChain: 0 },
    rng: null,
  };
}

function makeGame(canvas) {
  const ctx = canvas.getContext('2d');
  const state = freshState();
  let lastFrame = 0;
  let lastTickSecond = -1;

  function say(text, kind, ms) {
    state.message = text;
    state.messageKind = kind || 'info';
    state.messageUntil = state.now + (ms || 2600);
  }

  function dealGrid() {
    // Some chains cannot be placed on a 7x7 grid at all (long words leave
    // almost no valid snake); pick a fresh chain and retry instead of
    // failing the game. Seeded, so the same seed always deals the same grid.
    for (let t = 0; t < 25; t++) {
      const chain = pickChain(state.category, state.rng, CONFIG.CHAIN_WORDS);
      try {
        const grid = buildGrid(chain, state.rng);
        state.letters = grid.letters;
        state.placed = grid.placed;
        return;
      } catch (e) { /* unplaceable chain — try another */ }
    }
    throw new Error('dealGrid: no placeable chain found after 25 tries');
  }

  function newGame(seed, categoryIndex) {
    const s = freshState();
    Object.assign(state, s);
    state.seed = seed;
    state.rng = makeRng(seed);
    state.titleCategory = (categoryIndex === undefined || categoryIndex === null)
      ? state.rng.int(CATEGORIES.length) : categoryIndex;
    state.category = CATEGORIES[state.titleCategory];
    dealGrid();
  }

  function start() {
    state.category = CATEGORIES[state.titleCategory];
    dealGrid();
    state.screen = 'play';
    state.timeLeft = CONFIG.GAME_SECONDS;
    AudioFX.ensure();
  }

  function restart() {
    newGame((state.seed + 1) >>> 0, state.titleCategory);
    start();
  }

  function currentWord() {
    return wordOfPath(state.letters, state.current.path);
  }

  function clickTile(r, c) {
    if (state.screen !== 'play') return;
    AudioFX.ensure();
    const path = state.current.path;
    const last = path[path.length - 1];
    if (last && last.r === r && last.c === c) {
      path.pop();
      delete state.current.born[r + ',' + c];
    } else {
      const idx = path.findIndex((p) => p.r === r && p.c === c);
      if (idx >= 0) {
        for (let i = path.length - 1; i > idx; i--) delete state.current.born[path[i].r + ',' + path[i].c];
        path.length = idx + 1;
      } else if (!last || adjacent(last, { r, c })) {
        path.push({ r, c });
        state.current.born[r + ',' + c] = state.now;
        AudioFX.select();
      } else {
        // not adjacent: start a fresh word from this tile
        state.current.path = [{ r, c }];
        state.current.born = {};
        state.current.born[r + ',' + c] = state.now;
        AudioFX.select();
      }
    }
    state.current.word = currentWord();
  }

  function typeLetter(ch) {
    if (state.screen !== 'play') return;
    const last = state.current.path[state.current.path.length - 1];
    const candidates = [];
    for (let r = 0; r < CONFIG.GRID_SIZE; r++) {
      for (let c = 0; c < CONFIG.GRID_SIZE; c++) {
        if (state.letters[r][c] !== ch) continue;
        const p = { r, c };
        if (!last) { candidates.push(p); continue; }
        if (adjacent(last, p) && !state.current.path.some((q) => q.r === r && q.c === c)) candidates.push(p);
      }
    }
    if (candidates.length === 0) {
      say('No ' + ch + ' next to your word — click a tile instead.', 'error');
      return;
    }
    const t = candidates[0];
    clickTile(t.r, t.c);
  }

  function backspace() {
    const p = state.current.path.pop();
    if (p) delete state.current.born[p.r + ',' + p.c];
    state.current.word = currentWord();
  }

  function clearCurrent() {
    state.current.path = [];
    state.current.word = '';
    state.current.born = {};
  }

  function submit() {
    if (state.screen !== 'play') return;
    const word = currentWord();
    const foundSet = new Set(state.found.map((f) => f.word));
    const err = !validPath(state.current.path)
      ? 'Tiles must be adjacent — pick a connected path.'
      : validateWord(word, state.category, foundSet, requiredStart(state));
    if (err) {
      state.shakeUntil = state.now + 220;
      say(err, 'error');
      AudioFX.invalid();
      return;
    }
    const mult = Math.min(state.found.length + 1, CONFIG.MAX_MULTIPLIER);
    const points = word.length * 10 * mult;
    state.score += points;
    state.timeLeft = Math.min(CONFIG.GAME_SECONDS, state.timeLeft + CONFIG.TIME_BONUS);
    state.found.push({ word, path: state.current.path.slice(), points });
    state.glows.push({ path: state.current.path.slice(), until: state.now + 1200 });
    const end = tileCenter(state.current.path[state.current.path.length - 1].r, state.current.path[state.current.path.length - 1].c);
    state.floats.push({ x: end.x, y: end.y - 20, text: '+' + points, born: state.now, until: state.now + 1200 });
    if (word.length > state.stats.longest.length) state.stats.longest = word;
    state.stats.bestChain = Math.max(state.stats.bestChain, state.found.length);
    say(word + '  +' + points + '  (×' + mult + ')  —  next word starts with ' + word.slice(-1) + '!', 'info', 3200);
    AudioFX.submit();
    clearCurrent();
  }

  function hint() {
    if (state.screen !== 'play') return;
    if (state.hintsLeft <= 0) { say('No hints left — trust your eyes.', 'error'); return; }
    const foundSet = new Set(state.found.map((f) => f.word));
    const hit = findWordOnGrid(state.letters, state.category, requiredStart(state), foundSet);
    if (!hit) { say('No word to hint at right now — try a reshuffle.', 'error'); return; }
    state.hintsLeft--;
    state.score = Math.max(0, state.score - CONFIG.HINT_COST);
    state.hintText = hit.word[0] + ' ' + '_ '.repeat(hit.word.length - 1).trim() + '  (' + hit.word.length + ' letters)';
    state.hintUntil = state.now + 6000;
    say('Hint (−' + CONFIG.HINT_COST + ' pts): ' + state.hintText, 'hint', 6000);
    AudioFX.hint();
  }

  function reshuffle() {
    if (state.screen !== 'play') return;
    if (state.reshufflesLeft <= 0) { say('No reshuffles left.', 'error'); return; }
    state.reshufflesLeft--;
    dealGrid();
    clearCurrent();
    say('Fresh grid, same category — your score and chain carry over.', 'info');
    AudioFX.hint();
  }

  function endGame() {
    state.screen = 'end';
    state.timeLeft = 0;
    clearCurrent();
    AudioFX.gameOver();
  }

  function pressButton(id) {
    if (id === 'start') { start(); return; }
    if (id === 'again') { restart(); return; }
    if (id === 'submit') { submit(); return; }
    if (id === 'hint') { hint(); return; }
    if (id === 'reshuffle') { reshuffle(); return; }
    if (id.indexOf('cat-') === 0) {
      state.titleCategory = parseInt(id.slice(4), 10);
      state.category = CATEGORIES[state.titleCategory];
      dealGrid();
      return;
    }
  }

  function frame(t) {
    state.now = t;
    if (state.screen === 'play') {
      const dt = lastFrame ? (t - lastFrame) / 1000 : 0;
      state.timeLeft -= dt;
      const whole = Math.ceil(state.timeLeft);
      if (state.timeLeft <= 10 && whole !== lastTickSecond && state.timeLeft > 0) {
        lastTickSecond = whole;
        AudioFX.tick();
      }
      if (state.timeLeft <= 0) endGame();
    }
    lastFrame = t;
    render(ctx, state);
    requestAnimationFrame(frame);
  }

  return {
    state,
    newGame,
    start,
    restart,
    clickTile,
    typeLetter,
    backspace,
    clearCurrent,
    submit,
    hint,
    reshuffle,
    pressButton,
    renderOnce(now) { state.now = now; render(ctx, state); },
    run() { requestAnimationFrame(frame); },
  };
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game');
  const game = makeGame(canvas);
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;
  const shot = params.get('shot');
  attachInput(canvas, game);
  if (shot) {
    applyShot(game, shot, seed);
  } else {
    game.newGame(seed, null);
    // Paint the title screen immediately: a screenshot taken right after
    // load must already show the game, not an empty frame waiting on rAF.
    game.renderOnce(performance.now());
    game.run();
  }
});
