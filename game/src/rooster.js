// JAGOAN JERUJI — rooster.js
// Jago si ayam penjaga kandang: lari, lompat, dan gambar proseduralnya.
// Putih bersih dengan jengger merah — satu-satunya putih terang di arena.
import { FIELD, ROOSTER } from './config.js';

export class Rooster {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = FIELD.width / 2 - ROOSTER.width / 2;
    this.y = FIELD.groundY - ROOSTER.height;
    this.vy = 0;
    this.onGround = true;
    this.facing = 1;
    this.runPhase = 0;
    this.blink = 0;
  }

  get width() {
    return ROOSTER.width;
  }

  get height() {
    return ROOSTER.height;
  }

  get centreX() {
    return this.x + ROOSTER.width / 2;
  }

  get bottom() {
    return this.y + ROOSTER.height;
  }

  move(direction, dt) {
    if (direction !== 0) this.facing = direction;
    this.x += direction * ROOSTER.speed * dt;
    if (this.x < 8) this.x = 8;
    if (this.x > FIELD.width - ROOSTER.width - 8) this.x = FIELD.width - ROOSTER.width - 8;
    if (direction !== 0 && this.onGround) this.runPhase += dt * 14;
  }

  jump() {
    if (!this.onGround) return false;
    this.vy = ROOSTER.jumpVelocity;
    this.onGround = false;
    return true;
  }

  update(dt) {
    if (!this.onGround) {
      this.vy += ROOSTER.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= FIELD.groundY - ROOSTER.height) {
        this.y = FIELD.groundY - ROOSTER.height;
        this.vy = 0;
        this.onGround = true;
      }
    }
    this.blink += dt;
  }

  draw(ctx, time, invulnerable) {
    ctx.save();
    if (invulnerable && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    const x = this.x;
    const y = this.y;
    const w = ROOSTER.width;
    const h = ROOSTER.height;
    const lift = this.onGround ? Math.abs(Math.sin(this.runPhase)) * 3 : 0;
    const dir = this.facing;

    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2A1450';
    ctx.lineJoin = 'round';

    // Ekor: tiga bulu melengkung ke belakang.
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(x + (dir > 0 ? 6 : w - 6), y + 22 - lift);
    ctx.quadraticCurveTo(x + (dir > 0 ? -14 : w + 14), y + 2 - lift, x + (dir > 0 ? 2 : w - 2), y + 12 - lift);
    ctx.quadraticCurveTo(x + (dir > 0 ? -10 : w + 10), y + 16 - lift, x + (dir > 0 ? 8 : w - 8), y + 28 - lift);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Badan: telur putih tegak.
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2 + 4 - lift, w / 2 - 4, h / 2 - 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sayap.
    ctx.fillStyle = '#EDE4FF';
    ctx.beginPath();
    ctx.ellipse(x + w / 2 - dir * 6, y + h / 2 + 6 - lift, 16, 10, dir * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kepala.
    const headX = x + w / 2 + dir * 12;
    const headY = y + 12 - lift;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(headX, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Jengger merah: tiga gerigi.
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.moveTo(headX - 10, headY - 8);
    ctx.quadraticCurveTo(headX - 12, headY - 20, headX - 5, headY - 12);
    ctx.quadraticCurveTo(headX - 4, headY - 22, headX + 2, headY - 12);
    ctx.quadraticCurveTo(headX + 5, headY - 21, headX + 9, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Paruh oranye.
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath();
    ctx.moveTo(headX + dir * 11, headY - 2);
    ctx.lineTo(headX + dir * 24, headY + 3);
    ctx.lineTo(headX + dir * 11, headY + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mata: waspada, menatap arah lari.
    ctx.fillStyle = '#1B1035';
    ctx.beginPath();
    ctx.arc(headX + dir * 5, headY - 2, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Kaki: dua kaki oranye, melangkah saat berlari (berakhir di alas badan).
    ctx.strokeStyle = '#FF9F1C';
    ctx.lineWidth = 3;
    const step = this.onGround ? Math.sin(this.runPhase) * 6 : 4;
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 8, y + h - 4);
    ctx.lineTo(x + w / 2 - 8 + step, y + h + 2);
    ctx.moveTo(x + w / 2 + 8, y + h - 4);
    ctx.lineTo(x + w / 2 + 8 - step, y + h + 2);
    ctx.stroke();

    ctx.restore();
  }
}
