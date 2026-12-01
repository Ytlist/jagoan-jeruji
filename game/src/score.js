// JAGOAN JERUJI — score.js
// Skor, kombo, pengali, nyawa, dan bonus wave. Satu-satunya modul yang
// boleh mengubah angka-angka di HUD; modul lain memanggil metodenya.
import { LIVES_START, POINTS } from './config.js';

export class ScoreKeeper {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = LIVES_START;
    this.combo = 0;
    this.bestCombo = 0;
    this.eggsCaught = 0;
    this.diamondsCaught = 0;
    this.nearMisses = 0;
    this.wave = 1;
    this.waveLostLife = false;
    this.totalWavesCleared = 0;
  }

  // Pengali dari kombo tangkapan beruntun: x2, x3, lalu x5.
  multiplier() {
    return ScoreKeeper.multiplierFor(this.combo);
  }

  // Pengali terbaik yang pernah dicapai (untuk layar game over).
  bestMultiplier() {
    return ScoreKeeper.multiplierFor(this.bestCombo);
  }

  static multiplierFor(combo) {
    if (combo >= 7) return 5;
    if (combo >= 4) return 3;
    if (combo >= 2) return 2;
    return 1;
  }

  // Tangkapan udara: satu-satunya cara telur memberi poin.
  catchEgg(kind) {
    this.combo += 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const base = kind === 'diamond' ? POINTS.diamond : POINTS.gold;
    const gained = base * this.multiplier();
    this.score += gained;
    this.eggsCaught += 1;
    if (kind === 'diamond') this.diamondsCaught += 1;
    return gained;
  }

  // Telur pecah di tanah atau rubah menyentuh: kombo putus.
  breakCombo() {
    this.combo = 0;
  }

  // Rubah lewat dalam jarak satu badan tanpa menyentuh: hadiah keberanian.
  awardNearMiss() {
    this.nearMisses += 1;
    this.score += POINTS.nearMiss;
    return POINTS.nearMiss;
  }

  loseLife() {
    this.lives -= 1;
    this.waveLostLife = true;
    this.breakCombo();
    return this.lives;
  }

  // Wave selesai tanpa kehilangan nyawa: bonus bersih.
  cleanWaveBonus() {
    if (this.waveLostLife) return 0;
    const bonus = POINTS.cleanWavePerWave * this.wave;
    this.score += bonus;
    this.totalWavesCleared += 1;
    return bonus;
  }

  nextWave() {
    this.wave += 1;
    this.waveLostLife = false;
  }
}
