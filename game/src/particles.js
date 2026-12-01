// JAGOAN JERUJI — particles.js
// Kilau tangkapan, label skor melayang, cincin bahaya, dan getar layar.
// Semua umpan balik visual permainan tinggal di sini.
export class Particles {
  constructor() {
    this.sparks = [];
    this.labels = [];
    this.rings = [];
    this.shake = 0;
  }

  reset() {
    this.sparks = [];
    this.labels = [];
    this.rings = [];
    this.shake = 0;
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 60 + Math.random() * 160;
      this.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        color,
        size: 2 + Math.random() * 3,
      });
    }
  }

  // Teks melayang besar yang terbaca di screenshot: +25, HAMPIR KENA!, KOMBO.
  // Dijaga di dalam layar supaya tak terpotong di tepi.
  floatLabel(x, y, text, color, size) {
    const clampedX = Math.max(120, Math.min(840, x));
    this.labels.push({ x: clampedX, y, text, color, size: size || 26, life: 1.4, maxLife: 1.4 });
  }

  dangerRing(x, y) {
    this.rings.push({ x, y, radius: 14, life: 0.35, maxLife: 0.35 });
  }

  kick(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  update(dt) {
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 320 * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const l of this.labels) {
      l.y -= 42 * dt;
      l.life -= dt;
    }
    this.labels = this.labels.filter((l) => l.life > 0);
    for (const r of this.rings) {
      r.radius += 130 * dt;
      r.life -= dt;
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
  }

  draw(ctx) {
    for (const s of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.9;
      ctx.strokeStyle = '#FF2E3E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const l of this.labels) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (l.life / l.maxLife) * 1.6);
      ctx.font = `bold ${l.size}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1B1035';
      ctx.strokeText(l.text, l.x, l.y);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, l.x, l.y);
      ctx.restore();
    }
  }
}
