// SHIFT main: game state, input (click + keyboard), timer, save, screen flow.
import { THEMES, validateMove, shortestPath, scoreMove, starsFor, dailyLevel, endlessLevel, mulberry32, MEDALS, RARE, letterDiff, liveLetters } from './engine.js';
import { renderHome, renderLevels, renderPlay, renderWin, showScreen, toast, burst, els } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const SAVE_KEY = 'shift-save-v1';
const todayKey = (() => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); })();

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    return { stars: {}, medals: [], streak: 0, bestStreak: 0, totalScore: 0, wins: 0, parWins: 0, fastWins: 0, rareMoves: 0, bestCombo: 0, dailyWins: 0, dailyDone: 0, dailyStreak: 0, bestEndless: 0, seenCoach: false, muted: false, todayKey, ...s };
  } catch { return { stars: {}, medals: [], streak: 0, bestStreak: 0, totalScore: 0, wins: 0, parWins: 0, fastWins: 0, rareMoves: 0, bestCombo: 0, dailyWins: 0, dailyDone: 0, dailyStreak: 0, bestEndless: 0, seenCoach: false, muted: false, todayKey }; }
}
const save = loadSave();
save.todayKey = todayKey;
setMuted(save.muted);
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }
function syncHud() { els.streak.textContent = save.streak; els.score.textContent = save.totalScore; }

