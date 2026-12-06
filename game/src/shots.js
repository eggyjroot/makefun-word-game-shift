// SHIFT screenshot presets: deterministic scenes so the judge sheet shows real gameplay.
// ?shot=home | play | win | levels
export function applyShot(name, api) {
  const { startGame, goHome, pressKey, save, THEMES, showScreen, renderLevels, syncHud, getG } = api;
  if (name === 'home') {
    save.streak = 4; save.totalScore = 12450; save.medals = ['first', 'par', 'speed'];
    save.stars = { '0-0': 3, '0-1': 3, '0-2': 2, '0-3': 3, '0-4': 2, '0-5': 3, '0-6': 3, '0-7': 2, '1-0': 3, '1-1': 2 };
    save.bestEndless = 3820; save.seenCoach = true;
    goHome();
  } else if (name === 'play') {
    save.seenCoach = true; save.streak = 4; save.totalScore = 12450;
    // Meadow level: snow -> chip, play two good moves to show chain + feedback
    const lvl = THEMES[0].levels.find(l => l.start === 'snow') || THEMES[0].levels[0];
    startGame(lvl, { mode: 'campaign', ti: 0, li: THEMES[0].levels.indexOf(lvl), title: 'Meadow · ' + lvl.start.toUpperCase() + ' → ' + lvl.target.toUpperCase() });
    const G = getG();
    // snow -> show -> shop (two steps toward chip)
    G.sel = 1; pressKey('h');
    G.sel = 3; pressKey('p');
    G.sel = 0;
    G.feedback = 'Nice — SHOP (+100). 2 to go! Rare letters pay +40.';
    // redraw with final feedback
    pressKey(G.current[0]); // no-op same letter refresh path keeps state; then fix text
    G.feedback = 'Nice — SHOP (+100). 2 to go! Rare letters pay +40.';
    G.feedbackKind = 'good';
    document.getElementById('feedback').textContent = G.feedback;
    document.getElementById('feedback').className = 'good';
  } else if (name === 'win') {
    save.seenCoach = true;
    const lvl = THEMES[0].levels.find(l => l.start === 'snow') || THEMES[0].levels[0];
    startGame(lvl, { mode: 'campaign', ti: 0, li: THEMES[0].levels.indexOf(lvl), title: 'Meadow' });
    const G = getG();
    G.sel = 1; pressKey('h');
    G.sel = 3; pressKey('p');
    G.sel = 1; pressKey('h'); // shop -> ship? s h o p -> change pos1 h->h same; use pos2 o->i
    G.sel = 2; pressKey('i'); // ship
    G.sel = 0; pressKey('c'); // chip = target -> win
  } else if (name === 'levels') {
    save.stars = { '0-0': 3, '0-1': 3, '0-2': 2, '0-3': 3, '0-4': 3, '0-5': 2, '0-6': 3, '0-7': 3, '0-8': 2, '0-9': 3, '0-10': 2, '0-11': 3, '1-0': 3, '1-1': 2, '1-2': 3, '1-3': 2, '1-4': 3 };
    save.streak = 5; save.totalScore = 28400;
    showScreen('levels');
    renderLevels(save, { level: () => {} });
    syncHud();
  }
}
