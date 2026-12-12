// Emberbound — entry hand-in program.
//
// What this does, in order:
//   1. Copies the playable game (the static site under `game/`, sitting
//      next to this file) into the output directory.
//   2. Copies `screenshots/` across as well, when that folder is present.
//   3. Builds the submission dossier for whatever landed in the output
//      directory and stores it there as `dossier.json`.
//
// The output directory comes from the MAKEFUN_OUTPUT_DIR environment
// variable, falling back to /output when the variable is not set.
//
// To try it locally:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Everything here is local file work using only the Node standard
// library; nothing reaches out over the network, and the game itself
// is plain static files under `game/`.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Size and count limits the dossier builder must enforce.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  const entryDir = dirname(fileURLToPath(import.meta.url));
  const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  mkdirSync(destination, { recursive: true });

  // The game always ships; screenshots are included only if captured.
  cpSync(join(entryDir, 'game'), join(destination, 'game'), {
    recursive: true,
  });
  const shotsSource = join(entryDir, 'screenshots');
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(destination, 'screenshots'), {
      recursive: true,
    });
  }

  try {
    const dossier = buildDossier(destination, limits);
    writeFileSync(join(destination, 'dossier.json'), dossier);
    console.log(
      `Emberbound hand-in complete: dossier.json (${dossier.length} bytes) ` +
        `written to ${destination}`,
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(
        `Emberbound hand-in failed; no dossier was written: ${err.message}`,
      );
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

handIn();
