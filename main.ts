// Hands Whitewake in: copies the static game and its screenshots to the output directory, then writes dossier.json.
// Try it here with:  MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repository = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const limits: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) cpSync(join(repository, folder), join(output, folder), { recursive: true });
writeFileSync(join(output, 'dossier.json'), buildDossier(output, limits));
