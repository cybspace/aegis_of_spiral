/**
 * Sumi-e Ink, Rice Paper & Gold Leaf 2.5D Scroll Arena Renderer.
 * - 3 Distinct Biome Scrolls (Emerald Rice Paper 1–10, Scorched Ochre Foundry 11–20,
 *   Midnight Gold Silk Gardens 21–30).
 * - Tall expressive ink-brush warriors & yokai/oni enemies in cinematic Side-View.
 * - Calligraphic crimson/gold/purple brush telegraphs + converging timing seals.
 */

import { computeIsoLayout, gridToScreen } from './iso.js';
import { drawSumiCompanion, drawSumiEnemy, drawSumiShieldbearer } from './sumi-characters.js';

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

  _getScrollBackdrop(biomeId) {
    const existing = this.scrollCache.get(biomeId);
    if (existing) return existing;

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

    this.scrollCache.set(biomeId, c);
    return c;
  }

  render(engine, dtMs) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.visualTimeMs += dtMs;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const biomeId = engine.getEncounter()?.biomeId || 'forest';
    const scroll = this._getScrollBackdrop(biomeId);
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
        drawSumiShieldbearer(ctx, pos.x, pos.y, this.visualTimeMs, ent.data);
      } else if (ent.kind === 'companion') {
        const pos = gridToScreen(ent.data.gx, ent.data.gy, 0, this.layout);
        drawSumiCompanion(
          ctx,
          pos.x,
          pos.y,
          this.visualTimeMs,
          ent.data,
          engine.isCompanionUnisonReady(ent.data.id),
        );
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
        drawSumiEnemy(ctx, pos.x, pos.y, this.visualTimeMs, e, engine.targetId === e.id);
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
