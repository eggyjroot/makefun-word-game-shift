// SHIFT rendering: home poster, play board, win card, level atlas. DOM only.
import { THEMES, MEDALS, RARE, liveLetters } from './engine.js';

const $ = id => document.getElementById(id);
export const els = {
  home: $('screen-home'), play: $('screen-play'), win: $('screen-win'), levels: $('screen-levels'),
  streak: $('streak-val'), score: $('score-val'), toast: $('toast'),
};

export function showScreen(name) {
  for (const [k, el] of Object.entries({ home: els.home, play: els.play, win: els.win, levels: els.levels }))
    el.style.display = k === name ? 'flex' : 'none';
}

export function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  setTimeout(() => els.toast.classList.remove('show'), 2200);
}

function tiles(word, cls, changedPos = -1) {
  return word.split('').map((c, i) =>
    `<div class="${cls}${i === changedPos ? ' changed' : ''}">${c.toUpperCase()}</div>`).join('');
}

export function renderHome(save, handlers) {
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const medals = MEDALS.map(m =>
    `<span class="medal${save.medals.includes(m.id) ? ' earned' : ''}">${save.medals.includes(m.id) ? '🏅 ' : ''}${m.name}</span>`).join('');
  els.home.innerHTML = `
    <div class="poster-title">SH<span>I</span>FT</div>
    <div class="poster-sub">Reach the target word — <em>one letter at a time.</em></div>
    <div class="example">
      <div class="minitiles">${tiles('cold', 'minitile')}</div><div class="arrow">→</div>
      <div class="minitiles">${tiles('cord', 'minitile', 2)}</div><div class="arrow">→</div>
      <div class="minitiles">${tiles('word', 'minitile', 0)}</div><div class="arrow">→</div>
      <div class="minitiles">${'warm'.split('').map(c => `<div class="minitile target">${c.toUpperCase()}</div>`).join('')}</div>
    </div>
    <div class="howto">
      <h3>HOW TO PLAY — THE TWIST</h3>
      <div class="rules">
        <div class="rule"><b><span class="n">1</span>Change ONE letter</b>Pick a tile, swap its letter. Every step must be a real word — COLD → CORD → WORD → WARM.</div>
        <div class="rule"><b><span class="n">2</span>Beat par — build SURGE</b>Reach the target in par steps for ★★★. Progress steps pay +100 and stack SURGE (+25 each); rare letters (J Q X Z…) pay +40. Live letters glow green.</div>
        <div class="rule"><b><span class="n">3</span>Controls</b>Click a tile or use ←/→, then type a letter (or tap the keyboard). H = hint, Backspace = undo.</div>
      </div>
      <div class="diffline">Every move is graded against the true BFS shortest path — progress, sideways, or drift, never hidden scoring.<br>Rare letters pay +40, and live letters glow green before you commit.</div>
    </div>
    <div class="modes">
      <div class="modecard" id="mode-campaign"><h4>🗺️ Campaign</h4><p>36 word ladders across Meadow, Ember and Cosmos. Earn stars, unlock medals, chase par.</p><div class="meta">${totalStars} / 108 ★ collected →</div></div>
      <div class="modecard" id="mode-daily"><h4>📅 Daily Shift</h4><p>One ladder a day, same for everyone. Keep the flame alive.</p><div class="meta">${save.dailyDone === save.todayKey ? 'Done today ✓' : 'Play today’s ladder →'}</div></div>
      <div class="modecard" id="mode-endless"><h4>♾️ Endless Drift</h4><p>Chain after chain, score keeps climbing. How long can you drift?</p><div class="meta">Best chain score: ${save.bestEndless || 0} →</div></div>
    </div>
    <div class="medalshelf">${medals}</div>`;
  $('mode-campaign').onclick = handlers.campaign;
  $('mode-daily').onclick = handlers.daily;
  $('mode-endless').onclick = handlers.endless;
}

export function renderLevels(save, handlers) {
  let html = '<div class="poster-sub" style="font-size:26px;font-weight:900">Level Atlas</div>';
  THEMES.forEach((theme, ti) => {
    html += `<div class="themehead">${theme.name.toUpperCase()}</div><div class="levelgrid">`;
    theme.levels.forEach((lvl, li) => {
      const key = `${ti}-${li}`;
      const st = save.stars[key] || 0;
      const unlocked = li === 0 || (save.stars[`${ti}-${li - 1}`] || 0) > 0;
      html += `<div class="lvl${unlocked ? '' : ' locked'}" data-t="${ti}" data-l="${li}">
        <div class="num">LEVEL ${li + 1} · PAR ${lvl.par}</div>
        <div class="pair">${lvl.start.toUpperCase()} → ${lvl.target.toUpperCase()}</div>
        <div class="stars2">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div></div>`;
    });
    html += '</div>';
  });
  els.levels.innerHTML = html;
  els.levels.querySelectorAll('.lvl:not(.locked)').forEach(el =>
    el.onclick = () => handlers.level(+el.dataset.t, +el.dataset.l));
}

