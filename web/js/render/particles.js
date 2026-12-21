/**
 * Lightweight FX manager: particles, isometric shockwaves, floating combat text, and camera shake.
 */

import { gridToScreen } from './iso.js';

export class EffectsManager {
  constructor() {
    /** @type {any[]} */
    this.particles = [];
    /** @type {any[]} */
    this.waves = [];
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

  spawnBurst(gx, gy, z, color, count = 16, speed = 150) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.85);
      this.particles.push({
        gx,
        gy,
        z,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd * 0.65 - 35 - Math.random() * 45,
        ox: 0,
        oy: 0,
        size: 2.5 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 280 + Math.random() * 260,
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

  spawnText(gx, gy, z, text, color, scale = 1) {
    this.texts.push({
      gx,
      gy,
      z,
      text,
      color,
      scale,
      life: 0,
      maxLife: 820,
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
      const w = this.waves[i];
      w.life += dtMs;
      if (w.life >= w.maxLife) {
        this.waves.splice(i, 1);
      }
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life += dtMs;
      if (t.life >= t.maxLife) {
        this.texts.splice(i, 1);
      }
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
      const radius = 14 + eased * w.maxRadius;
      const alpha = (1 - t) * 0.85;
      const pos = gridToScreen(w.gx, w.gy, 2, layout);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = Math.max(1.5, (1 - t) * 5);
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, radius, radius * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderForeground(ctx, layout, width, height) {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const base = gridToScreen(p.gx, p.gy, p.z, layout);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(base.x + p.ox, base.y + p.oy, p.size * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const item of this.texts) {
      const t = item.life / item.maxLife;
      const base = gridToScreen(item.gx, item.gy, item.z + t * 44, layout);
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const pop = t < 0.15 ? 0.75 + (t / 0.15) * 0.35 : 1.0;

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `900 ${Math.round(15 * item.scale * pop)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(7, 10, 16, 0.9)';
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
    this.texts = [];
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
  }
}
