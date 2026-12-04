'use strict';
/* All Canvas drawing. One 1280x720 scene: top HUD, letter grid, right panel,
   title and game-over overlays. Animations read state.now (ms), so a
   screenshot at a fixed `now` is perfectly reproducible. */
const FONT = '"Trebuchet MS", Verdana, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tileCenter(r, c) {
  const step = CONFIG.TILE + CONFIG.GAP;
  return {
    x: CONFIG.GRID_X + c * step + CONFIG.TILE / 2,
    y: CONFIG.GRID_Y + r * step + CONFIG.TILE / 2,
  };
}

function drawBackground(ctx, state) {
  const P = CONFIG.PALETTE;
  ctx.fillStyle = P.bgDeep;
  ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
  let g = ctx.createRadialGradient(200, 60, 40, 200, 60, 700);
  g.addColorStop(0, 'rgba(46,196,182,0.16)');
  g.addColorStop(1, 'rgba(46,196,182,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
  g = ctx.createRadialGradient(1180, 680, 40, 1180, 680, 640);
  g.addColorStop(0, 'rgba(244,162,97,0.12)');
  g.addColorStop(1, 'rgba(244,162,97,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
}

function drawTopBar(ctx, state) {
  const P = CONFIG.PALETTE;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 0, CONFIG.CANVAS_W, 72);
  ctx.fillStyle = P.teal;
  ctx.font = 'bold 28px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WORDWEAVE', 40, 38);
  ctx.fillStyle = P.muted;
  ctx.font = '14px ' + FONT;
  ctx.fillText('weave one long chain of words', 268, 40);

  if (state.screen === 'play') {
    // timer bar
    const bx = 470, by = 24, bw = 340, bh = 24;
    const frac = Math.max(0, Math.min(1, state.timeLeft / CONFIG.GAME_SECONDS));
    const urgent = state.timeLeft <= 20;
    ctx.fillStyle = '#0d0a14';
    rr(ctx, bx, by, bw, bh, 12); ctx.fill();
    const col = urgent ? P.coral : (frac < 0.5 ? P.amber : P.teal);
    ctx.fillStyle = col;
    if (bw * frac > 4) { rr(ctx, bx + 2, by + 2, Math.max(8, bw * frac - 4), bh - 4, 10); ctx.fill(); }
    if (urgent && Math.floor(state.now / 400) % 2 === 0) {
      ctx.strokeStyle = P.coral; ctx.lineWidth = 2;
      rr(ctx, bx - 2, by - 2, bw + 4, bh + 4, 14); ctx.stroke();
    }
    ctx.fillStyle = P.cream;
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(Math.ceil(state.timeLeft) + 's', bx + bw / 2, by + bh / 2 + 1);
    // score + chain
    ctx.textAlign = 'right';
    ctx.fillStyle = P.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText('SCORE', 1000, 24);
    ctx.fillStyle = P.gold;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText(String(state.score), 1000, 52);
    ctx.fillStyle = P.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText('CHAIN', 1150, 24);
    ctx.fillStyle = P.teal;
    ctx.font = 'bold 30px ' + FONT;
    const mult = Math.min(state.found.length + 1, CONFIG.MAX_MULTIPLIER);
    ctx.fillText(state.found.length + '  ×' + mult, 1150, 52);
  }
}