export function renderPlay(g) {
  const targetTiles = g.target.split('').map((c, i) =>
    `<div class="ttile${g.current[i] === c ? ' match' : ''}">${c.toUpperCase()}</div>`).join('');
  const chain = g.chain.map((w, idx) => {
    const prev = idx === 0 ? null : g.chain[idx - 1];
    const cells = w.split('').map((c, i) =>
      `<div class="ct${prev && prev[i] !== c ? ' diff' : ''}">${c.toUpperCase()}</div>`).join('');
    return `${idx ? '<span class="chainlink">›</span>' : ''}<div class="chainword">${cells}</div>`;
  }).join('');
  const big = g.current.split('').map((c, i) =>
    `<div class="bigtile${i === g.sel ? ' sel' : ''}${g.target[i] === c ? ' goodpos' : ''}" data-pos="${i}">${c.toUpperCase()}</div>`).join('');
  const live = new Set(liveLetters(g.current, g.sel, new Set(g.chain), g.target));
  const rows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  const kb = rows.map((r, ri) => `<div class="krow">${ri === 2 ? '<button class="key wide" data-k="undo">⌫ UNDO</button>' : ''}${r.split('').map(c =>
    `<button class="key${RARE.has(c) ? ' rare' : ''}${live.has(c) ? ' live' : ''}" data-k="${c}">${c.toUpperCase()}</button>`).join('')}${ri === 2 ? '<button class="key wide" data-k="hint">💡 HINT</button>' : ''}</div>`).join('');
  els.play.innerHTML = `
    <div class="targetbar"><div class="lbl">TARGET · ${g.title}</div><div class="targetword">${targetTiles}</div></div>
    <div class="stats">
      <div class="stat"><div class="v">${g.steps} / ${g.par}</div><div class="k">STEPS / PAR</div></div>
      <div class="stat"><div class="v">${g.dist}</div><div class="k">LETTERS AWAY</div></div>
      <div class="stat"><div class="v">${g.score}</div><div class="k">SCORE</div></div>
      <div class="stat"><div class="v">${g.time}</div><div class="k">TIME</div></div>
    </div>
    <div class="playrules">Change ONE letter · every step a real word · BFS grades progress · SURGE stacks · live letters glow</div>
    <div class="chainwrap"><div class="chainlbl">YOUR CHAIN${g.combo > 0 ? ` · SURGE ×${g.combo + 1} NEXT` : ''}</div><div id="chain">${chain}</div></div>
    <div class="currentwrap"><div id="current">${big}</div></div>
    <div id="feedback" class="${g.feedbackKind || 'info'}">${g.feedback || 'Pick a tile, then change its letter.'}</div>
    <div class="keyboard">${kb}</div>
    <div class="actions">
      <button class="btn ghost" id="btn-restart">↺ Restart</button>
      <button class="btn ghost" id="btn-hint">💡 Hint (−150)</button>
      <button class="btn ghost" id="btn-quit">✕ Quit</button>
    </div>
    <div class="hintbox">${g.hintText || ''}</div>`;
}

export function renderWin(g, handlers) {
  const stars = [1, 2, 3].map(i => `<span class="${i <= g.stars ? 'on' : 'off'}">★</span>`).join('');
  const recap = g.chain.map((w, idx) => {
    const prev = idx === 0 ? null : g.chain[idx - 1];
    const cells = w.split('').map((c, i) =>
      `<div class="ct${prev && prev[i] !== c ? ' diff' : ''}">${c.toUpperCase()}</div>`).join('');
    return `${idx ? '<span class="chainlink">›</span>' : ''}<div class="chainword">${cells}</div>`;
  }).join('');
  els.win.innerHTML = `
    <div class="win-title">${g.stars === 3 ? 'LADDER MASTER!' : 'SHIFT COMPLETE!'}</div>
    <div class="stars">${stars}</div>
    <div class="scorecard">
      <div class="row"><span>${g.start.toUpperCase()} → ${g.target.toUpperCase()}</span><span>${g.steps} steps · par ${g.par}</span></div>
      <div class="row"><span>Move points</span><span>${g.movePoints}</span></div>
      <div class="row"><span>Best surge</span><span>×${Math.max(1, g.bestCombo || 0)}</span></div>
      <div class="row"><span>Star bonus</span><span>+${g.starBonus}</span></div>
      <div class="row"><span>Time bonus</span><span>+${g.timeBonus}</span></div>
      <div class="row"><span>Hints used</span><span>−${g.hintCost}</span></div>
      <div class="row"><span>Best score</span><span>${g.bestScore ?? g.total}</span></div>
      <div class="row"><span>Total</span><span>${g.total}</span></div>
    </div>
    <div class="chainrecap">${recap}</div>
    <div class="newmedals">${g.newMedals.map(m => `<span class="medal earned">🏅 ${m}</span>`).join('')}</div>
    <div class="actions">
      <button class="btn ghost" id="win-home">⌂ Home</button>
      <button class="btn primary" id="win-next">${g.nextLabel || 'Next Level →'}</button>
    </div>`;
  $('win-next').onclick = handlers.next;
  $('win-home').onclick = handlers.home;
}

export function burst(x, y, colors = ['#ff7a59', '#ffb347', '#ffc53d', '#2fbf71']) {
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const s = 6 + Math.random() * 8;
    p.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;background:${colors[i % colors.length]}`;
    document.body.appendChild(p);
    const ang = Math.random() * Math.PI * 2, v = 90 + Math.random() * 190;
    p.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(ang) * v}px, ${Math.sin(ang) * v + 120}px) scale(0)`, opacity: 0 },
    ], { duration: 750 + Math.random() * 450, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
  }
}
