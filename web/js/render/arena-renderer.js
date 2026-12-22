/**
 * Sumi-e Ink, Rice Paper & Gold Leaf 2.5D Scroll Arena Renderer.
 * - 3 Distinct Biome Scrolls (Emerald Rice Paper 1–10, Scorched Ochre Foundry 11–20,
 *   Midnight Gold Silk Gardens 21–30).
 * - Tall expressive ink-brush warriors & yokai/oni enemies in cinematic Side-View.
 * - Calligraphic crimson/gold/purple brush telegraphs + converging timing seals.
 */

import { computeIsoLayout, gridToScreen } from './iso.js';
import {
  drawJrpgCompanion,
  drawJrpgEnemy,
  drawJrpgShieldbearer,
  preloadJrpgSprites,
} from './jrpg-sprites.js';
import { drawSumiCompanion, drawSumiEnemy, drawSumiShieldbearer } from './sumi-characters.js';
import { themeManager } from './theme-manager.js';

export class ArenaRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./particles.js').EffectsManager} fx
   */
  constructor(canvas, fx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fx = fx;
    this.width = 360;
    this.height = 300;
    this.dpr = 1;
    this.layout = computeIsoLayout(this.width, this.height);
    this.visualTimeMs = 0;
    /** @type {Array<{ id: string, x: number, y: number, r: number }>} */
    this.enemyHitboxes = [];
    /** @type {Map<string, HTMLCanvasElement>} */
    this.scrollCache = new Map();
    preloadJrpgSprites();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(260, rect.width);
    this.height = Math.max(200, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.layout = computeIsoLayout(this.width, this.height);
    this.scrollCache.clear();
  }

  pickEnemyAt(x, y) {
    let bestId = null;
    let bestDist = Infinity;
    for (const box of this.enemyHitboxes) {
      const d = Math.hypot(x - box.x, y - box.y);
      if (d <= box.r && d < bestDist) {
        bestDist = d;
        bestId = box.id;
      }
    }
    return bestId;
  }

  _getScrollBackdrop(biomeId, theme = 'jrpg') {
    const cacheKey = `${theme}:${biomeId}`;
    const existing = this.scrollCache.get(cacheKey);
    if (existing) return existing;

    if (theme === 'jrpg') {
      const jrpgCanvas = this._buildJrpgBackdrop(biomeId);
      this.scrollCache.set(cacheKey, jrpgCanvas);
      return jrpgCanvas;
    }

    const c = document.createElement('canvas');
    c.width = Math.round(this.width);
    c.height = Math.round(this.height);
    const g = c.getContext('2d');
    if (!g) return c;

    const W = c.width;
    const H = c.height;
    const gY = this.layout.groundY;

    // 1. Scroll Paper / Silk Base Gradient
    const bg = g.createLinearGradient(0, 0, 0, H);
    if (biomeId === 'foundry') {
      bg.addColorStop(0, '#edd9bc');
      bg.addColorStop(0.6, '#d9b589');
      bg.addColorStop(1, '#ba8c5e');
    } else if (biomeId === 'gardens') {
      bg.addColorStop(0, '#141726');
      bg.addColorStop(0.6, '#1e2136');
      bg.addColorStop(1, '#11121c');
    } else {
      // Biome 1: Warm Rice Paper Scroll (Emerald Pass)
      bg.addColorStop(0, '#f4ecd8');
      bg.addColorStop(0.6, '#e7dabf');
      bg.addColorStop(1, '#d5c29d');
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Subtle rice-paper / woven-silk texture fibers
    for (let i = 0; i < 260; i++) {
      g.fillStyle =
        biomeId === 'gardens'
          ? (i % 2 ? 'rgba(250,204,21,0.035)' : 'rgba(255,255,255,0.025)')
          : (i % 2 ? 'rgba(90,70,40,0.05)' : 'rgba(255,250,240,0.09)');
      g.fillRect((i * 73) % W, (i * 119) % H, 16 + (i % 26), 1.5);
    }

    // 2. Vermilion / Gold Sun Disc
    g.fillStyle =
      biomeId === 'gardens'
        ? 'rgba(234, 179, 8, 0.85)'
        : biomeId === 'foundry'
          ? 'rgba(180, 83, 9, 0.82)'
          : 'rgba(198, 40, 40, 0.86)';
    g.beginPath();
    g.arc(W * 0.77, H * 0.28, Math.min(46, W * 0.115), 0, Math.PI * 2);
    g.fill();

    // 3. Layered Sumi-e Ink-Wash Mountain Ranges
    const drawMtn = (pts, color) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, gY + 30);
      pts.forEach(([nx, ny]) => g.lineTo(nx * W, ny * H));
      g.lineTo(W, gY + 30);
      g.closePath();
      g.fill();
    };
    const mtnCol1 =
      biomeId === 'gardens' ? 'rgba(148, 163, 184, 0.16)' : 'rgba(24, 21, 18, 0.16)';
    const mtnCol2 =
      biomeId === 'gardens' ? 'rgba(15, 23, 42, 0.55)' : 'rgba(24, 21, 18, 0.28)';

    drawMtn([[0, 0.54], [0.22, 0.28], [0.42, 0.48], [0.64, 0.2], [0.85, 0.44], [1, 0.34]], mtnCol1);
    drawMtn([[0, 0.64], [0.28, 0.4], [0.5, 0.58], [0.76, 0.36], [1, 0.56]], mtnCol2);

    // 4. Overhanging Calligraphic Pine Branch (Forest & Gardens) / Iron Arch (Foundry)
    if (biomeId !== 'foundry') {
      g.strokeStyle = biomeId === 'gardens' ? '#d4af37' : '#1b1815';
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-8, H * 0.16);
      g.quadraticCurveTo(W * 0.2, H * 0.22, W * 0.36, H * 0.18);
      g.stroke();

      g.fillStyle = biomeId === 'gardens' ? '#1e3a34' : '#1b2e21';
      for (const [fx, fy, rx] of [[0.14, 0.15, 22], [0.25, 0.14, 19], [0.34, 0.17, 17], [0.06, 0.19, 18]]) {
        g.beginPath();
        g.ellipse(W * fx, H * fy, rx, rx * 0.44, -0.2, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 5. Bold Ink-Brush Horizon Stage Ground
    g.fillStyle = '#181512';
    g.beginPath();
    g.moveTo(0, gY - 22);
    g.quadraticCurveTo(W * 0.5, gY - 34, W, gY - 20);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();
    g.fill();

    g.strokeStyle =
      biomeId === 'foundry' ? '#b45309' : biomeId === 'gardens' ? '#d4af37' : '#2f5737';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(0, gY - 22);
    g.quadraticCurveTo(W * 0.5, gY - 34, W, gY - 20);
    g.stroke();

    this.scrollCache.set(cacheKey, c);
    return c;
  }

  _buildJrpgBackdrop(biomeId) {
    const c = document.createElement('canvas');
    c.width = Math.round(this.width);
    c.height = Math.round(this.height);
    const g = c.getContext('2d');
    if (!g) return c;

    const W = c.width;
    const H = c.height;
    const gY = this.layout.groundY;

    if (biomeId === 'foundry') {
      // Biome 2: Steampunk Stone & Brass Forge Cavern
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#181317');
      sky.addColorStop(0.55, '#2b1e1c');
      sky.addColorStop(1, '#1a1412');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      // Stone brick wall arches & furnace glow
      for (let i = 0; i < 4; i++) {
        const ax = (W / 4) * i + W * 0.125;
        const glow = g.createRadialGradient(ax, gY - 56, 6, ax, gY - 56, 56);
        glow.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
        glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
        g.fillStyle = glow;
        g.fillRect(ax - 60, gY - 120, 120, 110);

        // Arch opening
        g.fillStyle = '#120d0e';
        g.beginPath();
        g.arc(ax, gY - 58, 22, Math.PI, 0);
        g.lineTo(ax + 22, gY - 16);
        g.lineTo(ax - 22, gY - 16);
        g.closePath();
        g.fill();

        // Glowing furnace bars inside arch
        g.fillStyle = 'rgba(249, 115, 22, 0.72)';
        g.fillRect(ax - 12, gY - 46, 24, 24);
        g.fillStyle = '#1c1917';
        for (let b = -8; b <= 8; b += 6) {
          g.fillRect(ax + b, gY - 46, 2, 24);
        }
      }

      // Giant background brass gears
      g.strokeStyle = 'rgba(180, 130, 62, 0.25)';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(W * 0.84, H * 0.26, 42, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(W * 0.16, H * 0.22, 30, 0, Math.PI * 2);
      g.stroke();

      // Stone flagstone forge stage
      const floor = g.createLinearGradient(0, gY - 26, 0, H);
      floor.addColorStop(0, '#44362f');
      floor.addColorStop(0.25, '#332823');
      floor.addColorStop(1, '#1e1715');
      g.fillStyle = floor;
      g.fillRect(0, gY - 24, W, H - (gY - 24));

      // Flagstone perspective grid lines & brass edge trim
      g.strokeStyle = 'rgba(15, 11, 10, 0.55)';
      g.lineWidth = 1.5;
      for (let row = 0; row < 5; row++) {
        const ry = gY - 14 + row * 22;
        g.beginPath(); g.moveTo(0, ry); g.lineTo(W, ry); g.stroke();
      }
      for (let col = 0; col <= 8; col++) {
        const cx = (col / 8) * W;
        g.beginPath(); g.moveTo(cx, gY - 24); g.lineTo(cx + (cx - W * 0.5) * 0.35, H); g.stroke();
      }
      g.fillStyle = '#b45309';
      g.fillRect(0, gY - 26, W, 3);
    } else if (biomeId === 'gardens') {
      // Biome 3: Starlit Crystal Sky Sanctuary
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0f1734');
      sky.addColorStop(0.52, '#1d2d5c');
      sky.addColorStop(1, '#141b33');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      // Starfield & Crystal Dome Rib Arches
      for (let i = 0; i < 36; i++) {
        const sx = (i * 59 + 17) % W;
        const sy = (i * 37 + 11) % Math.max(40, Math.round(gY - 35));
        g.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.75)' : 'rgba(224, 242, 254, 0.55)';
        g.fillRect(sx, sy, i % 4 === 0 ? 2.5 : 1.5, i % 4 === 0 ? 2.5 : 1.5);
      }

      // Luminous False Sun Crystal floating under dome
      const sunGlow = g.createRadialGradient(W * 0.74, H * 0.24, 6, W * 0.74, H * 0.24, 72);
      sunGlow.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
      sunGlow.addColorStop(0.35, 'rgba(250, 204, 21, 0.35)');
      sunGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      g.fillStyle = sunGlow;
      g.beginPath(); g.arc(W * 0.74, H * 0.24, 72, 0, Math.PI * 2); g.fill();

      g.fillStyle = '#fef08a';
      g.beginPath();
      g.moveTo(W * 0.74, H * 0.24 - 16);
      g.lineTo(W * 0.74 + 10, H * 0.24);
      g.lineTo(W * 0.74, H * 0.24 + 16);
      g.lineTo(W * 0.74 - 10, H * 0.24);
      g.closePath();
      g.fill();

      // Ivory Temple Columns in background
      for (const px of [W * 0.1, W * 0.35, W * 0.65, W * 0.9]) {
        g.fillStyle = 'rgba(203, 213, 225, 0.16)';
        g.fillRect(px - 10, H * 0.14, 20, gY - H * 0.14 - 18);
        g.fillStyle = 'rgba(250, 204, 21, 0.32)';
        g.fillRect(px - 14, H * 0.14, 28, 5);
      }

      // Marble Sanctuary Floor with gold inlay
      const floor = g.createLinearGradient(0, gY - 24, 0, H);
      floor.addColorStop(0, '#334166');
      floor.addColorStop(0.35, '#222c4a');
      floor.addColorStop(1, '#141a30');
      g.fillStyle = floor;
      g.fillRect(0, gY - 24, W, H - (gY - 24));

      g.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      g.lineWidth = 1.5;
      for (let col = 0; col <= 8; col++) {
        const cx = (col / 8) * W;
        g.beginPath(); g.moveTo(cx, gY - 24); g.lineTo(cx + (cx - W * 0.5) * 0.4, H); g.stroke();
      }
      g.fillStyle = '#eab308';
      g.fillRect(0, gY - 26, W, 3);
    } else {
      // Biome 1: Lush Sunlit Emerald Pass (Classic HD-2D JRPG Forest & Mountain Trail!)
      const sky = g.createLinearGradient(0, 0, 0, gY);
      sky.addColorStop(0, '#3b82b8');
      sky.addColorStop(0.55, '#7cc0d8');
      sky.addColorStop(1, '#cde8d5');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);

      // Soft warm fantasy sun glow & sunlit clouds
      const sun = g.createRadialGradient(W * 0.78, H * 0.2, 6, W * 0.78, H * 0.2, 68);
      sun.addColorStop(0, 'rgba(255, 251, 224, 0.92)');
      sun.addColorStop(0.4, 'rgba(253, 224, 71, 0.28)');
      sun.addColorStop(1, 'rgba(253, 224, 71, 0)');
      g.fillStyle = sun;
      g.beginPath(); g.arc(W * 0.78, H * 0.2, 68, 0, Math.PI * 2); g.fill();

      g.fillStyle = 'rgba(255, 255, 255, 0.52)';
      for (const [cx, cy, r] of [[0.2, 0.17, 22], [0.27, 0.16, 17], [0.58, 0.14, 19], [0.64, 0.15, 14]]) {
        g.beginPath(); g.ellipse(W * cx, H * cy, r * 1.6, r * 0.65, 0, 0, Math.PI * 2); g.fill();
      }

      // Distant misty mountain range
      const drawPeak = (pts, color) => {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(0, gY);
        pts.forEach(([nx, ny]) => g.lineTo(nx * W, ny * H));
        g.lineTo(W, gY);
        g.closePath();
        g.fill();
      };
      drawPeak([[0, 0.56], [0.18, 0.3], [0.38, 0.48], [0.62, 0.24], [0.82, 0.44], [1, 0.34]], '#537e96');
      drawPeak([[0, 0.64], [0.26, 0.42], [0.5, 0.56], [0.76, 0.36], [1, 0.52]], '#356657');

      // Pine forest treeline silhouettes
      g.fillStyle = '#1e4635';
      for (let x = -10; x < W + 20; x += 26) {
        const th = 42 + ((x * 13) % 28);
        g.beginPath();
        g.moveTo(x, gY - 22 - th);
        g.lineTo(x - 16, gY - 18);
        g.lineTo(x + 16, gY - 18);
        g.closePath();
        g.fill();
      }

      // Warm sunlit diagonal god-rays
      g.save();
      g.fillStyle = 'rgba(254, 249, 195, 0.11)';
      for (const rx of [0.15, 0.45, 0.72]) {
        g.beginPath();
        g.moveTo(W * rx, 0);
        g.lineTo(W * rx + 34, 0);
        g.lineTo(W * rx - 24, gY);
        g.lineTo(W * rx - 58, gY);
        g.closePath();
        g.fill();
      }
      g.restore();

      // Mossy meadow & cobblestone RPG battle stage
      const turf = g.createLinearGradient(0, gY - 24, 0, H);
      turf.addColorStop(0, '#3e7b47');
      turf.addColorStop(0.24, '#2d5c38');
      turf.addColorStop(0.52, '#3d372e');
      turf.addColorStop(1, '#26211c');
      g.fillStyle = turf;
      g.fillRect(0, gY - 24, W, H - (gY - 24));

      // Worn cobblestone trail across battleground center
      g.fillStyle = 'rgba(130, 120, 102, 0.32)';
      g.beginPath();
      g.ellipse(W * 0.5, gY + 32, W * 0.48, 36, 0, 0, Math.PI * 2);
      g.fill();

      // Lush grass rim & tiny wildflowers along top edge
      g.fillStyle = '#58a355';
      g.fillRect(0, gY - 25, W, 4);
      for (let i = 0; i < 14; i++) {
        const fx = (i * 43 + 18) % W;
        const fy = gY - 14 + (i % 3) * 6;
        g.fillStyle = i % 2 ? '#fde047' : '#fef3c7';
        g.fillRect(fx, fy, 3, 3);
      }
    }

    return c;
  }

  render(engine, dtMs) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.visualTimeMs += dtMs;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const theme = themeManager.getTheme();
    const isJrpg = theme === 'jrpg';
    const biomeId = engine.getEncounter()?.biomeId || 'forest';
    const scroll = this._getScrollBackdrop(biomeId, theme);
    ctx.drawImage(scroll, 0, 0, this.width, this.height);

    // Subtle atmospheric mood overlay for Overdrive / Frost Chains
    if (engine.hero.overdriveMs > 0) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
      ctx.fillRect(0, 0, this.width, this.height);
    } else if (engine.frostSlowMs > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Drifting calligraphy petals / golden dust motes
    this._drawAmbientMotes(ctx, biomeId, engine.frostSlowMs > 0);

    const shake = this.fx.getShakeOffset();
    ctx.translate(shake.x, shake.y);

    // 1. Floor shockwaves
    this.fx.renderFloorWaves(ctx, this.layout);

    // 2. Depth-sorted actors (companions, hero, prism, enemies)
    /** @type {Array<{ kind: string, sort: number, data: any }>} */
    const entities = [{ kind: 'hero', sort: engine.hero.gy + 0.05, data: engine.hero }];

    for (const comp of Object.values(engine.companions)) {
      if (comp.unlocked) entities.push({ kind: 'companion', sort: comp.gy, data: comp });
    }
    if (engine.prism.active) {
      entities.push({ kind: 'prism', sort: engine.prism.gy, data: engine.prism });
    }
    for (const enemy of engine.enemies) {
      if (enemy.state !== 'dead') entities.push({ kind: 'enemy', sort: enemy.gy, data: enemy });
    }
    entities.sort((a, b) => a.sort - b.sort);

    this.enemyHitboxes = [];
    for (const ent of entities) {
      if (ent.kind === 'hero') {
        const pos = gridToScreen(ent.data.gx, ent.data.gy, 0, this.layout);
        if (isJrpg) drawJrpgShieldbearer(ctx, pos.x, pos.y, this.visualTimeMs, ent.data);
        else drawSumiShieldbearer(ctx, pos.x, pos.y, this.visualTimeMs, ent.data);
      } else if (ent.kind === 'companion') {
        const pos = gridToScreen(ent.data.gx, ent.data.gy, 0, this.layout);
        if (isJrpg) {
          drawJrpgCompanion(
            ctx,
            pos.x,
            pos.y,
            this.visualTimeMs,
            ent.data,
            engine.isCompanionUnisonReady(ent.data.id),
          );
        } else {
          drawSumiCompanion(
            ctx,
            pos.x,
            pos.y,
            this.visualTimeMs,
            ent.data,
            engine.isCompanionUnisonReady(ent.data.id),
          );
        }
      } else if (ent.kind === 'prism') {
        this._drawCrystalPrism(ctx, ent.data);
      } else {
        const e = ent.data;
        const pos = gridToScreen(e.gx, e.gy, 0, this.layout);
        this.enemyHitboxes.push({
          id: e.id,
          x: pos.x,
          y: pos.y - (e.isBoss ? 86 : 54),
          r: Math.max(48, e.radius + 16),
        });
        if (isJrpg) drawJrpgEnemy(ctx, pos.x, pos.y, this.visualTimeMs, e, engine.targetId === e.id);
        else drawSumiEnemy(ctx, pos.x, pos.y, this.visualTimeMs, e, engine.targetId === e.id);
      }
    }

    // 3. Calligraphic brush telegraphs & converging gold timing rings
    this._drawSumiTelegraphs(ctx, engine);

    // 4. Beams, clash stars, ink splatters, floating text & screen flash
    this.fx.renderForeground(ctx, this.layout, this.width, this.height);

    ctx.restore();
  }

  _drawAmbientMotes(ctx, biomeId, frosted) {
    const col = frosted
      ? '#bae6fd'
      : biomeId === 'gardens'
        ? '#facc15'
        : biomeId === 'foundry'
          ? '#fb923c'
          : '#2f5737';
    ctx.fillStyle = col;
    for (let i = 0; i < 8; i++) {
      const px = ((i * 61 + this.visualTimeMs * (0.015 + (i % 3) * 0.005)) % (this.width + 20)) - 10;
      const py = 20 + ((i * 31) % Math.max(60, this.height * 0.6)) + Math.sin(this.visualTimeMs * 0.003 + i) * 8;
      ctx.globalAlpha = 0.28 + Math.sin(this.visualTimeMs * 0.004 + i) * 0.2;
      ctx.beginPath();
      ctx.ellipse(px, py, 3.5, 1.8, i * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawCrystalPrism(ctx, prism) {
    const pos = gridToScreen(prism.gx, prism.gy, 42 + Math.sin(this.visualTimeMs * 0.006) * 6, this.layout);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(15, 0); ctx.lineTo(0, 24); ctx.lineTo(-15, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();

    const ratio = prism.remainingMs / (prism.maxMs || 6000);
    ctx.fillStyle = '#181512'; ctx.fillRect(-18, 28, 36, 5);
    ctx.fillStyle = '#facc15'; ctx.fillRect(-17, 29, 34 * ratio, 3);
    ctx.restore();
  }

  _drawSumiTelegraphs(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 68, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, enemy.isBoss ? 92 : 62, this.layout);

      const rem = Math.max(0, tel.remainingMs);
      const progress = 1 - rem / tel.totalWindupMs;
      const isRed = tel.type === 'red';
      const isPurple = tel.type === 'purple';
      const inPerfect = rem <= engine.timing.perfectGuardWindowMs;
      const canParryRed = isRed && engine.hero.overdriveMs > 0;

      // Sweeping brush arc warning line toward target
      let dest = heroPos;
      if (isPurple && tel.targetAllyId && engine.companions[tel.targetAllyId]) {
        const ally = engine.companions[tel.targetAllyId];
        dest = gridToScreen(ally.gx, ally.gy, 64, this.layout);
      }

      ctx.save();
      ctx.strokeStyle = isRed ? '#dc2626' : isPurple ? '#9333ea' : '#b45309';
      ctx.globalAlpha = 0.25 + progress * 0.5;
      ctx.lineWidth = inPerfect ? 4.5 : 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(ePos.x - 24, ePos.y);
      ctx.lineTo(dest.x + 18, dest.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Converging Calligraphic Seal Ring around the enemy
      const innerR = 22;
      const outerR = innerR + (1 - progress) * 48;

      ctx.strokeStyle = isRed
        ? (canParryRed ? '#facc15' : '#dc2626')
        : isPurple
          ? '#a855f7'
          : (inPerfect ? '#fde047' : '#d4af37');
      ctx.lineWidth = inPerfect ? 5 : 3;
      ctx.beginPath();
      ctx.arc(ePos.x - 16, ePos.y, innerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isRed
        ? (inPerfect && canParryRed ? '#ffffff' : '#ef4444')
        : isPurple
          ? (inPerfect ? '#ffffff' : '#c084fc')
          : (inPerfect ? '#ffffff' : '#181512');
      ctx.lineWidth = inPerfect ? 4.5 : 3.5;
      ctx.beginPath();
      ctx.arc(ePos.x - 16, ePos.y, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Crimson ink splatters on RED unblockable casts!
      if (isRed) {
        ctx.fillStyle = '#dc2626';
        for (let i = 0; i < 4; i++) {
          const a = progress * 4 + i * 1.57;
          ctx.beginPath();
          ctx.arc(ePos.x - 16 + Math.cos(a) * (outerR + 8), ePos.y + Math.sin(a) * (outerR + 8), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Bright Gold Leaf Halo on Shieldbearer during the exact 200ms Perfect Guard window!
      if (inPerfect && (!isRed || canParryRed)) {
        ctx.strokeStyle = isPurple ? '#c084fc' : '#fde047';
        ctx.lineWidth = 5;
        ctx.shadowColor = isPurple ? '#9333ea' : '#facc15';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(heroPos.x + 22, heroPos.y, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Label above timing ring
      ctx.font = '900 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(20, 17, 14, 0.92)';
      let label = '';
      let fill = '#fde047';
      if (isRed) {
        label = canParryRed ? 'ПАРИРУЙ!' : 'КРАСНЫЙ · СБЕЙ!';
        fill = canParryRed ? '#fef08a' : '#fca5a5';
      } else if (isPurple) {
        label = 'ЛУЧ · ОТРАЗИ!';
        fill = '#e9d5ff';
      } else if (tel.totalHits > 1) {
        label = `СЕРИЯ ${tel.hitIndex}/${tel.totalHits}`;
      }
      if (label) {
        ctx.strokeText(label, ePos.x - 16, ePos.y - innerR - 14);
        ctx.fillStyle = fill;
        ctx.fillText(label, ePos.x - 16, ePos.y - innerR - 14);
      }

      ctx.restore();
    }
  }
}
