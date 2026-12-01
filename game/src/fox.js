// JAGOAN JERUJI — fox.js
// Rubah: cokelat-rusa GELAP (bukan merah terang, supaya tak tertukar dengan
// jengger Jago). Pejalan kaki, pelompat, dan bayangan semi-transparan.
// Rubah terdekat selalu ditandai cincin merah berdenyut + "!" — ancaman
// yang paling dekat dengan Jago harus terbaca dari screenshot sekalipun.
import { FIELD, FOX } from './config.js';

export class Fox {
  constructor(kind, side, speed, rng) {
    this.kind = kind; // 'walker' | 'jumper' | 'shadow'
    this.width = FOX.width;
    this.height = FOX.height;
    this.dir = side < 0 ? 1 : -1; // masuk dari tepi, menuju seberang
    this.x = side < 0 ? -FOX.width : FIELD.width;
    this.y = FIELD.groundY - FOX.height;
    this.vy = 0;
    this.onGround = true;
    this.speed = speed;
    this.jumpTimer = 1.2 + rng() * 1.8;
    this.runPhase = rng() * 6;
    this.minDist = Infinity; // jarak terdekat ke Jago selama pendekatan
    this.nearMissGiven = false;
    this.passedRooster = false;
    this.prevDx = 0;
    this.alive = true;
  }

  get centreX() {
    return this.x + this.width / 2;
  }

  get bottom() {
    return this.y + this.height;
  }

  update(dt, rng) {
    this.x += this.dir * this.speed * dt;
    this.runPhase += dt * 10;
    if (this.kind === 'jumper') {
      this.jumpTimer -= dt;
      if (this.onGround && this.jumpTimer <= 0) {
        this.vy = FOX.jumpVelocity;
        this.onGround = false;
        this.jumpTimer = 2.0 + rng() * 1.4;
      }
    }
    if (!this.onGround) {
      this.vy += FOX.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= FIELD.groundY - FOX.height) {
        this.y = FIELD.groundY - FOX.height;
        this.vy = 0;
        this.onGround = true;
      }
    }
    if (this.x < -FOX.width - 40 || this.x > FIELD.width + 40) this.alive = false;
  }

  // Rubah bayangan: nyaris tak terlihat dari jauh, jelas saat mendekat.
  alphaFor(distanceToRooster) {
    if (this.kind !== 'shadow') return 1;
    if (distanceToRooster < 160) return 0.95;
    if (distanceToRooster < 320) return 0.6;
    return 0.38;
  }

  draw(ctx, time, isNearest, distanceToRooster) {
    ctx.save();
    ctx.globalAlpha = this.alphaFor(distanceToRooster);
    const x = this.x;
    const y = this.y;
    const w = this.width;
    const h = this.height;
    const dir = this.dir;
    const bob = this.onGround ? Math.abs(Math.sin(this.runPhase)) * 2 : 0;

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#241708';
    ctx.lineJoin = 'round';

    // Bayangan merah di tanah bila ini ancaman terdekat.
    if (isNearest) {
      ctx.fillStyle = 'rgba(230, 57, 70, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, FIELD.groundY + 6, w / 2 + 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ekor lebat, ujung putih.
    ctx.fillStyle = '#6B4226';
    ctx.beginPath();
    ctx.moveTo(x + (dir > 0 ? 4 : w - 4), y + 26 - bob);
    ctx.quadraticCurveTo(x + (dir > 0 ? -26 : w + 26), y + 6 - bob, x + (dir > 0 ? 0 : w), y + 14 - bob);
    ctx.quadraticCurveTo(x + (dir > 0 ? -16 : w + 16), y + 30 - bob, x + (dir > 0 ? 10 : w - 10), y + 32 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F4EDE0';
    ctx.beginPath();
    ctx.arc(x + (dir > 0 ? -16 : w + 16), y + 14 - bob, 6, 0, Math.PI * 2);
    ctx.fill();

    // Badan memanjang — cokelat-rusa, diterangkan sedikit supaya terbaca
    // di kandang senja yang gelap; perut krem sebagai pembeda.
    ctx.fillStyle = '#8A5A2B';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2 + 6 - bob, w / 2 - 2, h / 2 - 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8D9B8';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + dir * 4, y + h / 2 + 12 - bob, w / 4, h / 4 - 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Kepala + moncong + telinga runcing.
    const headX = x + w / 2 + dir * 22;
    const headY = y + 10 - bob;
    ctx.fillStyle = '#7A4A21';
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 6);
    ctx.lineTo(headX - 12, headY - 20);
    ctx.lineTo(headX - 2, headY - 10);
    ctx.moveTo(headX + 6, headY - 8);
    ctx.lineTo(headX + 10, headY - 21);
    ctx.lineTo(headX + 14, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(headX + dir * 2, headY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Moncong.
    ctx.fillStyle = '#5C3413';
    ctx.beginPath();
    ctx.moveTo(headX + dir * 8, headY - 2);
    ctx.lineTo(headX + dir * 24, headY + 3);
    ctx.lineTo(headX + dir * 8, headY + 8);
    ctx.closePath();
    ctx.fill();
    // Hidung hitam.
    ctx.fillStyle = '#1B1035';
    ctx.beginPath();
    ctx.arc(headX + dir * 23, headY + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Mata kuning menyala.
    ctx.fillStyle = '#FFD60A';
    ctx.beginPath();
    ctx.arc(headX + dir * 4, headY - 3, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Kaki-kaki pendek berlari (berakhir di alas badan, bukan di tanah).
    ctx.strokeStyle = '#4A2A0E';
    ctx.lineWidth = 3;
    const step = this.onGround ? Math.sin(this.runPhase) * 5 : 3;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 18, y + h - 6);
    ctx.lineTo(x + w / 2 - 18 + step, y + h + 2);
    ctx.moveTo(x + w / 2 + 18, y + h - 6);
    ctx.lineTo(x + w / 2 + 18 - step, y + h + 2);
    ctx.stroke();

    // Tanda bahaya: cincin merah berdenyut + "!" di atas ancaman terdekat.
    if (isNearest) {
      const pulse = 1 + Math.sin(time * 6) * 0.12;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#FF2E3E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, (w / 2 + 10) * pulse, (h / 2 + 12) * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FF2E3E';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', x + w / 2, y - 18 + Math.sin(time * 6) * 3);
    }
    ctx.restore();
  }
}