function drawGrid(ctx, state) {
  const P = CONFIG.PALETTE;
  const N = CONFIG.GRID_SIZE;
  const step = CONFIG.TILE + CONFIG.GAP;
  // glowing paths of just-found words
  for (const glow of state.glows) {
    if (state.now > glow.until) continue;
    const alpha = Math.max(0, (glow.until - state.now) / 1200);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.65 * alpha;
    ctx.strokeStyle = P.tileGlow;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = P.amber;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    glow.path.forEach((p, i) => {
      const c = tileCenter(p.r, p.c);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.restore();
  }
  // selection path line
  const cur = state.current.path;
  if (cur.length > 1) {
    ctx.save();
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = P.teal;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    cur.forEach((p, i) => {
      const c = tileCenter(p.r, p.c);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.restore();
  }
  // tiles
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const x = CONFIG.GRID_X + c * step;
      const y = CONFIG.GRID_Y + r * step;
      const key = r + ',' + c;
      const selIdx = cur.findIndex((p) => p.r === r && p.c === c);
      const inGlow = state.glows.some((g) => state.now <= g.until && g.path.some((p) => p.r === r && p.c === c));
      const inFound = !inGlow && selIdx < 0 && state.found.some((f) => f.path.some((p) => p.r === r && p.c === c));
      let scale = 1;
      if (selIdx >= 0) {
        const born = state.current.born[key] || state.now;
        const age = Math.min(1, (state.now - born) / 140);
        scale = 1 + 0.12 * Math.sin(age * Math.PI);
      }
      const cx = x + CONFIG.TILE / 2;
      const cy = y + CONFIG.TILE / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = inGlow ? P.amberDeep : (selIdx >= 0 ? P.tealDeep : (inFound ? '#4a3560' : P.tile));
      ctx.strokeStyle = inGlow ? P.gold : (selIdx >= 0 ? P.teal : (inFound ? 'rgba(244,162,97,0.55)' : P.tileEdge));
      ctx.lineWidth = selIdx >= 0 || inGlow ? 3 : 1.5;
      rr(ctx, x, y, CONFIG.TILE, CONFIG.TILE, 12);
      ctx.fill();
      ctx.stroke();
      // top highlight for depth
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      rr(ctx, x + 3, y + 3, CONFIG.TILE - 6, 14, 8);
      ctx.fill();
      ctx.fillStyle = selIdx >= 0 || inGlow ? '#ffffff' : P.cream;
      ctx.font = 'bold 32px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.letters[r][c], cx, cy + 2);
      if (selIdx >= 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = 'bold 11px ' + FONT;
        ctx.fillText(String(selIdx + 1), x + CONFIG.TILE - 12, y + 14);
      }
      ctx.restore();
    }
  }
}

function drawCurrentWord(ctx, state) {
  const P = CONFIG.PALETTE;
  const x = 40, y = 592, w = 482, h = 56;
  let shakeX = 0;
  if (state.now < state.shakeUntil) {
    const t = (state.shakeUntil - state.now) / 220;
    shakeX = Math.sin(t * Math.PI * 5) * 7 * t;
  }
  ctx.save();
  ctx.translate(shakeX, 0);
  ctx.fillStyle = 'rgba(247,234,215,0.08)';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = state.current.path.length > 0 ? P.teal : 'rgba(247,234,215,0.25)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = P.cream;
  ctx.font = 'bold 30px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const word = state.current.word || '';
  ctx.fillText(word || '—', x + 18, y + h / 2 + 1);
  ctx.fillStyle = P.muted;
  ctx.font = '15px ' + FONT;
  ctx.textAlign = 'right';
  const req = requiredStart(state);
  ctx.fillText(req ? 'next word must start with ' + req : 'first word: any letter', x + w - 16, y + h / 2 + 1);
  ctx.restore();
  // message line
  ctx.textAlign = 'left';
  ctx.font = '16px ' + FONT;
  if (state.now < state.messageUntil && state.message) {
    ctx.fillStyle = state.messageKind === 'error' ? P.coral : (state.messageKind === 'hint' ? P.gold : P.teal);
    ctx.fillText(state.message, 40, 682);
  } else if (state.hintText && state.now < state.hintUntil) {
    ctx.fillStyle = P.gold;
    ctx.fillText('Hint: ' + state.hintText, 40, 682);
  }
}

function requiredStart(state) {
  if (state.found.length === 0) return null;
  return state.found[state.found.length - 1].word.slice(-1);
}

function drawRightPanel(ctx, state) {
  const P = CONFIG.PALETTE;
  const x = 560, w = 680;
  // category card
  ctx.fillStyle = 'rgba(247,234,215,0.12)';
  rr(ctx, x, 96, w, 58, 12); ctx.fill();
  ctx.fillStyle = P.amber;
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CATEGORY', x + 18, 114);
  ctx.fillStyle = P.cream;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(state.category.name, x + 18, 138);
  ctx.fillStyle = P.muted;
  ctx.font = '15px ' + FONT;
  ctx.textAlign = 'right';
  ctx.fillText(state.category.blurb, x + w - 18, 138);
  // chain panel
  ctx.fillStyle = 'rgba(247,234,215,0.10)';
  rr(ctx, x, 168, w, 300, 12); ctx.fill();
  ctx.fillStyle = P.teal;
  ctx.font = 'bold 13px ' + FONT;
  ctx.textAlign = 'left';
  ctx.fillText('YOUR CHAIN  —  each word starts with the last letter of the one before', x + 18, 190);
  if (state.found.length === 0) {
    ctx.fillStyle = P.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText('No words yet — find your first word to start the chain.', x + 18, 240);
    ctx.fillText('Hidden on the grid: a 5-word snake in this category.', x + 18, 268);
    ctx.fillStyle = P.paperDim;
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('Tip: look for a word, then follow its last letter.', x + 18, 300);
  } else {
    let yy = 220;
    const shown = state.found.slice(-8);
    const base = state.found.length - shown.length;
    shown.forEach((f, i) => {
      const idx = base + i;
      ctx.fillStyle = P.teal;
      ctx.font = 'bold 19px ' + FONT;
      ctx.fillText((idx + 1) + '.', x + 18, yy);
      ctx.fillStyle = P.cream;
      ctx.font = 'bold 21px ' + FONT;
      ctx.fillText(f.word, x + 56, yy);
      ctx.fillStyle = P.gold;
      ctx.font = 'bold 17px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText('+' + f.points, x + w - 18, yy);
      ctx.textAlign = 'left';
      yy += 32;
    });
    // footer: best chain + longest word fills the panel's foot
    ctx.fillStyle = P.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('Best chain: ' + state.stats.bestChain + ' words   ·   Longest word: ' + (state.stats.longest || '—'), x + 18, 448);
  }
  // buttons
  const by = 486, bh = 54;
  drawButton(ctx, 'submit', x, by, 260, bh, 'SUBMIT  ⏎', P.amber, P.ink, state.current.word.length >= CONFIG.MIN_WORD_LEN);
  drawButton(ctx, 'hint', x + 276, by, 190, bh, 'HINT  (' + state.hintsLeft + ')', P.teal, '#ffffff', state.hintsLeft > 0);
  drawButton(ctx, 'reshuffle', x + 482, by, 198, bh, 'RESHUFFLE  (' + state.reshufflesLeft + ')', P.paperDim, P.ink, state.reshufflesLeft > 0);
  // how-to mini
  ctx.fillStyle = P.muted;
  ctx.font = '15px ' + FONT;
  ctx.fillText('Click adjacent tiles (or type letters) to spell a word. Enter submits,', x, 580);
  ctx.fillText('Backspace undoes a letter, Esc clears, H hints (−25 pts), R reshuffles.', x, 604);
  ctx.fillText('Valid word: length × 10 × chain multiplier, plus 4 seconds on the clock.', x, 628);
  ctx.fillStyle = P.teal;
  ctx.font = 'bold 15px ' + FONT;
  ctx.fillText('The twist: every word must begin with the last letter of the last one.', x, 656);
}

function drawButton(ctx, id, x, y, w, h, label, bg, fg, enabled) {
  const P = CONFIG.PALETTE;
  ctx.save();
  ctx.globalAlpha = enabled ? 1 : 0.45;
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, x + 2, y + 2, w - 4, h / 2 - 2, 10); ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = 'bold 19px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (enabled) hotAdd(id, x, y, w, h);
}

function drawFloats(ctx, state) {
  for (const f of state.floats) {
    if (state.now > f.until) continue;
    const age = (state.now - f.born) / (f.until - f.born);
    const fy = Math.max(84, f.y - age * 46);
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.font = 'bold 22px ' + FONT;
    const tw = ctx.measureText(f.text).width;
    ctx.fillStyle = 'rgba(13,10,20,0.75)';
    rr(ctx, f.x - tw / 2 - 10, fy - 20, tw + 20, 40, 20);
    ctx.fill();
    ctx.fillStyle = CONFIG.PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.text, f.x, fy + 1);
    ctx.restore();
  }
}

