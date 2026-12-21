/**
 * Sumi-e FX Manager: ink splatters, gold-leaf clash stars, calligraphy beams,
 * brushstroke shockwaves, floating combat text, and camera shake.
 */

import { gridToScreen } from './iso.js';

export class EffectsManager {
  constructor() {
    /** @type {any[]} */
    this.particles = [];
    /** @type {any[]} */
    this.waves = [];
    /** @type {any[]} */
    this.beams = [];
    /** @type {any[]} */
    this.stars = [];
    /** @type {any[]} */
    this.texts = [];
    this.shakeIntensity = 0;
    this.shakeDecay = 0.04;
    this.flashAlpha = 0;
    this.flashColor = '#fde047';
  }

  triggerShake(intensity) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  triggerScreenFlash(color, alpha = 0.24) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnClashStar(gx, gy, z = 64, color = '#fde047', maxSize = 56) {
    this.stars.push({
      gx,
      gy,
      z,
      color,
      maxSize,
      life: 0,
      maxLife: 290,
    });
  }

  spawnBurst(gx, gy, z, color, count = 14, speed = 155) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.9);
      this.particles.push({
        gx,
        gy,
        z,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd * 0.7 - 40 - Math.random() * 50,
        ox: 0,
        oy: 0,
        size: 3 + Math.random() * 5,
        color: i % 3 === 0 ? '#181512' : color, // mix ink droplets with gold/crimson!
        life: 0,
        maxLife: 300 + Math.random() * 260,
      });
    }
  }

  spawnShockwave(gx, gy, color, maxRadius = 115, durationMs = 340) {
    this.waves.push({ gx, gy, color, maxRadius, life: 0, maxLife: durationMs });
  }

  spawnBeam(fromGx, fromGy, toGx, toGy, color, width = 5, durationMs = 280) {
    this.beams.push({ fromGx, fromGy, toGx, toGy, color, width, life: 0, maxLife: durationMs });
  }

  spawnText(gx, gy, z, text, color, scale = 1) {
    this.texts.push({ gx, gy, z, text, color, scale, life: 0, maxLife: 900 });
  }

  update(dtMs) {
    const dtSec = dtMs / 1000;

    if (this.shakeIntensity > 0) this.shakeIntensity = Math.max(0, this.shakeIntensity - dtMs * this.shakeDecay);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dtMs * 0.0014);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtMs;
      if (p.life >= p.maxLife) { this.particles.splice(i, 1); continue; }
      p.ox += p.vx * dtSec;
      p.oy += p.vy * dtSec;
      p.vy += 300 * dtSec;
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].life += dtMs;
      if (this.waves[i].life >= this.waves[i].maxLife) this.waves.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life += dtMs;
      if (this.beams[i].life >= this.beams[i].maxLife) this.beams.splice(i, 1);
    }

    for (let i = this.stars.length - 1; i >= 0; i--) {
      this.stars[i].life += dtMs;
      if (this.stars[i].life >= this.stars[i].maxLife) this.stars.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      this.texts[i].life += dtMs;
      if (this.texts[i].life >= this.texts[i].maxLife) this.texts.splice(i, 1);
    }
  }

  getShakeOffset() {
    if (this.shakeIntensity <= 0.1) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * 2 * this.shakeIntensity,
      y: (Math.random() - 0.5) * 2 * this.shakeIntensity,
    };
  }

  renderFloorWaves(ctx, layout) {
    for (const w of this.waves) {
      const t = w.life / w.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      const radius = 16 + eased * w.maxRadius;
      const pos = gridToScreen(w.gx, w.gy, 6, layout);

      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = Math.max(2, (1 - t) * 6);
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, radius, radius * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderForeground(ctx, layout, width, height) {
    // Calligraphic beams
    for (const b of this.beams) {
      const t = b.life / b.maxLife;
      const p1 = gridToScreen(b.fromGx, b.fromGy, 64, layout);
      const p2 = gridToScreen(b.toGx, b.toGy, 64, layout);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.lineCap = 'round';
      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(2, b.width * (1 - t * 0.4));
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, b.width * 0.35);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.restore();
    }

    // Gold-leaf clash stars
    for (const s of this.stars) {
      const t = s.life / s.maxLife;
      const pos = gridToScreen(s.gx, s.gy, s.z, layout);
      const r = s.maxSize * (0.35 + (1 - Math.pow(1 - t, 3)) * 0.85);
      ctx.save();
      ctx.translate(pos.x + 24, pos.y);
      ctx.rotate(t * 0.6);
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = s.color;
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(5 * (1 - t * 0.5), 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-5 * (1 - t * 0.5), 0);
        ctx.fill();
      }
      ctx.restore();
    }

    // Ink splatters & gold leaf drops
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const base = gridToScreen(p.gx, p.gy, p.z, layout);
      const r = Math.max(1.5, p.size * (1 - t * 0.45));
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(base.x + p.ox, base.y + p.oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Expressive calligraphic floating combat text
    for (const item of this.texts) {
      const t = item.life / item.maxLife;
      const base = gridToScreen(item.gx, item.gy, item.z + 40 + t * 42, layout);
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const pop = t < 0.15 ? 0.75 + (t / 0.15) * 0.35 : 1.0;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${Math.round(16 * item.scale * pop)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20, 17, 14, 0.92)';
      ctx.strokeText(item.text, base.x, base.y);
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, base.x, base.y);
      ctx.restore();
    }

    if (this.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }

  clear() {
    this.particles = [];
    this.waves = [];
    this.beams = [];
    this.stars = [];
    this.texts = [];
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
  }
}
