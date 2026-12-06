// SHIFT engine: word-ladder rules, BFS hints, scoring, level/daily/endless selection.
import { WORDS, THEMES, DAILY_POOL } from './dictionary.js';

export const DICT = new Set(WORDS);
export const RARE = new Set('jqxzkvwy'.split(''));
export { THEMES };

export function letterDiff(a, b) {
  let d = 0, pos = -1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { d++; pos = i; }
  return { count: d, pos };
}

export function validateMove(current, next, used) {
  if (next.length !== current.length) return { ok: false, why: 'length' };
  const { count } = letterDiff(current, next);
  if (count === 0) return { ok: false, why: 'same' };
  if (count > 1) return { ok: false, why: 'multi' };
  if (!DICT.has(next)) return { ok: false, why: 'notword' };
  if (used.has(next)) return { ok: false, why: 'repeat' };
  return { ok: true };
}

// BFS shortest path current -> target over the dictionary graph (for hints + distance).
export function shortestPath(start, target, avoid = new Set()) {
  if (start === target) return [start];
  const prev = new Map([[start, null]]);
  const q = [start];
  while (q.length) {
    const w = q.shift();
    for (let i = 0; i < w.length; i++) {
      for (let c = 97; c <= 122; c++) {
        const ch = String.fromCharCode(c);
        if (ch === w[i]) continue;
        const n = w.slice(0, i) + ch + w.slice(i + 1);
        if (!DICT.has(n) || prev.has(n) || (avoid.has(n) && n !== target)) continue;
        prev.set(n, w);
        if (n === target) {
          const path = [n];
          let cur = w;
          while (cur) { path.unshift(cur); cur = prev.get(cur); }
          return path;
        }
        q.push(n);
      }
    }
  }
  return null;
}

export function distanceTo(start, target) {
  const p = shortestPath(start, target);
  return p ? p.length - 1 : Infinity;
}

// Score one accepted move: progress toward target pays most, rare letters bonus.
// SURGE: consecutive progress moves stack +25 each (capped), so a clean run pays
// 100, 125, 150, 175, 200... — the signature risk/reward of a par chase.
export function scoreMove(beforeDist, afterDist, newWord, changedPos, surge = 0) {
  let pts = 0;
  if (afterDist < beforeDist) pts += 100 + Math.min(surge, 4) * 25;
  else if (afterDist === beforeDist) pts += 25;
  else pts -= 10;
  const ch = newWord[changedPos];
  if (RARE.has(ch)) pts += 40;
  return pts;
}

// Letters that keep the chain alive at this tile: swapping one in makes a real,
// unused word. Sorted by distance to target so the best next step reads first.
export function liveLetters(current, pos, used, target) {
  const out = [];
  for (let c = 97; c <= 122; c++) {
    const ch = String.fromCharCode(c);
    if (ch === current[pos]) continue;
    const next = current.slice(0, pos) + ch + current.slice(pos + 1);
    if (!validateMove(current, next, used).ok) continue;
    out.push({ ch, dist: distanceTo(next, target) });
  }
  out.sort((a, b) => a.dist - b.dist || (a.ch < b.ch ? -1 : 1));
  return out.map(o => o.ch);
}

export function starsFor(steps, par) {
  if (steps <= par) return 3;
  if (steps <= par + 2) return 2;
  return 1;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dailyLevel(date = new Date()) {
  const key = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const rng = mulberry32(key);
  const lvl = DAILY_POOL[Math.floor(rng() * DAILY_POOL.length)];
  return { ...lvl, dailyKey: key };
}

export function endlessLevel(rng) {
  const lvl = DAILY_POOL[Math.floor(rng() * DAILY_POOL.length)];
  return { ...lvl };
}

export const MEDALS = [
  { id: 'first', name: 'First Shift', test: s => s.wins >= 1 },
  { id: 'par', name: 'Par Perfect', test: s => s.parWins >= 1 },
  { id: 'speed', name: 'Speed Shifter', test: s => s.fastWins >= 1 },
  { id: 'chain10', name: 'Chain Master', test: s => s.wins >= 10 },
  { id: 'streak5', name: 'On Fire ×5', test: s => s.bestStreak >= 5 },
  { id: 'daily', name: 'Daily Devotee', test: s => s.dailyWins >= 1 },
  { id: 'rare', name: 'Rare Letter', test: s => s.rareMoves >= 5 },
  { id: 'surge', name: 'Surge ×3', test: s => s.bestCombo >= 3 },
  { id: 'atlas', name: 'Atlas Complete', test: s => s.totalStars >= 54 },
];
