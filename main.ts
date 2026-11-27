// Turkey Run: The Great Gobble Escape — the hand-in program (Node 22, stdlib only).
// The game is this directory's game/ folder, plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network
// request). The program copies game/ and screenshots/ from beside this file to
// the output directory and writes dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || join(here, 'output');

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes).
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// Read-back self-check: the dossier just written must parse, use the
// makefun/dossier/v1 schema, hold 3-4 screenshots with the cover first,
// and list the game's own sources in its text.
const back = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
if (back.schema !== 'makefun/dossier/v1') throw new Error('dossier: bad schema ' + back.schema);
const images = back.images || [];
if (images.length < 3 || images.length > 4) throw new Error('dossier: expected 3-4 screenshots, got ' + images.length);
if (back.cover !== 0) throw new Error('dossier: cover must be image index 0, got ' + back.cover);
const names = images.map(i => i.name || '').filter(Boolean);
if (names.length && !names[0].startsWith('01-')) throw new Error('dossier: cover must be 01-title.png, got ' + names[0]);
if (!back.text || !back.text.includes('game/index.html')) throw new Error('dossier: text missing game/index.html');
if (!back.text.includes('game/src/engine.js')) throw new Error('dossier: text missing game/src/engine.js');
if (!back.text.includes('game/src/main.js')) throw new Error('dossier: text missing game/src/main.js');
console.log('dossier written:', join(out, 'dossier.json'), 'schema', back.schema + '; screenshots:', images.length + (names.length ? ' (' + names.join(', ') + ')' : ''));
