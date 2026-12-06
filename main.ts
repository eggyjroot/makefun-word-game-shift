// SHIFT — One Letter Away: entrypoint that stages the game for judging.
// It copies game/ and screenshots/ into the output directory, then asks the
// vendored make.fun dossier builder to write dossier.json (the summary the
// judge reads: cover, the four frames, and a source outline). Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game itself with `node serve.ts` (http://localhost:8080).
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror reference/gate.json: text_max_bytes shapes the dossier bytes;
// the rest refuse anything the scorer would refuse anyway (screenshot count
// and size, game/ file count, total size, and path length).
const CAPS: DossierCaps = {
  game_path_max_bytes: 1000,
  game_max_bytes: 50331648,
  game_max_files: 993,
  screenshots: { max_bytes: 262144, max: 4 },
  text_max_bytes: 163840,
};

function stageDirectory(name: string): void {
  const from = join(ROOT_DIR, name);
  if (!existsSync(from)) return;
  cpSync(from, join(OUTPUT_DIR, name), { recursive: true });
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function refusalSummary(err: Error): string {
  const notes: string[] = [`SHIFT dossier refused: ${err.message}`];
  const shotsDir = join(OUTPUT_DIR, 'screenshots');
  if (existsSync(shotsDir)) {
    for (const name of readdirSync(shotsDir).sort()) {
      notes.push(`  screenshots/${name}: ${statSync(join(shotsDir, name)).size} bytes (cap ${CAPS.screenshots?.max_bytes})`);
    }
  }
  const gameDir = join(OUTPUT_DIR, 'game');
  if (existsSync(gameDir)) notes.push(`  game/: ${countFiles(gameDir)} files (cap ${CAPS.game_max_files})`);
  notes.push('Fix the item over its cap, then run main.ts again locally to re-check.');
  return notes.join('\n');
}

mkdirSync(OUTPUT_DIR, { recursive: true });
stageDirectory('game');
stageDirectory('screenshots');

try {
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), buildDossier(OUTPUT_DIR, CAPS));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalSummary(err));
  process.exitCode = 1;
}