function drawTitle(ctx, state) {
  const P = CONFIG.PALETTE;
  ctx.fillStyle = 'rgba(16,13,24,0.82)';
  ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
  const cx = 640, cardW = 900, cardX = cx - cardW / 2;
  ctx.fillStyle = P.paper;
  rr(ctx, cardX, 52, cardW, 616, 20); ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.font = 'bold 64px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WORDWEAVE', cx, 116);
  ctx.fillStyle = P.tealDeep;
  ctx.font = 'bold 21px ' + FONT;
  ctx.fillText('Weave one long chain of words — every word starts with', cx, 158);
  ctx.fillText('the last letter of the word before it.', cx, 184);
  // how-to rows
  const rows = [
    ['1  FIND', 'Click adjacent tiles (or type letters) to spell a word in the category.'],
    ['2  CHAIN', 'Your next word MUST start with the last letter of the last word you found.'],
    ['3  SCORE', 'Word length × 10 × chain multiplier (up to ×5). Each word adds 4 seconds.'],
    ['4  SURVIVE', '120 seconds on the clock. Hints (3) and reshuffles (2) are your lifelines.'],
  ];
  let yy = 226;
  ctx.textAlign = 'left';
  for (const [head, body] of rows) {
    ctx.fillStyle = P.amberDeep;
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText(head, cardX + 56, yy);
    ctx.fillStyle = P.inkSoft;
    ctx.font = '18px ' + FONT;
    ctx.fillText(body, cardX + 56, yy + 26);
    yy += 62;
  }
  // category chips
  ctx.fillStyle = P.ink;
  ctx.font = 'bold 16px ' + FONT;
  ctx.fillText('PICK A CATEGORY', cardX + 56, yy + 4);
  const chipW = 130, chipH = 38, gap = 10;
  let chipX = cardX + 56;
  CATEGORIES.forEach((cat, i) => {
    const sel = i === state.titleCategory;
    ctx.fillStyle = sel ? P.teal : 'rgba(36,31,46,0.10)';
    rr(ctx, chipX, yy + 18, chipW, chipH, 19); ctx.fill();
    if (sel) { ctx.strokeStyle = P.tealDeep; ctx.lineWidth = 2; rr(ctx, chipX, yy + 18, chipW, chipH, 19); ctx.stroke(); }
    ctx.fillStyle = sel ? '#ffffff' : P.ink;
    ctx.font = 'bold 11px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(cat.name, chipX + chipW / 2, yy + 18 + chipH / 2 + 1);
    hotAdd('cat-' + i, chipX, yy + 18, chipW, chipH);
    chipX += chipW + gap;
  });
  ctx.textAlign = 'center';
  drawButton(ctx, 'start', cx - 130, 586, 260, 56, '▶  START WEAVING', P.teal, '#ffffff', true);
  ctx.fillStyle = P.inkSoft;
  ctx.font = '14px ' + FONT;
  ctx.fillText('Enter also starts · H hint · R reshuffle · Esc clear', cx, 652);
}

