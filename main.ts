// NEON VOID — hand-in program for the best-arcade-game bounty (Node 22,
// standard library only). It copies this repository's game/ and screenshots/
// beside it into /output and writes /output/dossier.json, the summary the
// judge reads, using the kit's vendored dossier library. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice and both runs must write the same bytes.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the deliverable first, then build the dossier from the copy, so the
// dossier always describes exactly what was handed in.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier's size; the rest
// refuse an entry the scorer would refuse anyway (too many or too large
// screenshots, too many game files, a path that is too long).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  // One line of proof the run worked: the dossier's size, so a second run
  // can be compared byte for byte by eye before submitting.
  console.log(`NEON VOID handed in: dossier.json ${statSync(join(outDir, 'dossier.json')).size} bytes in ${outDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(reportAllRefusals(outDir, caps, err));
  process.exitCode = 1;
}

// ---- refusal reporting (my own walk of the output tree) ----

const fmt = (v: number): string => v.toLocaleString('en-US');

function isDir(path: string): boolean {
  try { return lstatSync(path).isDirectory(); } catch { return false; }
}

function readDir(path: string, shown: string, problems: string[]): Array<{ name: string; isFile: () => boolean; isDirectory: () => boolean }> {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

// Walk game/ and screenshots/ the way buildDossier does and collect every
// cap or shape problem, so one failed run reports them all instead of
// stopping at the first.
function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory (it holds the static game files, index.html at its root)');
  } else {
    const seen: string[] = [];
    let entries = 0;
    let totalBytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const abs = rel === '' ? gameDir : join(gameDir, rel);
      for (const e of readDir(abs, `game/${rel}`, problems)) {
        const relPath = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(relPath) > caps.game_path_max_bytes) {
          problems.push(`dossier cap: game/${relPath} is a path of ${fmt(Buffer.byteLength(relPath))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
        }
        entries++;
        const st = lstatSync(join(gameDir, relPath));
        if (st.isDirectory()) { seen.push(relPath); stack.push(relPath); }
        else if (st.isFile()) {
          totalBytes += st.size;
          if (relPath === 'index.html' && st.size > INDEX_HTML_MAX_BYTES) {
            problems.push(`dossier cap: game/index.html is ${fmt(st.size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
          }
        } else {
          problems.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    if (entries > caps.game_max_files) problems.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files)})`);
    if (totalBytes > caps.game_max_bytes) problems.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes)})`);
    if (!seen.includes('index.html') && !existsSync(join(gameDir, 'index.html'))) {
      problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readDir(shotsDir, 'screenshots/', problems)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const shotPath = join(shotsDir, name);
      if (lstatSync(shotPath).size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(shotPath).size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

function reportAllRefusals(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try { found = collectRefusals(dir, caps); } catch { /* fall through to the library's words */ }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
