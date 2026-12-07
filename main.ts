// main.ts — The Clockwork Lighthouse, hand-in program (Node 22, stdlib only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the kit's vendored
// make.fun library, so the sealed scorer and the judge can read the entry.
//
// The program runs twice and both runs must write the same bytes: the
// copy is a plain file copy and the dossier is built from the files
// themselves, so nothing here depends on the clock or on chance.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed: in the grader /output
// is a mount whose parent is read-only, so deleting it would throw.
// Only its contents are cleared.

import {
  closeSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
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

// The scorer's caps for this bounty (see RULES.txt, "The gate").
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

clearContents(outDir);
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(reportAllRefusals(outDir, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: every reason buildDossier would refuse, listed ----
//
// buildDossier stops at the first refusal it meets, so a local run that
// only prints its message hides the rest. This walk re-checks the same
// caps over the same trees and lists every breach, so one local run
// names everything to fix. It reads directory listings and each
// screenshot's first 8 bytes only.

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function checkGameTree(out: string, caps: DossierCaps, found: string[]): void {
  const gameDir = join(out, 'game');
  const maxFiles = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it holds the static game, index.html at its root)');
    return;
  }
  let entries = 0;
  let totalBytes = 0;
  const biggest: { path: string; bytes: number }[] = [];
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? gameDir : join(gameDir, rel);
    const shown = rel === '' ? 'game/' : `game/${rel}/`;
    for (const e of readDir(dir, shown, found)) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > maxPath) {
        found.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(maxPath)})`);
      }
      entries++;
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) {
        stack.push(path);
      } else if (st.isFile()) {
        totalBytes += st.size;
        biggest.push({ path, bytes: st.size });
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  if (entries > maxFiles) {
    found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxFiles)})`);
  }
  if (totalBytes > maxBytes) {
    const large = biggest.sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `game/${f.path} (${fmt(f.bytes)} bytes)`);
    found.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxBytes)}); the largest: ${large.join(', ')}`);
  }
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) {
    found.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
  } else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    found.push(`dossier cap: game/index.html is ${fmt(lstatSync(indexPath).size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }
}

function checkShots(out: string, caps: DossierCaps, found: string[]): void {
  const shotsDir = join(out, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const shots = readDir(shotsDir, 'screenshots/', found)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) {
    found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const bytes = lstatSync(path).size;
    if (bytes > maxShotBytes) {
      found.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(maxShotBytes)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}

/** Every refusal, one line each, then buildDossier's own words. */
function reportAllRefusals(out: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  try {
    checkGameTree(out, caps, found);
    checkShots(out, caps, found);
  } catch {
    // A file that went away mid-walk: buildDossier's own words still follow.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
