// JAGOAN JERUJI — config.js
// Satu-satunya tempat angka-angka permainan tinggal: ukuran arena, fisika,
// skor, dan tabel eskalasi per wave. Semua modul lain membaca dari sini.
export const FIELD = {
  width: 960,
  height: 540,
  groundY: 470,
};

export const STEP = 1 / 60;
export const WAVE_LEN = 20;

export const ROOSTER = {
  width: 62,
  height: 56,
  speed: 430,
  jumpVelocity: -790,
  gravity: 2150,
};

export const FOX = {
  width: 72,
  height: 44,
  baseSpeed: 95,
  speedPerWave: 9,
  shadowSpeed: 135,
  jumpVelocity: -520,
  gravity: 1850,
};

export const EGG = {
  width: 30,
  height: 38,
  baseFall: 145,
  fallPerWave: 12,
  diamondFall: 250, // ~2 detik dari langit ke tanah: cepat, tapi masih bisa dikejar
  crackSeconds: 1.0,
};

export const POINTS = {
  gold: 25,
  diamond: 50,
  nearMiss: 25,
  cleanWavePerWave: 100,
};

export const LIVES_START = 3;
export const INVULNERABLE_SECONDS = 1.5;

// Berapa rubah yang menjaga kandang di tiap wave, dan jenis apa yang muncul.
export function foxPlanForWave(wave) {
  if (wave <= 3) return { count: 1, jumpers: 0, shadows: 0 };
  if (wave <= 6) return { count: 2, jumpers: 0, shadows: 0 };
  if (wave <= 9) return { count: 3, jumpers: 1, shadows: 0 };
  return { count: 4, jumpers: 1, shadows: 1 };
}

// Peluang telur berikutnya adalah telur berlian (jatuh cepat, nilai ganda).
export function diamondChanceForWave(wave) {
  if (wave < 4) return 0;
  if (wave < 7) return 0.16;
  return 0.24;
}

// Jeda antar telur jatuh: makin deras tiap wave.
export function eggIntervalForWave(wave) {
  return Math.max(0.55, 1.5 - wave * 0.09);
}

// RNG deterministik (mulberry32) supaya staging screenshot bisa diulang
// dengan seed yang sama dan selalu memberi frame yang sama.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? value : value;
}
