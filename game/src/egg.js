// JAGOAN JERUJI — egg.js
// Telur emas dan telur berlian. Aturan yang menentukan kemenangan:
// hanya tangkapan DI UDARA yang memberi poin. Telur yang menyentuh tanah
// PECAH — retak, hilang dalam 1 detik, 0 poin, dan MEMUTUS kombo.
import { EGG, FIELD } from './config.js';

export class Egg {
  constructor(x, kind, fallSpeed, rng) {
    this.kind = kind; // 'gold' | 'diamond'
    this.x = x;
    this.y = -EGG.height;
    this.vy = fallSpeed * (0.9 + rng() * 0.2);
    this.width = EGG.width;
    this.height = EGG.height;
    this.state = 'falling'; // 'falling' | 'cracked'
    this.crackTimer = 0;
    this.justCracked = false; // true hanya pada frame telur menyentuh tanah
    this.wobble = rng() * Math.PI * 2;
    this.alive = true;
    this.spin = (rng() - 0.5) * 0.6;
  }

  get centreX() {
    return this.x + this.width / 2;
  }

  get centreY() {
    return this.y + this.height / 2;
  }

  update(dt, time) {
    this.wobble += dt * 3;
    if (this.state === 'falling') {
      this.y += this.vy * dt;
      if (this.y + this.height >= FIELD.groundY) {
        this.y = FIELD.groundY - this.height;
        this.state = 'cracked';
        this.crackTimer = EGG.crackSeconds;
        this.justCracked = true;
      }
    } else {
      this.crackTimer -= dt;
      if (this.crackTimer <= 0) this.alive = false;
    }
  }

  draw(ctx, time) {
    ctx.save();
    const cx = this.centreX;
    const cy = this.centreY;
    const tilt = Math.sin(this.wobble) * 0.12 + this.spin * 0.2;
    ctx.translate(cx, cy);
    ctx.rotate(this.state === 'cracked' ? 0.5 : tilt);

    if (this.state === 'cracked') {
      // Cangkang retak di tanah: abu-abu pudar, jelas bukan tangkapan.
      ctx.globalAlpha = Math.max(0.25, this.crackTimer / EGG.crackSeconds);
      ctx.fillStyle = '#8A7D6B';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#4A4038';
      ctx.beginPath();
      ctx.ellipse(0, 6, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-4, -4);
      ctx.lineTo(2, 2);
      ctx.lineTo(10, -3);
      ctx.stroke();
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(12, 4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.kind === 'diamond') {
      // Telur berlian: biru-putih berkilau, jatuh cepat, 50 poin.
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
      glow.addColorStop(0, 'rgba(180, 240, 255, 0.9)');
      glow.addColorStop(1, 'rgba(180, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#B8ECFF';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0E6E8C';
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(13, -6);
      ctx.lineTo(10, 12);
      ctx.lineTo(-10, 12);
      ctx.lineTo(-13, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(13, -6);
      ctx.lineTo(0, -2);
      ctx.lineTo(-13, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4, -8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Telur emas: kuning menyala dengan kilau putih — titik terang arena.
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 36);
      glow.addColorStop(0, 'rgba(255, 215, 0, 0.85)');
      glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      const grad = ctx.createLinearGradient(-12, -18, 12, 18);
      grad.addColorStop(0, '#FFE97A');
      grad.addColorStop(0.55, '#FFD700');
      grad.addColorStop(1, '#E8A90C');
      ctx.fillStyle = grad;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#7A5200';
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.bezierCurveTo(12, -8, 14, 6, 8, 15);
      ctx.bezierCurveTo(4, 20, -4, 20, -8, 15);
      ctx.bezierCurveTo(-14, 6, -12, -8, 0, -19);
      ctx.fill();
      ctx.stroke();
      // Kilau putih.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.ellipse(-6, -8, 3.5, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
