/**
 * Animated 16-bit Pixel-Art Vertical Tower Map (30 Floors + Visible Branches).
 * Shows the ascending path, Biome transitions, Lore scrolls, Boss crowns,
 * Campfire icons (10/20/30), Fork splits (12/17/23), and animates the pixel
 * Shieldbearer stepping upward from floor N to floor N+1 (or left/right branch!).
 */

import { FLOOR_ENCOUNTERS } from '../data/encounters.js';
import { sharedSpriteBank } from '../render/pixel-sprites.js';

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
  }

  /**
   * Render static map waiting for user action, or animate hero marching to target node.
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
      durationMs: 700,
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
    // Subtle winding trail on normal floors
    const wave = Math.sin(floor * 1.15) * 18;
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
    ctx.imageSmoothingEnabled = false;

    const { fromFloor, toFloor, branchHistory, highlightFork, animateBranch, progress } = this.state;
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;

    // Smooth camera scroll upward during walk animation
    const cameraFloor = fromFloor + (animateBranch ? eased : 0.35);
    const rowSpacing = 44;
    const floorToY = (f) => Math.round(h * 0.72 - (f - cameraFloor) * rowSpacing);

    // Biome-tinted pixel tower background
    const curBiome = FLOOR_ENCOUNTERS[Math.max(0, Math.min(29, toFloor - 1))]?.biomeId || 'forest';
    ctx.fillStyle =
      curBiome === 'foundry' ? '#171110' : curBiome === 'gardens' ? '#131024' : '#0d1914';
    ctx.fillRect(0, 0, w, h);

    // Subtle stone tower side pillars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(0, 0, 14, h);
    ctx.fillRect(w - 14, 0, 14, h);
    ctx.fillStyle = '#070b10';
    ctx.fillRect(14, 0, 2, h);
    ctx.fillRect(w - 16, 0, 2, h);

    const minF = Math.max(1, fromFloor - 1);
    const maxF = Math.min(FLOOR_ENCOUNTERS.length, fromFloor + 4);

    // 1. Draw dotted stone paths connecting floors (with fork splits on 12, 17, 23!)
    for (let f = minF; f < maxF; f++) {
      const y1 = floorToY(f);
      const y2 = floorToY(f + 1);
      const x1 = this._nodeX(f, branchHistory[f] || 'center', w);
      const nextIsFork = FORK_FLOORS.has(f + 1);

      if (nextIsFork) {
        const xl = this._nodeX(f + 1, 'left', w);
        const xr = this._nodeX(f + 1, 'right', w);
        this._drawPixelPath(ctx, x1, y1, xl, y2, animateBranch === 'left' || highlightFork ? '#4ade80' : '#475569');
        this._drawPixelPath(ctx, x1, y1, xr, y2, animateBranch === 'right' || highlightFork ? '#ef4444' : '#475569');
      } else if (FORK_FLOORS.has(f)) {
        const chosen = branchHistory[f] || 'left';
        const xf = this._nodeX(f, chosen, w);
        const x2 = this._nodeX(f + 1, 'center', w);
        this._drawPixelPath(ctx, xf, y1, x2, y2, f < fromFloor ? '#38bdf8' : '#64748b');
      } else {
        const x2 = this._nodeX(f + 1, 'center', w);
        const lit = f === fromFloor || f < fromFloor;
        this._drawPixelPath(ctx, x1, y1, x2, y2, lit ? '#38bdf8' : '#475569');
      }
    }

    // 2. Draw floor nodes
    for (let f = minF; f <= maxF; f++) {
      const enc = FLOOR_ENCOUNTERS[f - 1];
      const y = floorToY(f);
      const isFork = FORK_FLOORS.has(f);

      if (isFork && f >= toFloor) {
        // Show both left (Ally Rescue) & right (Hard Ascent) branch nodes!
        const xl = this._nodeX(f, 'left', w);
        const xr = this._nodeX(f, 'right', w);
        this._drawNode(ctx, xl, y, f, 'СПАСТИ', '#22c55e', f === toFloor && animateBranch === 'left', elapsedMs);
        this._drawNode(ctx, xr, y, f, 'СЛОЖНО', '#ef4444', f === toFloor && animateBranch === 'right', elapsedMs);
      } else {
        const branch = isFork ? (branchHistory[f] || 'left') : 'center';
        const x = this._nodeX(f, branch, w);
        const cleared = f <= fromFloor;
        const isTarget = f === toFloor;

        let tag = '';
        let color = cleared ? '#38bdf8' : '#64748b';
        if (enc.isBoss) {
          tag = 'БОСС';
          color = '#facc15';
        } else if (enc.lorePageId) {
          tag = 'ЛОР';
          color = '#fbbf24';
        }
        if (enc.isCampfireAfter && f <= maxF) {
          tag = 'БОСС+ПРИВАЛ';
        }
        this._drawNode(ctx, x, y, f, tag, color, isTarget, elapsedMs);
      }
    }

    // 3. Animated Pixel Shieldbearer Marker marching upward!
    const startX = this._nodeX(fromFloor, branchHistory[fromFloor] || 'center', w);
    const startY = floorToY(fromFloor);
    const destBranch = animateBranch && animateBranch !== 'center' ? animateBranch : 'center';
    const endX = this._nodeX(toFloor, destBranch, w);
    const endY = floorToY(toFloor);

    const heroX = animateBranch ? startX + (endX - startX) * eased : startX;
    const hop = animateBranch ? Math.abs(Math.sin(eased * Math.PI * 3)) * 8 : Math.sin(elapsedMs * 0.006) * 2;
    const heroY = (animateBranch ? startY + (endY - startY) * eased : startY) - hop;

    sharedSpriteBank.draw(ctx, 'hero_idle', heroX, heroY + 6, 1.85);

    ctx.restore();
  }

  _drawPixelPath(ctx, x1, y1, x2, y2, color) {
    const steps = 10;
    ctx.fillStyle = color;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = Math.round(x1 + (x2 - x1) * t);
      const py = Math.round(y1 + (y2 - y1) * t);
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }

  _drawNode(ctx, x, y, floor, tag, borderCol, pulse, elapsedMs) {
    const sz = pulse ? 24 + (Math.floor(elapsedMs / 200) % 2) * 2 : 22;
    const half = Math.round(sz / 2);

    ctx.fillStyle = '#070b10';
    ctx.fillRect(x - half - 2, y - half - 2, sz + 4, sz + 4);
    ctx.fillStyle = '#16212b';
    ctx.fillRect(x - half, y - half, sz, sz);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - half, y - half, sz, sz);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(floor), x, y + 4);

    if (tag) {
      ctx.fillStyle = borderCol;
      ctx.font = '900 9px "Courier New", monospace';
      ctx.fillText(tag, x, y - half - 5);
    }
  }
}
