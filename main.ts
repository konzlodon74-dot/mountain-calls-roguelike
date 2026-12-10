// When the Mountain Calls: entrypoint. Copies the playable game and the
// screenshot set to the output directory, then writes dossier.json using
// the vendored make.fun helper with this bounty's caps.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const here = import.meta.dirname;
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
for (const dir of ['game', 'screenshots']) {
  cpSync(join(here, dir), join(out, dir), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = await buildDossier(out, caps);
  if (dossier !== undefined) {
    const text = typeof dossier === 'string' ? dossier
      : dossier instanceof Uint8Array ? Buffer.from(dossier).toString('utf8')
      : JSON.stringify(dossier, null, 2);
    writeFileSync(join(out, 'dossier.json'), text.endsWith('\n') ? text : text + '\n');
  }
} catch (err) {
  console.error('dossier failed:', err instanceof Error ? err.message : err);
  process.exitCode = 1;
  throw err;
}
console.log('mountain-calls entry written to', out);
