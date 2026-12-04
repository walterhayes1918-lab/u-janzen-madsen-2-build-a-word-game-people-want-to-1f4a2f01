'use strict';
/* Deterministic screenshot autopilot: plays the REAL rules forward from the
   seed — real clicks, real submits, real scoring — then freezes the frame at
   a fixed `now` so every render is byte-identical for the same seed.
   Submits are staggered 350 ms apart so only the latest +points float is
   bright; the found words stay lit on the grid via their persistent tint. */
function applyShot(game, shot, seed) {
  const state = game.state;

  function playPath(path) {
    for (const p of path) game.clickTile(p.r, p.c);
    game.submit();
    state.now += 350;
  }

  if (shot === 'title') {
    game.newGame(seed, 0);
    game.renderOnce(1000);
    return;
  }

  game.newGame(seed, 0);
  game.start();
  state.now = 5000;

  if (shot === 'play') {
    // two words found, a third half-spelled
    playPath(state.placed[0].path);
    playPath(state.placed[1].path);
    const third = state.placed[2].path;
    const half = Math.max(2, Math.floor(third.length / 2));
    for (let i = 0; i < half; i++) game.clickTile(third[i].r, third[i].c);
    state.timeLeft = 87;
    state.message = 'Halfway there — finish the word!';
    state.messageKind = 'info';
    state.messageUntil = state.now + 2000;
  } else if (shot === 'chain') {
    // the whole hidden snake, plus one more word hunted on the grid
    for (const w of state.placed) playPath(w.path);
    const foundSet = new Set(state.found.map((f) => f.word));
    const extra = findWordOnGrid(state.letters, state.category, requiredStart(state), foundSet);
    if (extra) playPath(extra.path);
    state.timeLeft = 54;
    state.message = 'Chain complete — keep weaving!';
    state.messageKind = 'info';
    state.messageUntil = state.now + 2000;
  } else if (shot === 'end') {
    for (let i = 0; i < 4 && i < state.placed.length; i++) playPath(state.placed[i].path);
    state.timeLeft = 0;
    state.screen = 'end';
  } else {
    game.newGame(seed, 0);
  }
  game.renderOnce(state.now + 250);
}
