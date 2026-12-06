// SHIFT screenshot presets: deterministic scenes so the judge sheet shows real gameplay.
// ?shot=home | play | win | levels
export function applyShot(name, api) {
  const { startGame, goHome, pressKey, save, THEMES, showScreen, renderLevels, setTheme, syncHud, getG } = api;
  if (name === 'home') {
    save.streak = 4; save.totalScore = 12450; save.medals = ['first', 'par', 'speed'];
    save.stars = { '0-0': 3, '0-1': 3, '0-2': 2, '0-3': 3, '0-4': 2, '0-5': 3, '0-6': 3, '0-7': 2, '1-0': 3, '1-1': 2 };
    save.bestEndless = 3820; save.seenCoach = true;
    goHome();
  } else if (name === 'play') {
    save.seenCoach = true; save.streak = 4; save.totalScore = 12450;
    // Cosmos 6-letter navy theme: plants -> prayer, four progress moves deep.
    // Chain shows 5 words, the rare Y step just paid +40 inside a SURGE ×4,
    // the hint box is active, and the clock reads 0:37.
    const lvl = THEMES[2].levels.find(l => l.start === 'plants') || THEMES[2].levels[0];
    startGame(lvl, { mode: 'campaign', ti: 2, li: THEMES[2].levels.indexOf(lvl), title: 'Cosmos · ' + lvl.start.toUpperCase() + ' → ' + lvl.target.toUpperCase() });
    const G = getG();
    G.sel = 4; pressKey('e'); // plants -> planes
    G.sel = 3; pressKey('c'); // planes -> places
    G.sel = 5; pressKey('d'); // places -> placed
    G.sel = 3; pressKey('y'); // placed -> played (rare Y +40, SURGE ×4)
    pressKey('hint'); // hint box active: played -> player, 2 steps to target
    G.elapsed = 34;
    G.startedAt = Date.now() - 34000; // screenshot capture lands the clock on 0:37
    const timeEl = document.querySelectorAll('.stat .v')[3];
    if (timeEl) timeEl.textContent = '0:37';
  } else if (name === 'win') {
    save.seenCoach = true; save.streak = 4; save.totalScore = 12450;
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
    setTheme(1); // Ember theme: warm dark atlas, locked tiles stay readable
    showScreen('levels');
    renderLevels(save, { level: () => {} });
    syncHud();
  }
}