function drawEnd(ctx, state) {
  const P = CONFIG.PALETTE;
  ctx.fillStyle = 'rgba(16,13,24,0.82)';
  ctx.fillRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
  const cx = 640, cardW = 760, cardX = cx - cardW / 2;
  ctx.fillStyle = P.paper;
  rr(ctx, cardX, 92, cardW, 536, 20); ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.font = 'bold 52px ' + FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("TIME'S UP!", cx, 158);
  ctx.fillStyle = P.inkSoft;
  ctx.font = '19px ' + FONT;
  ctx.fillText('Your chain in ' + state.category.name + ':', cx, 196);
  const chain = state.found.map((f) => f.word).join('  →  ');
  ctx.fillStyle = P.tealDeep;
  ctx.font = 'bold 20px ' + FONT;
  const maxW = cardW - 120;
  let shown = chain;
  while (ctx.measureText(shown).width > maxW && shown.length > 4) shown = shown.slice(0, -4) + '…';
  ctx.fillText(shown || '— no words found —', cx, 228);
  // stats
  const stats = [
    ['FINAL SCORE', String(state.score)],
    ['WORDS FOUND', String(state.found.length)],
    ['LONGEST WORD', state.stats.longest || '—'],
    ['BEST CHAIN', String(state.stats.bestChain)],
  ];
  let yy = 292;
  for (const [label, value] of stats) {
    ctx.fillStyle = P.muted;
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(label, cardX + 120, yy);
    ctx.fillStyle = P.ink;
    ctx.font = 'bold 30px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(value, cardX + cardW - 120, yy);
    yy += 52;
  }
  drawButton(ctx, 'again', cx - 130, 540, 260, 56, '↻  PLAY AGAIN', P.amber, P.ink, true);
}

function render(ctx, state) {
  hotClear();
  drawBackground(ctx, state);
  if (state.screen === 'title') {
    // draw a live grid behind the title card for depth
    drawGrid(ctx, state);
    drawTitle(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawGrid(ctx, state);
  drawCurrentWord(ctx, state);
  drawRightPanel(ctx, state);
  drawFloats(ctx, state);
  if (state.screen === 'end') drawEnd(ctx, state);
}
