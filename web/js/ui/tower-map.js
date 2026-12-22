/**
 * Animated Sumi-e Ink & Rice Paper Vertical Tower Scroll Map (30 Floors + Branches).
 * Displays the ascending calligraphic brush path across 3 biomes, Hanko stamp nodes
 * (Lore, Boss, Campfire, Ally Rescue / Hard Ascent forks), and animates a miniature
 * Sumi-e Shieldbearer silhouette marching upward between floors.
 */

import { FLOOR_ENCOUNTERS } from '../data/encounters.js';
import { getJrpgSprite, preloadJrpgSprites } from '../render/jrpg-sprites.js';
import { themeManager } from '../render/theme-manager.js';

const FORK_FLOORS = new Set([12, 17, 23]);

export class TowerMapRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = null;
    this.state = null;
    preloadJrpgSprites();
  }

  /**
   * Render static scroll waiting for user action, or animate hero marching to target node.
   * @param {{
   *   fromFloor: number,
   *   toFloor: number,
   *   branchHistory: Record<number, 'left' | 'right'>,
   *   highlightFork?: boolean,
   *   animateBranch?: 'center' | 'left' | 'right' | null,
   *   onAnimationComplete?: () => void
   * }} opts
   */
  show(opts) {
    this.stop();
    this.state = {
      fromFloor: opts.fromFloor,
      toFloor: opts.toFloor,
      branchHistory: opts.branchHistory || {},
      highlightFork: Boolean(opts.highlightFork),
      animateBranch: opts.animateBranch || null,
      onAnimationComplete: opts.onAnimationComplete || null,
      progress: 0,
      startTime: performance.now(),
      durationMs: 720,
    };

    const tick = (now) => {
      if (!this.state) return;
      const elapsed = now - this.state.startTime;
      if (this.state.animateBranch) {
        this.state.progress = Math.min(1, elapsed / this.state.durationMs);
      }
      this._draw(elapsed);

      if (this.state.animateBranch && this.state.progress >= 1) {
        const cb = this.state.onAnimationComplete;
        this.stop();
        if (cb) cb();
        return;
      }

      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _nodeX(floor, branch, w) {
    const cx = Math.round(w * 0.5);
    if (branch === 'left') return Math.round(w * 0.27);
    if (branch === 'right') return Math.round(w * 0.73);
    const wave = Math.sin(floor * 1.15) * 20;
    return Math.round(cx + wave);
  }

  _draw(elapsedMs) {
    const ctx = this.ctx;
    if (!ctx || !this.state) return;

    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || 340));
    const h = Math.max(170, Math.round(rect.height || 185));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;

    const { fromFloor, toFloor, branchHistory, highlightFork, animateBranch, progress } = this.state;
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;

    const cameraFloor = fromFloor + (animateBranch ? eased : 0.35);
    const rowSpacing = 46;
    const floorToY = (f) => Math.round(h * 0.73 - (f - cameraFloor) * rowSpacing);

    const curBiome = FLOOR_ENCOUNTERS[Math.max(0, Math.min(29, toFloor - 1))]?.biomeId || 'forest';
    const isJrpg = themeManager.isJrpg();
    const isDarkSilk = curBiome === 'gardens' || (isJrpg && curBiome === 'foundry');

    // 1. Scroll / Fantasy Parchment Map Backdrop
    if (isJrpg) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (curBiome === 'foundry') {
        grad.addColorStop(0, '#2a1f1c');
        grad.addColorStop(1, '#1a1412');
      } else if (curBiome === 'gardens') {
        grad.addColorStop(0, '#162044');
        grad.addColorStop(1, '#0f162e');
      } else {
        grad.addColorStop(0, '#efe1be');
        grad.addColorStop(1, '#d8c395');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Ornate cobalt & gold RPG map border
      ctx.fillStyle = '#15203d';
      ctx.fillRect(0, 0, 10, h);
      ctx.fillRect(w - 10, 0, 10, h);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(10, 0, 2, h);
      ctx.fillRect(w - 12, 0, 2, h);
    } else {
      ctx.fillStyle =
        curBiome === 'foundry' ? '#e7d6ba' : isDarkSilk ? '#1d2236' : '#efe6d2';
      ctx.fillRect(0, 0, w, h);

      // Subtle paper fiber lines
      ctx.fillStyle = isDarkSilk ? 'rgba(250, 204, 21, 0.04)' : 'rgba(68, 52, 34, 0.05)';
      for (let y = 10; y < h; y += 16) {
        ctx.fillRect(((y * 23) % Math.max(1, w - 50)) + 16, y, 28 + (y % 20), 1);
      }

      // Faint misty ink mountain wash behind scroll
      ctx.fillStyle = isDarkSilk ? 'rgba(12, 16, 28, 0.35)' : 'rgba(40, 35, 28, 0.07)';
      ctx.beginPath();
      ctx.moveTo(14, h);
      ctx.lineTo(w * 0.32, h * 0.38);
      ctx.lineTo(w * 0.62, h * 0.68);
      ctx.lineTo(w * 0.85, h * 0.28);
      ctx.lineTo(w - 14, h);
      ctx.closePath();
      ctx.fill();

      // Lacquer scroll side trim & fine gold-leaf inner rules
      ctx.fillStyle = '#181512';
      ctx.fillRect(0, 0, 10, h);
      ctx.fillRect(w - 10, 0, 10, h);
      ctx.fillStyle = '#d4af37';
      ctx.fillRect(10, 0, 2, h);
      ctx.fillRect(w - 12, 0, 2, h);
    }

    const minF = Math.max(1, fromFloor - 1);
    const maxF = Math.min(FLOOR_ENCOUNTERS.length, fromFloor + 4);

    // 2. Calligraphic Brush Paths connecting floors
    for (let f = minF; f < maxF; f++) {
      const y1 = floorToY(f);
      const y2 = floorToY(f + 1);
      const x1 = this._nodeX(f, branchHistory[f] || 'center', w);
      const nextIsFork = FORK_FLOORS.has(f + 1);

      if (nextIsFork) {
        const xl = this._nodeX(f + 1, 'left', w);
        const xr = this._nodeX(f + 1, 'right', w);
        this._drawBrushPath(
          ctx,
          x1,
          y1,
          xl,
          y2,
          animateBranch === 'left' || highlightFork ? '#15803d' : isDarkSilk ? '#64748b' : '#78716c',
        );
        this._drawBrushPath(
          ctx,
          x1,
          y1,
          xr,
          y2,
          animateBranch === 'right' || highlightFork ? '#b91c1c' : isDarkSilk ? '#64748b' : '#78716c',
        );
      } else if (FORK_FLOORS.has(f)) {
        const chosen = branchHistory[f] || 'left';
        const xf = this._nodeX(f, chosen, w);
        const x2 = this._nodeX(f + 1, 'center', w);
        this._drawBrushPath(
          ctx,
          xf,
          y1,
          x2,
          y2,
          f < fromFloor ? '#b45309' : isDarkSilk ? '#64748b' : '#78716c',
        );
      } else {
        const x2 = this._nodeX(f + 1, 'center', w);
        const lit = f <= fromFloor;
        this._drawBrushPath(
          ctx,
          x1,
          y1,
          x2,
          y2,
          lit ? (isDarkSilk ? '#facc15' : '#92400e') : isDarkSilk ? '#64748b' : '#78716c',
        );
      }
    }

    // 3. Hanko Stamp Floor Nodes
    for (let f = minF; f <= maxF; f++) {
      const enc = FLOOR_ENCOUNTERS[f - 1];
      const y = floorToY(f);
      const isFork = FORK_FLOORS.has(f);

      if (isFork && f >= toFloor) {
        const xl = this._nodeX(f, 'left', w);
        const xr = this._nodeX(f, 'right', w);
        this._drawHankoNode(
          ctx,
          xl,
          y,
          f,
          'СПАСТИ',
          '#15803d',
          f === toFloor && animateBranch === 'left',
          isDarkSilk,
          elapsedMs,
        );
        this._drawHankoNode(
          ctx,
          xr,
          y,
          f,
          'СЛОЖНО',
          '#b91c1c',
          f === toFloor && animateBranch === 'right',
          isDarkSilk,
          elapsedMs,
        );
      } else {
        const branch = isFork ? (branchHistory[f] || 'left') : 'center';
        const x = this._nodeX(f, branch, w);
        const cleared = f <= fromFloor;
        const isTarget = f === toFloor;

        let tag = '';
        let stampCol = cleared ? '#b45309' : isDarkSilk ? '#475569' : '#57534e';
        if (enc.isBoss) {
          tag = enc.isCampfireAfter ? 'БОСС · ПРИВАЛ' : 'БОСС';
          stampCol = '#b91c1c';
        } else if (enc.lorePageId) {
          tag = 'СВИТОК';
          stampCol = '#a16207';
        }
        this._drawHankoNode(ctx, x, y, f, tag, stampCol, isTarget, isDarkSilk, elapsedMs);
      }
    }

    // 4. Animated Miniature Sumi-e Shieldbearer Silhouette marching upward!
    const startX = this._nodeX(fromFloor, branchHistory[fromFloor] || 'center', w);
    const startY = floorToY(fromFloor);
    const destBranch = animateBranch && animateBranch !== 'center' ? animateBranch : 'center';
    const endX = this._nodeX(toFloor, destBranch, w);
    const endY = floorToY(toFloor);

    const heroX = animateBranch ? startX + (endX - startX) * eased : startX;
    const hop = animateBranch ? Math.abs(Math.sin(eased * Math.PI * 3)) * 8 : Math.sin(elapsedMs * 0.005) * 1.8;
    const heroY = (animateBranch ? startY + (endY - startY) * eased : startY) - hop;

    if (isJrpg) {
      this._drawMiniJrpgHero(ctx, heroX, heroY + 4);
    } else {
      this._drawMiniSumiHero(ctx, heroX, heroY + 2, elapsedMs, isDarkSilk);
    }

    ctx.restore();
  }

  _drawBrushPath(ctx, x1, y1, x2, y2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 3, x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  _drawHankoNode(ctx, x, y, floor, tag, stampCol, pulse, isDarkSilk, elapsedMs) {
    const extra = pulse ? Math.sin(elapsedMs * 0.009) * 1.5 + 1.5 : 0;
    const sz = 23 + extra;
    const half = sz * 0.5;

    ctx.save();
    // Outer Hanko seal square
    ctx.fillStyle = pulse ? stampCol : isDarkSilk ? '#181512' : '#f7f1e3';
    ctx.strokeStyle = stampCol;
    ctx.lineWidth = pulse ? 2.5 : 2;
    ctx.fillRect(x - half, y - half, sz, sz);
    ctx.strokeRect(x - half, y - half, sz, sz);

    // Subtle inner hairline frame
    ctx.strokeStyle = pulse ? '#facc15' : 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - half + 2.5, y - half + 2.5, sz - 5, sz - 5);

    ctx.fillStyle = pulse ? '#fef9c3' : isDarkSilk ? '#f3ebd8' : '#1c1917';
    ctx.font = 'bold 11px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(floor), x, y + 4);

    if (tag) {
      ctx.fillStyle = isDarkSilk && stampCol === '#a16207' ? '#facc15' : stampCol;
      ctx.font = 'bold 8.5px Georgia, "Times New Roman", serif';
      ctx.fillText(tag, x, y - half - 5);
    }
    ctx.restore();
  }

  _drawMiniJrpgHero(ctx, x, y) {
    const img = getJrpgSprite('hero_idle');
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (img) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, -19, -36, 38, 38);
    } else {
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-6, -20, 12, 18);
    }
    ctx.restore();
  }

  _drawMiniSumiHero(ctx, x, y, elapsedMs, isDarkSilk) {
    const wind = Math.sin(elapsedMs * 0.008) * 3.5;
    ctx.save();
    ctx.translate(x, y);

    // Subtle gold halo behind hero on dark indigo scroll
    if (isDarkSilk) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.beginPath();
      ctx.arc(0, -14, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ink cape fluttering left
    ctx.fillStyle = '#14110f';
    ctx.beginPath();
    ctx.moveTo(-2, -20);
    ctx.quadraticCurveTo(-15 + wind, -14, -18 + wind * 1.2, -2);
    ctx.lineTo(-3, -4);
    ctx.closePath();
    ctx.fill();

    // Vermilion scarf
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -18);
    ctx.quadraticCurveTo(-11, -17 + wind * 0.4, -15 + wind, -13);
    ctx.stroke();

    // Tall slender silhouette + kabuto head
    ctx.fillStyle = '#14110f';
    ctx.fillRect(-4, -19, 8, 17);
    ctx.beginPath();
    ctx.arc(0, -23, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Gold visor + gold-rimmed shield
    ctx.fillStyle = '#facc15';
    ctx.fillRect(1, -24, 3.5, 1.5);

    ctx.fillStyle = '#181512';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -20);
    ctx.lineTo(11, -16);
    ctx.lineTo(10, -4);
    ctx.lineTo(4, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
