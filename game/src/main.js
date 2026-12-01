// JAGOAN JERUJI — main.js
// Loop game, state (title / play / over), input keyboard, spawning,
// tabrakan, dan HUD. Satu-satunya file yang menggabungkan semua modul.
import {
  FIELD, STEP, WAVE_LEN, EGG, FOX, POINTS, INVULNERABLE_SECONDS,
  eggIntervalForWave, diamondChanceForWave, foxPlanForWave,
  mulberry32, clamp,
} from './config.js';
import { Rooster } from './rooster.js';
import { Fox } from './fox.js';
import { Egg } from './egg.js';
import { ScoreKeeper } from './score.js';
import { Particles } from './particles.js';
import { AudioEngine } from './audio.js';
import { stageShot } from './capture.js';

const OVERLAY_FADE = 0.72;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rooster = new Rooster();
    this.score = new ScoreKeeper();
    this.particles = new Particles();
    this.audio = new AudioEngine();
    this.state = 'title';
    this.time = 0;
    this.elapsed = 0;
    this.waveTime = 0;
    this.eggTimer = 1.0;
    this.foxTimer = 0.5;
    this.invulnerable = 0;
    this.eggs = [];
    this.foxes = [];
    this.rng = mulberry32(1);
    this.keys = {};
    this.finalScore = 0;
    this.finalWave = 1;
    this.bestScore = 0;
    this.nearestFox = null;
    this.stars = [];
    for (let i = 0; i < 70; i += 1) {
      this.stars.push({ x: Math.random() * FIELD.width, y: Math.random() * 220, r: Math.random() * 1.6 + 0.4, tw: Math.random() * 6 });
    }
  }

  reset(seed) {
    this.rng = mulberry32(seed || 1);
    this.rooster.reset();
    this.score.reset();
    this.particles.reset();
    this.state = 'title';
    this.time = 0;
    this.elapsed = 0;
    this.waveTime = 0;
    this.eggTimer = 1.2;
    this.foxTimer = 0.8;
    this.invulnerable = 0;
    this.eggs = [];
    this.foxes = [];
    this.finalScore = 0;
    this.finalWave = 1;
    this.nearestFox = null;
  }

  beginPlay() {
    this.reset(1 + Math.floor(Math.random() * 100000));
    this.state = 'play';
    this.audio.ensure();
  }

  restart() {
    this.beginPlay();
  }

  // --- staging helpers (dipakai capture.js) ---
  setWave(wave) {
    this.score.wave = wave;
    this.elapsed = (wave - 1) * WAVE_LEN;
    this.waveTime = 0;
  }

  forceLives(n) {
    this.score.lives = n;
  }

  forceCombo(n) {
    this.score.combo = n;
    if (n > this.score.bestCombo) this.score.bestCombo = n;
  }

  spawnEgg(kind) {
    const wave = this.score.wave;
    const isDiamond = kind ? kind === 'diamond' : this.rng() < diamondChanceForWave(wave);
    const fall = isDiamond
      ? EGG.diamondFall + wave * 4
      : EGG.baseFall + wave * EGG.fallPerWave;
    const x = 40 + this.rng() * (FIELD.width - 80);
    const egg = new Egg(x, isDiamond ? 'diamond' : 'gold', fall, this.rng);
    this.eggs.push(egg);
    return egg;
  }

  spawnFox(kind, side) {
    const wave = this.score.wave;
    const plan = foxPlanForWave(wave);
    const jumpers = this.foxes.filter((f) => f.kind === 'jumper').length;
    const shadows = this.foxes.filter((f) => f.kind === 'shadow').length;
    let want = kind;
    if (!want) {
      if (plan.shadows > shadows && wave >= 10) want = 'shadow';
      else if (plan.jumpers > jumpers && wave >= 7) want = 'jumper';
      else want = 'walker';
    }
    const speed = want === 'shadow'
      ? FOX.shadowSpeed + wave * FOX.speedPerWave
      : FOX.baseSpeed + wave * FOX.speedPerWave;
    const foxSide = side !== undefined ? side : (this.rng() < 0.5 ? -1 : 1);
    const fox = new Fox(want, foxSide, speed, this.rng);
    this.foxes.push(fox);
    return fox;
  }

  // --- satu langkah tetap (1/60 dtk) ---
  step(dt, input) {
    this.time += dt;
    if (this.state !== 'play') return;
    this.elapsed += dt;
    this.waveTime += dt;
    if (this.invulnerable > 0) this.invulnerable -= dt;

    // Eskalasi wave.
    if (this.waveTime >= WAVE_LEN) {
      this.waveTime -= WAVE_LEN;
      const bonus = this.score.cleanWaveBonus();
      if (bonus > 0) {
        this.particles.floatLabel(FIELD.width / 2, 120, `WAVE BERSIH +${bonus}`, '#FFD700', 30);
        this.audio.waveSound();
      }
      this.score.nextWave();
      if (this.score.wave > 1) this.audio.waveSound();
    }

    // Gerak Jago.
    const move = input ? input.move : 0;
    this.rooster.move(move, dt);
    if (input && input.jump && this.rooster.jump()) this.audio.jumpSound();
    this.rooster.update(dt);

    // Telur jatuh.
    this.eggTimer -= dt;
    if (this.eggTimer <= 0) {
      this.spawnEgg();
      this.eggTimer = eggIntervalForWave(this.score.wave) * (0.8 + this.rng() * 0.4);
    }
    for (const egg of this.eggs) egg.update(dt, this.time);
    this.eggs = this.eggs.filter((e) => e.alive);

    // Rubah masuk menjaga jumlah per wave.
    const plan = foxPlanForWave(this.score.wave);
    this.foxTimer -= dt;
    if (this.foxes.length < plan.count && this.foxTimer <= 0) {
      this.spawnFox();
      this.foxTimer = 1.6 + this.rng() * 1.2;
    }
    for (const fox of this.foxes) fox.update(dt, this.rng);
    this.foxes = this.foxes.filter((f) => f.alive);

    this.checkEggCatches();
    this.checkFoxes();
    this.particles.update(dt);
  }

  checkEggCatches() {
    const r = this.rooster;
    for (const egg of this.eggs) {
      if (!egg.alive) continue;
      if (egg.justCracked) {
        // Baru saja pecah di tanah: kombo putus, 0 poin.
        egg.justCracked = false;
        this.score.breakCombo();
        this.particles.floatLabel(egg.centreX, FIELD.groundY - 34, 'PEC!AH', '#FF8A80', 20);
      }
      if (egg.state !== 'falling') continue;
      const overlap = egg.x < r.x + r.width - 6 && egg.x + egg.width > r.x + 6
        && egg.y < r.y + r.height - 4 && egg.y + egg.height > r.y + 4;
      if (!overlap) continue;
      egg.alive = false;
      const gained = this.score.catchEgg(egg.kind);
      const color = egg.kind === 'diamond' ? '#B8ECFF' : '#FFD700';
      this.particles.burst(egg.centreX, egg.centreY, color, egg.kind === 'diamond' ? 18 : 12);
      this.particles.floatLabel(egg.centreX, egg.centreY - 24, `+${gained}`, color, 28);
      if (this.score.combo >= 2) {
        this.particles.floatLabel(r.centreX, r.y - 26, `KOMBO x${this.score.multiplier()}`, '#FFD700', 22);
      }
      if (egg.kind === 'diamond') this.audio.diamondSound();
      else this.audio.catchSound(this.score.combo);
    }
    this.eggs = this.eggs.filter((e) => e.alive);
  }

  checkFoxes() {
    const r = this.rooster;
    let nearest = null;
    let nearestDist = Infinity;
    for (const fox of this.foxes) {
      const dx = fox.centreX - r.centreX;
      const adx = Math.abs(dx);
      if (adx < nearestDist) {
        nearestDist = adx;
        nearest = fox;
      }
      if (adx < 220 && adx < fox.minDist) fox.minDist = adx;
      // Rubah melewati Jago: bila jarak terdekat < satu badan dan tak
      // tersentuh, itu near-miss — hadiah keberanian +25.
      if (!fox.nearMissGiven && fox.prevDx !== 0 && Math.sign(dx) !== Math.sign(fox.prevDx)) {
        if (fox.minDist < 95) {
          fox.nearMissGiven = true;
          this.score.awardNearMiss();
          this.particles.floatLabel(r.centreX, r.y - 52, 'HAMPIR KENA! +25', '#7CFC9A', 24);
          this.particles.dangerRing(fox.centreX, fox.y + fox.height / 2);
          this.audio.nearMissSound();
        }
      }
      fox.prevDx = dx;
      if (adx > 280) fox.minDist = Infinity;

      // Sentuhan rubah: hanya bila kaki Jago masih sejajar rubah
      // (melompati rubah = selamat). Hitbox dibuat pemaaf: ekor dan moncong
      // tidak dihitung, dan Jago harus cukup rendah untuk tersentuh.
      // Sekali kena: -1 nyawa, kombo reset.
      const overlap = fox.x + 12 < r.x + r.width - 10 && fox.x + fox.width - 12 > r.x + 10
        && fox.y < r.y + r.height - 4 && fox.y + fox.height > r.y + 6;
      const lowEnough = r.bottom > fox.y + 18;
      if (overlap && lowEnough && this.invulnerable <= 0) {
        this.score.loseLife();
        this.invulnerable = INVULNERABLE_SECONDS;
        this.particles.kick(9);
        this.particles.dangerRing(r.centreX, r.y + r.height / 2);
        this.particles.floatLabel(r.centreX, r.y - 30, 'KENA RUBAH!', '#FF2E3E', 26);
        this.audio.hurtSound();
        if (this.score.lives <= 0) {
          this.finalScore = this.score.score;
          this.finalWave = this.score.wave;
          if (this.finalScore > this.bestScore) this.bestScore = this.finalScore;
          this.state = 'over';
          this.audio.gameOverSound();
        }
      }
    }
    this.nearestFox = nearest;
  }

  // Animasi latar layar title: telur jatuh pelan, Jago diam di tengah.
  ambientStep(dt) {
    this.time += dt;
    this.eggTimer -= dt;
    if (this.eggTimer <= 0) {
      this.spawnEgg('gold');
      this.eggTimer = 1.1;
    }
    for (const egg of this.eggs) egg.update(dt, this.time);
    this.eggs = this.eggs.filter((e) => e.alive);
    this.particles.update(dt);
  }

  // --- input ---
  attachInput() {
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      this.audio.ensure();
      this.keys[event.code] = true;
      if (event.code === 'Enter' && (this.state === 'title' || this.state === 'over')) {
        this.beginPlay();
      }
      if (event.code === 'KeyR' && (this.state === 'over' || this.state === 'play')) {
        this.beginPlay();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys[event.code] = false;
    });
  }

  liveInput() {
    let move = 0;
    if (this.keys.ArrowLeft || this.keys.KeyA) move -= 1;
    if (this.keys.ArrowRight || this.keys.KeyD) move += 1;
    const jump = !!(this.keys.Space || this.keys.ArrowUp || this.keys.KeyW);
    return { move, jump };
  }

  runLive() {
    this.attachInput();
    let last = performance.now();
    let acc = 0;
    const frame = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 8) {
        if (this.state === 'play') this.step(STEP, this.liveInput());
        else if (this.state === 'title') this.ambientStep(STEP);
        else this.step(STEP, { move: 0, jump: false });
        acc -= STEP;
        guard += 1;
      }
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // --- gambar ---
  drawBackground(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#1B1035');
    grad.addColorStop(0.55, '#2C1650');
    grad.addColorStop(1, '#3B1F5E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Bintang.
    for (const s of this.stars) {
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(this.time * 0.7 + s.tw));
      ctx.fillStyle = '#FFF6C9';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Bulan senja — di tengah-kanan, jauh dari teks WAVE di pojok.
    ctx.fillStyle = '#FFE9A8';
    ctx.beginPath();
    ctx.arc(700, 64, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2C94C';
    ctx.beginPath();
    ctx.arc(690, 56, 6, 0, Math.PI * 2);
    ctx.arc(712, 72, 4, 0, Math.PI * 2);
    ctx.fill();
    // Siluet atap kandang + pagar jeruji.
    ctx.fillStyle = '#150A2B';
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(0, 420);
    ctx.lineTo(120, 380);
    ctx.lineTo(240, 420);
    ctx.lineTo(240, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(0, 430, 240, 8);
    for (let x = 12; x < 240; x += 22) ctx.fillRect(x, 396, 5, 74);
    // Jerami.
    ctx.fillStyle = '#8A6D1B';
    ctx.beginPath();
    ctx.ellipse(880, 452, 52, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5C4712';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Tanah.
    ctx.fillStyle = '#241536';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = '#3A2A52';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    ctx.fillStyle = '#4A3568';
    for (let x = 20; x < FIELD.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 6);
      ctx.lineTo(x + 5, FIELD.groundY - 4);
      ctx.lineTo(x + 10, FIELD.groundY + 6);
      ctx.fill();
    }
  }

  drawHeart(ctx, x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.15, 1.15);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, -2, -8, -11, 0, -5);
    ctx.bezierCurveTo(8, -11, 11, -2, 0, 8);
    ctx.closePath();
    if (filled) {
      ctx.fillStyle = '#E63946';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHUD(ctx) {
    // Nyawa: 3 hati kiri atas.
    for (let i = 0; i < 3; i += 1) {
      this.drawHeart(ctx, 34 + i * 34, 34, i < this.score.lives);
    }
    // Skor besar tengah atas + pengali di sampingnya.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('SKOR', FIELD.width / 2, 22);
    ctx.font = 'bold 46px sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#1B1035';
    ctx.strokeText(String(this.score.score), FIELD.width / 2, 52);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(this.score.score), FIELD.width / 2, 52);
    const mult = this.score.multiplier();
    if (mult > 1) {
      ctx.font = 'bold 26px sans-serif';
      ctx.fillStyle = '#FFD700';
      ctx.textAlign = 'left';
      ctx.strokeText(`x${mult}`, FIELD.width / 2 + 78, 52);
      ctx.fillText(`x${mult}`, FIELD.width / 2 + 78, 52);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#FFD700';
      ctx.textAlign = 'center';
      ctx.fillText(`KOMBO x${mult}`, FIELD.width / 2, 88);
    }
    // Wave kanan atas.
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#1B1035';
    ctx.strokeText(`WAVE ${this.score.wave}`, FIELD.width - 24, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`WAVE ${this.score.wave}`, FIELD.width - 24, 40);
    // Aturan satu kalimat, kecil di bawah — pengingat cara main.
    if (this.state === 'play') {
      ctx.textAlign = 'center';
      ctx.font = '14px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Tangkap telur di udara — yang menyentuh tanah PECAH!', FIELD.width / 2, FIELD.height - 14);
    }
  }

  drawTitle(ctx) {
    ctx.fillStyle = `rgba(15, 8, 32, ${OVERLAY_FADE})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Telur emas raksasa di bawah Jago.
    ctx.save();
    ctx.translate(FIELD.width / 2, 300);
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 120);
    glow.addColorStop(0, 'rgba(255, 215, 0, 0.5)');
    glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createLinearGradient(-40, -60, 40, 60);
    grad.addColorStop(0, '#FFE97A');
    grad.addColorStop(0.55, '#FFD700');
    grad.addColorStop(1, '#E8A90C');
    ctx.fillStyle = grad;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#7A5200';
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.bezierCurveTo(40, -26, 46, 20, 26, 48);
    ctx.bezierCurveTo(13, 64, -13, 64, -26, 48);
    ctx.bezierCurveTo(-46, 20, -40, -26, 0, -62);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Jago bertengger di atas telur.
    ctx.save();
    ctx.translate(FIELD.width / 2 - 31, 168);
    const ghost = this.rooster;
    const keepX = ghost.x;
    const keepY = ghost.y;
    ghost.x = 0;
    ghost.y = 0;
    ghost.draw(ctx, this.time, false);
    ghost.x = keepX;
    ghost.y = keepY;
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 64px sans-serif';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#1B1035';
    ctx.strokeText('JAGOAN JERUJI', FIELD.width / 2, 92);
    ctx.fillStyle = '#FFD700';
    ctx.fillText('JAGOAN JERUJI', FIELD.width / 2, 92);
    ctx.font = 'italic 19px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Satu lompatan nekat, sepuluh telur emas, atau jadi santapan rubah.', FIELD.width / 2, 132);
    const blink = 0.65 + 0.35 * Math.sin(this.time * 4);
    ctx.globalAlpha = blink;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TEKAN ENTER UNTUK MAIN', FIELD.width / 2, 428);
    ctx.globalAlpha = 1;
    ctx.font = '17px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('← → / A D lari   •   SPASI lompat   •   R restart', FIELD.width / 2, 466);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('Tangkap telur di udara, jangan sampai disentuh rubah — telur yang menyentuh tanah PECAH.', FIELD.width / 2, 496);
  }

  drawGameOver(ctx) {
    ctx.fillStyle = `rgba(15, 8, 32, ${OVERLAY_FADE})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 72px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1B1035';
    ctx.strokeText('GAME OVER', FIELD.width / 2, 108);
    ctx.fillStyle = '#FF2E3E';
    ctx.fillText('GAME OVER', FIELD.width / 2, 108);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('SKOR AKHIR', FIELD.width / 2, 178);
    ctx.font = 'bold 96px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeText(String(this.finalScore), FIELD.width / 2, 248);
    ctx.fillStyle = '#FFD700';
    ctx.fillText(String(this.finalScore), FIELD.width / 2, 248);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`WAVE TERCAPAI: ${this.finalWave}    •    TELUR DITANGKAP: ${this.score.eggsCaught}    •    KOMBO TERBAIK: x${this.score.bestMultiplier()}`, FIELD.width / 2, 322);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Rubah akhirnya menangkap Jago — tapi kandang masih butuh penjaga.', FIELD.width / 2, 360);
    const blink = 0.65 + 0.35 * Math.sin(this.time * 4);
    ctx.globalAlpha = blink;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TEKAN R UNTUK MAIN LAGI', FIELD.width / 2, 420);
    ctx.globalAlpha = 1;
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.particles.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.particles.shake, (Math.random() - 0.5) * this.particles.shake);
    }
    this.drawBackground(ctx);
    for (const egg of this.eggs) egg.draw(ctx, this.time);
    for (const fox of this.foxes) {
      const dist = Math.abs(fox.centreX - this.rooster.centreX);
      fox.draw(ctx, this.time, fox === this.nearestFox, dist);
    }
    if (this.state !== 'title') {
      this.rooster.draw(ctx, this.time, this.invulnerable > 0);
    }
    this.particles.draw(ctx);
    if (this.state === 'title') {
      this.drawTitle(ctx);
    } else {
      this.drawHUD(ctx);
      if (this.state === 'over') this.drawGameOver(ctx);
    }
    ctx.restore();
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1');
  const game = new Game(canvas);
  window.__game = game;
  if (shot) {
    game.reset(seed);
    const info = stageShot(shot, game);
    window.__shot = { name: shot, seed, screen: info.screen, score: game.score.score, lives: game.score.lives, wave: game.score.wave, finalScore: game.finalScore };
    game.render();
  } else {
    game.reset(1);
    game.runLive();
  }
}

boot();