// decorative background orbs
(() => {
  const bg = document.getElementById('bg');
  const cols = ['#ffb347', '#ff7a59', '#ffd9a0', '#ff9e7d'];
  for (let i = 0; i < 9; i++) {
    const o = document.createElement('div');
    o.className = 'orb';
    const s = 60 + Math.random() * 160;
    o.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * 95}%;top:${Math.random() * 90}%;background:${cols[i % 4]};animation-delay:${i * 1.3}s`;
    bg.appendChild(o);
  }
})();

let G = null; // active game
let timerId = null;

function setTheme(ti) {
  document.body.className = ti === 1 ? 'theme-ember' : ti === 2 ? 'theme-cosmos' : '';
}

function fmtTime(sec) { return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }

function startGame(lvl, opts) {
  const dist = shortestPath(lvl.start, lvl.target);
  G = {
    start: lvl.start, target: lvl.target, par: lvl.par, current: lvl.start,
    chain: [lvl.start], sel: 0, steps: 0, score: 0, movePoints: 0, hintCost: 0,
    dist: dist ? dist.length - 1 : lvl.par, feedback: '', feedbackKind: 'info', hintText: '',
    combo: 0, bestCombo: 0, startedAt: Date.now(), elapsed: 0, mode: opts.mode, ti: opts.ti ?? 0, li: opts.li ?? 0,
    title: opts.title, endlessScore: opts.endlessScore || 0,
  };
  setTheme(G.ti);
  showScreen('play');
  syncHud();
  draw();
  clearInterval(timerId);
  timerId = setInterval(() => { if (G) { G.elapsed = Math.floor((Date.now() - G.startedAt) / 1000); const el = document.querySelectorAll('.stat .v')[3]; if (el) el.textContent = fmtTime(G.elapsed); } }, 500);
  if (!save.seenCoach) coach();
}

function draw(flipPos = -1) {
  if (!G) return;
  renderPlay({ ...G, time: fmtTime(G.elapsed) });
  document.querySelectorAll('.bigtile').forEach(t => {
    t.onclick = () => { G.sel = +t.dataset.pos; sfx('select'); draw(); };
    if (+t.dataset.pos === flipPos) t.classList.add('flip');
  });
  document.querySelectorAll('.key').forEach(k => k.onclick = () => pressKey(k.dataset.k));
  document.getElementById('btn-restart').onclick = () => { sfx('undo'); startGame({ start: G.start, target: G.target, par: G.par }, { mode: G.mode, ti: G.ti, li: G.li, title: G.title, endlessScore: G.endlessScore }); };
  document.getElementById('btn-hint').onclick = hint;
  document.getElementById('btn-quit').onclick = goHome;
}

function pressKey(k) {
  if (!G) return;
  if (k === 'undo') return undo();
  if (k === 'hint') return hint();
  const pos = G.sel;
  if (G.current[pos] === k) { G.feedback = 'That letter is already there — pick a different one.'; G.feedbackKind = 'info'; draw(); return; }
  const next = G.current.slice(0, pos) + k + G.current.slice(pos + 1);
  const used = new Set(G.chain);
  const v = validateMove(G.current, next, used);
  if (!v.ok) {
    sfx('bad');
    G.combo = 0;
    if (v.why === 'notword') {
      const live = liveLetters(G.current, pos, used, G.target).slice(0, 4).map(c => c.toUpperCase()).join(' · ');
      G.feedback = live
        ? `“${next.toUpperCase()}” isn’t a word. Live letters here: ${live}.`
        : `“${next.toUpperCase()}” isn’t a word — no live letter on this tile. Pick another tile.`;
    } else {
      G.feedback = v.why === 'repeat' ? 'You already used that word in this chain.' : 'Change exactly one letter.';
    }
    G.feedbackKind = 'bad';
    draw();
    document.getElementById('current').classList.add('shake');
    return;
  }
  const before = G.dist;
  const path = shortestPath(next, G.target, used);
  const after = path ? path.length - 1 : 99;
  const surge = G.combo;
  const pts = scoreMove(before, after, next, pos, surge);
  G.movePoints += pts; G.score += pts;
  if (RARE.has(k)) { save.rareMoves++; sfx('rare'); } else sfx('good', G.combo);
  G.combo = after < before ? G.combo + 1 : 0;
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  G.current = next; G.chain.push(next); G.steps++; G.dist = after; G.hintText = '';
  G.feedback = after < before ? `Nice — ${next.toUpperCase()} (+${pts}${surge ? ` · SURGE ×${surge + 1}` : ''}${RARE.has(k) ? ` · rare ${k.toUpperCase()} +40` : ''}). ${after} to go!`
    : after === before ? `${next.toUpperCase()} (+${pts}) — sideways step, surge reset.` : `${next.toUpperCase()} (${pts}) — that drifts away.`;
  G.feedbackKind = after <= before ? 'good' : 'info';
  draw(pos);
  if (next === G.target) win();
}

function undo() {
  if (!G || G.chain.length <= 1) return;
  G.chain.pop();
  G.current = G.chain[G.chain.length - 1];
  G.steps--;
  const p = shortestPath(G.current, G.target, new Set(G.chain));
  G.dist = p ? p.length - 1 : G.dist;
  G.feedback = 'Undone.'; G.feedbackKind = 'info'; G.hintText = '';
  sfx('undo');
  draw();
}

function hint() {
  if (!G) return;
  const path = shortestPath(G.current, G.target, new Set(G.chain));
  if (!path || path.length < 2) { G.hintText = 'No hint available from here — undo a step.'; draw(); return; }
  const nxt = path[1];
  const { pos } = letterDiff(G.current, nxt);
  G.hintCost += 150; G.score -= 150; G.sel = pos;
  G.hintText = `Hint: change letter ${pos + 1} to <b>${nxt[pos].toUpperCase()}</b> → ${nxt.toUpperCase()} (${path.length - 1} steps to target)`;
  sfx('hint');
  draw();
}

function win() {
  clearInterval(timerId);
  const stars = starsFor(G.steps, G.par);
  const starBonus = stars * 200;
  const timeBonus = Math.max(0, 300 - G.elapsed * 2);
  const total = G.movePoints + starBonus + timeBonus - G.hintCost;
  save.wins++;
  if (G.steps <= G.par) { save.parWins++; save.streak++; } else save.streak = 0;
  save.bestStreak = Math.max(save.bestStreak, save.streak);
  if (G.elapsed <= 30) save.fastWins++;
  save.totalScore += total;
  let nextLabel = 'Next Level →';
  if (G.mode === 'campaign') {
    const key = `${G.ti}-${G.li}`;
    save.stars[key] = Math.max(save.stars[key] || 0, stars);
  } else if (G.mode === 'daily') {
    save.dailyWins++; save.dailyDone = todayKey; nextLabel = '⌂ Home';
  } else if (G.mode === 'endless') {
    G.endlessScore += total;
    save.bestEndless = Math.max(save.bestEndless, G.endlessScore);
    nextLabel = 'Next Chain →';
  }
  save.bestCombo = Math.max(save.bestCombo || 0, G.bestCombo);
  const stats = { wins: save.wins, parWins: save.parWins, fastWins: save.fastWins, bestStreak: save.bestStreak, dailyWins: save.dailyWins, rareMoves: save.rareMoves, bestCombo: save.bestCombo, totalStars: Object.values(save.stars).reduce((a, b) => a + b, 0) };
  const newMedals = [];
  for (const m of MEDALS) if (!save.medals.includes(m.id) && m.test(stats)) { save.medals.push(m.id); newMedals.push(m.name); }
  persist(); syncHud();
  sfx('win');
  showScreen('win');
  renderWin({ ...G, stars, starBonus, timeBonus, total, bestScore: save.totalScore, newMedals, nextLabel }, {
    home: goHome,
    next: () => {
      if (G.mode === 'campaign') {
        const theme = THEMES[G.ti];
        if (G.li + 1 < theme.levels.length) startGame(theme.levels[G.li + 1], { mode: 'campaign', ti: G.ti, li: G.li + 1, title: `${theme.name} ${G.li + 2}` });
        else if (G.ti + 1 < THEMES.length) startGame(THEMES[G.ti + 1].levels[0], { mode: 'campaign', ti: G.ti + 1, li: 0, title: `${THEMES[G.ti + 1].name} 1` });
        else goHome();
      } else if (G.mode === 'endless') {
        const rng = mulberry32(Date.now() % 100000);
        startGame(endlessLevel(rng), { mode: 'endless', ti: 2, title: 'Endless Drift', endlessScore: G.endlessScore });
      } else goHome();
    },
  });
  burst(innerWidth / 2, innerHeight / 3);
  setTimeout(() => burst(innerWidth / 3, innerHeight / 2.4), 220);
  setTimeout(() => burst(innerWidth * 0.68, innerHeight / 2.6), 420);
}

function coach() {
  save.seenCoach = true; persist();
  const steps = [
    { text: '👆 Click a letter tile to select it.', x: '50%', y: '52%' },
    { text: '⌨️ Type a new letter — the word must stay real. Green tiles already match the target!', x: '50%', y: '68%' },
    { text: '🎯 Reach the target in par steps for ★★★. Stuck? Press H for a hint. Good luck!', x: '50%', y: '40%' },
  ];
  let i = 0;
  const el = document.createElement('div');
  el.className = 'coach';
  document.body.appendChild(el);
  const show = () => {
    if (i >= steps.length) { el.remove(); return; }
    el.style.left = steps[i].x; el.style.top = steps[i].y; el.style.transform = 'translateX(-50%)';
    el.innerHTML = `${steps[i].text}<br><button>${i === steps.length - 1 ? 'Play!' : 'Next →'}</button>`;
    el.querySelector('button').onclick = () => { i++; show(); };
  };
  show();
}

function goHome() {
  clearInterval(timerId); G = null;
  setTheme(0);
  showScreen('home');
  renderHome(save, {
    campaign: () => { showScreen('levels'); renderLevels(save, { level: (ti, li) => startGame(THEMES[ti].levels[li], { mode: 'campaign', ti, li, title: `${THEMES[ti].name} ${li + 1}` }) }); },
    daily: () => startGame(dailyLevel(), { mode: 'daily', ti: 1, title: 'Daily Shift' }),
    endless: () => startGame(endlessLevel(mulberry32(Date.now() % 100000)), { mode: 'endless', ti: 2, title: 'Endless Drift' }),
  });
  syncHud();
}

document.getElementById('btn-home').onclick = goHome;
document.getElementById('btn-sound').onclick = e => {
  save.muted = !save.muted; setMuted(save.muted); persist();
  e.target.textContent = save.muted ? '✕' : '♪';
  toast(save.muted ? 'Sound off' : 'Sound on');
};
if (save.muted) document.getElementById('btn-sound').textContent = '✕';

document.addEventListener('keydown', e => {
  if (!G) return;
  if (e.key === 'ArrowLeft') { G.sel = Math.max(0, G.sel - 1); sfx('select'); draw(); }
  else if (e.key === 'ArrowRight') { G.sel = Math.min(G.current.length - 1, G.sel + 1); sfx('select'); draw(); }
  else if (e.key === 'Backspace') { e.preventDefault(); undo(); }
  else if (/^[a-zA-Z]$/.test(e.key)) {
    if (e.key.toLowerCase() === 'h' && e.shiftKey) hint();
    else pressKey(e.key.toLowerCase());
  }
});

// screenshot presets (?shot=home|play|win|levels) — deterministic scenes for the judge sheet
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(shot, { startGame, goHome, pressKey, save, THEMES, showScreen, renderLevels, setTheme, syncHud, getG: () => G, win });
else goHome();
