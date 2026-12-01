// JAGOAN JERUJI — main.ts (Node 22, standard library saja)
// Program entri: menyalin game/ dan screenshots/ dari repo ini ke /output
// lalu menulis /output/dossier.json dengan buildDossier dari
// vendor/makefun-game.ts. Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync,
  readdirSync, readSync, writeFileSync,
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

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Cap gate (reference/gate.json): hanya text_max_bytes yang membentuk byte
// dossier; yang lain menolak entri yang akan ditolak scorer (lebih dari 4
// screenshot atau satu di atas 256 KiB; lebih dari 993 entri di game/ atau
// 48 MiB file game, atau path di bawah game/ di atas 1000 byte).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier berhenti di penolakan pertama; cetak semuanya, lalu keluar 1.
  // Grader menyembunyikan output run, jadi jalankan lokal (di atas) untuk membacanya.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- laporan penolakan dossier ----
// Setiap alasan buildDossier menolak `dir`, satu baris masing-masing:
// cap (`dossier cap:`) dengan path yang melanggar dan ukurannya, atau aturan
// lain yang dilanggar file (`dossier:`). Membaca hanya daftar direktori dan
// 8 byte pertama tiap screenshot.

function walkTree(root: string, problems: string[], counts: { entries: number; bytes: number }): void {
  const queue: string[] = [''];
  while (queue.length > 0) {
    const rel = queue.pop()!;
    let items;
    try {
      items = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      problems.push(`dossier: game/${rel === '' ? '' : `${rel}/`} tidak bisa dibaca`);
      continue;
    }
    for (const item of items) {
      const path = rel === '' ? item.name : `${rel}/${item.name}`;
      counts.entries += 1;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        problems.push(`dossier cap: game/${path} adalah path ${Buffer.byteLength(path)} byte (maks ${GAME_PATH_MAX_BYTES})`);
      }
      const full = join(root, path);
      const st = lstatSync(full);
      if (st.isDirectory()) queue.push(path);
      else if (st.isFile()) counts.bytes += st.size;
      else problems.push(`dossier: game/${path} adalah symlink atau file khusus (game/ hanya berisi file dan direktori biasa)`);
    }
  }
}

function checkShots(dir: string, caps: DossierCaps, problems: string[]): void {
  const shotsDir = join(dir, 'screenshots');
  const maxShots = caps.screenshots?.max ?? DOSSIER_MAX_IMAGES;
  const maxShotBytes = caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
  let entries;
  try {
    entries = readdirSync(shotsDir, { withFileTypes: true });
  } catch {
    problems.push('dossier: screenshots/ hilang atau bukan direktori (berisi screenshot PNG/JPEG, yang pertama menurut nama adalah cover)');
    return;
  }
  const shots = entries.filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  if (shots.length === 0) problems.push('dossier: screenshots/ tidak berisi gambar (yang pertama menurut nama adalah cover)');
  if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ berisi ${shots.length} file (maks ${maxShots})`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name}: nama hanya huruf, angka dan . _ -, 1 sampai 128 karakter, tidak diawali . atau -`);
    }
    if (lstatSync(path).size > maxShotBytes) {
      problems.push(`dossier cap: screenshots/${name} berukuran ${lstatSync(path).size.toLocaleString('en-US')} byte (maks ${maxShotBytes.toLocaleString('en-US')})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`dossier: screenshots/${name} bukan PNG maupun JPEG`);
  }
}

function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const counts = { entries: 0, bytes: 0 };
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) {
    problems.push('dossier: game/ hilang (direktori file statis, index.html di root-nya)');
  } else {
    walkTree(gameDir, problems, counts);
    if (counts.entries > (caps.game_max_files ?? Infinity)) {
      problems.push(`dossier cap: game/ berisi ${counts.entries.toLocaleString('en-US')} entri (maks ${(caps.game_max_files ?? 0).toLocaleString('en-US')})`);
    }
    if (counts.bytes > (caps.game_max_bytes ?? Infinity)) {
      problems.push(`dossier cap: file game/ berjumlah ${counts.bytes.toLocaleString('en-US')} byte (maks ${(caps.game_max_bytes ?? 0).toLocaleString('en-US')})`);
    }
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) problems.push('dossier: game/index.html hilang (halaman yang dibuka browser, di root game/)');
    else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html berukuran ${lstatSync(indexPath).size.toLocaleString('en-US')} byte (maks ${INDEX_HTML_MAX_BYTES.toLocaleString('en-US')})`);
    }
  }
  checkShots(dir, caps, problems);
  return problems;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, caps);
  } catch {
    // File hilang di tengah jalan: kata-kata buildDossier di bawah tetap ada.
  }
  if (found.length === 0) return `main.ts: dossier.json tidak ditulis: ${err.message}`;
  return [
    `main.ts: dossier.json tidak ditulis: buildDossier menolak entri ini (${found.length} alasan):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier berhenti di yang pertama ditemuinya: ${err.message})`,
  ].join('\n');
}
