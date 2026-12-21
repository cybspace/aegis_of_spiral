/**
 * Lightweight FX manager: pixel particles, isometric shockwaves,
 * synergy laser beams, floating combat text, and camera shake.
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
    this.texts = [];
    this.shakeIntensity = 0;
    this.shakeDecay = 0.04;
    this.flashAlpha = 0;
    this.flashColor = '#facc15';
  }

  triggerShake(intensity) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  triggerScreenFlash(color, alpha = 0.25) {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  spawnBurst(gx, gy, z, color, count = 14, speed = 145) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = speed * (0.45 + Math.random() * 0.85);
      this.particles.push({
        gx,
        gy,
        z,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd * 0.65 - 35 - Math.random() * 45,
        ox: 0,
        oy: 0,
        size: 3 + Math.floor(Math.random() * 3), // crisp square pixel particles!
        color,
        life: 0,
        maxLife: 260 + Math.random() * 240,
      });
    }
  }

  spawnShockwave(gx, gy, color, maxRadius = 115, durationMs = 340) {
    this.waves.push({
      gx,
      gy,
      color,
      maxRadius,
      life: 0,
      maxLife: durationMs,
    });
  }

  spawnBeam(fromGx, fromGy, toGx, toGy, color, width = 5, durationMs = 260) {
    this.beams.push({
      fromGx,
      fromGy,
      toGx,
      toGy,
      color,
      width,
      life: 0,
      maxLife: durationMs,
    });
  }

  spawnText(gx, gy, z, text, color, scale = 1) {
    this.texts.push({
      gx,
      gy,
      z,
      text,
      color,
      scale,
      life: 0,
      maxLife: 860,
    });
  }

  update(dtMs) {
    const dtSec = dtMs / 1000;

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dtMs * this.shakeDecay);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dtMs * 0.0014);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtMs;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.ox += p.vx * dtSec;
      p.oy += p.vy * dtSec;
      p.vy += 320 * dtSec;
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      this.waves[i].life += dtMs;
      if (this.waves[i].life >= this.waves[i].maxLife) this.waves.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life += dtMs;
      if (this.beams[i].life >= this.beams[i].maxLife) this.beams.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      this.texts[i].life += dtMs;
      if (this.texts[i].life >= this.texts[i].maxLife) this.texts.splice(i, 1);
    }
  }

  getShakeOffset() {
    if (this.shakeIntensity <= 0.1) return { x: 0, y: 0 };
    return {
      x: Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity),
      y: Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity),
    };
  }

  renderFloorWaves(ctx, layout) {
    for (const w of this.waves) {
      const t = w.life / w.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      const radius = 14 + eased * w.maxRadius;
      const alpha = (1 - t) * 0.85;
      const pos = gridToScreen(w.gx, w.gy, 2, layout);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = Math.max(2, Math.round((1 - t) * 5));
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, radius, radius * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderForeground(ctx, layout, width, height) {
    // Laser / synergy beams
    for (const b of this.beams) {
      const t = b.life / b.maxLife;
      const p1 = gridToScreen(b.fromGx, b.fromGy, 24, layout);
      const p2 = gridToScreen(b.toGx, b.toGy, 24, layout);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = Math.max(2, b.width * (1 - t * 0.5));
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, b.width * 0.35);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp square pixel particles
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const base = gridToScreen(p.gx, p.gy, p.z, layout);
      const sz = Math.max(2, Math.round(p.size * (1 - t * 0.45)));
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(base.x + p.ox - sz / 2), Math.round(base.y + p.oy - sz / 2), sz, sz);
      ctx.restore();
    }

    // Floating combat text
    for (const item of this.texts) {
      const t = item.life / item.maxLife;
      const base = gridToScreen(item.gx, item.gy, item.z + t * 42, layout);
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const pop = t < 0.15 ? 0.78 + (t / 0.15) * 0.32 : 1.0;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${Math.round(14 * item.scale * pop)}px "Courier New", ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 10, 16, 0.95)';
      ctx.strokeText(item.text, Math.round(base.x), Math.round(base.y));
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, Math.round(base.x), Math.round(base.y));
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
    this.texts = [];
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
  }
}
