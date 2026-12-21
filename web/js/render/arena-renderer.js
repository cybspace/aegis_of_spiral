/**
 * 16-bit Pixel-Art Highland Forest & Mountain Isometric Arena Renderer.
 * - Pre-rendered pixel-art backdrop (banded sky, snow-capped mountains, layered pine forest).
 * - Lush grassy isometric diorama plateau with earthen cliff edges, wildflowers, stone path,
 *   and framing pixel pine trees & mossy boulders.
 * - Larger, richly detailed 24x24 heroes & 32x26 boss with crisp nearest-neighbor scaling.
 */

import { COMPANION_BY_ID } from '../data/heroes.js';
import { computeIsoLayout, GRID_SIZE, gridToScreen, traceIsoDiamond } from './iso.js';
import { sharedSpriteBank } from './pixel-sprites.js';

/**
 * Build a crisp low-res pixel-art mountain & pine forest backdrop canvas
 * to be scaled up with nearest-neighbor (imageSmoothingEnabled = false).
 * @param {'normal' | 'overdrive' | 'frost'} mood
 */
function createPixelBackdrop(biomeId, mood) {
  const w = 160;
  const h = 110;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // 1. Banded pixel sky per biome & combat mood
  let skyBands = ['#102138', '#173352', '#1f4a6b', '#2d6a82', '#4c8f96', '#84b8a8'];
  if (biomeId === 'foundry') {
    skyBands = ['#1a1014', '#2e1819', '#4f241c', '#7c371f', '#b45309', '#d97706'];
  } else if (biomeId === 'gardens') {
    skyBands = ['#140f29', '#25194a', '#3d246c', '#5b2f82', '#9d4d82', '#e0a96d'];
  }
  if (mood === 'overdrive') {
    skyBands = ['#1c1428', '#351c30', '#5e2b24', '#9c4c26', '#d97706', '#fbbf24'];
  } else if (mood === 'frost') {
    skyBands = ['#0b1629', '#10243f', '#17375c', '#1e4e7a', '#2c6d99', '#67a9cf'];
  }

  const bandH = Math.ceil(68 / skyBands.length);
  skyBands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(0, i * bandH, w, bandH);
  });

  // Sun / False Sun Crystal
  ctx.fillStyle = mood === 'frost' ? '#e0f2fe' : '#fef08a';
  ctx.fillRect(118, 16, 10, 10);
  ctx.fillStyle = mood === 'frost' ? 'rgba(186,230,253,0.35)' : 'rgba(254,240,138,0.32)';
  ctx.fillRect(115, 13, 16, 16);

  // Clouds
  const cloudColor =
    biomeId === 'foundry' ? '#fdba74' : biomeId === 'gardens' ? '#f5d0fe' : '#dbeafe';
  const drawCloud = (cx, cy, len) => {
    ctx.fillStyle = cloudColor;
    ctx.fillRect(cx, cy, len, 3);
    ctx.fillRect(cx + 3, cy - 2, Math.max(4, len - 6), 2);
  };
  drawCloud(14, 14, 22);
  drawCloud(56, 22, 18);
  drawCloud(92, 11, 20);

  // 2. Jagged mountain peaks
  const drawMountain = (peakX, peakY, halfW, shadeL, shadeR, snowCol) => {
    for (let row = 0; row <= 84 - peakY; row++) {
      const y = peakY + row;
      const span = Math.floor((row / (84 - peakY)) * halfW);
      ctx.fillStyle = shadeL;
      ctx.fillRect(peakX - span, y, span + 1, 1);
      ctx.fillStyle = shadeR;
      ctx.fillRect(peakX + 1, y, span, 1);
      if (row < 11) {
        const snowSpan = Math.max(1, span - (row % 2));
        ctx.fillStyle = snowCol;
        ctx.fillRect(peakX - snowSpan, y, snowSpan + 1, 1);
      }
    }
  };

  const mtnL =
    biomeId === 'foundry' ? '#5c3b2e' : biomeId === 'gardens' ? '#524375' : '#3a556e';
  const mtnR =
    biomeId === 'foundry' ? '#36211a' : biomeId === 'gardens' ? '#2c2247' : '#23364b';
  const snow = biomeId === 'foundry' ? '#fed7aa' : biomeId === 'gardens' ? '#fef08a' : '#f1f5f9';

  drawMountain(26, 24, 34, mtnL, mtnR, snow);
  drawMountain(76, 18, 42, mtnL, mtnR, snow);
  drawMountain(134, 26, 36, mtnL, mtnR, snow);

  // 3. Mid-ground ridge (pine forest / foundry spires / garden cypresses)
  const ridgeFar =
    mood === 'frost'
      ? '#17384d'
      : biomeId === 'foundry'
        ? '#3b241d'
        : biomeId === 'gardens'
          ? '#1e4238'
          : '#1b4738';
  const ridgeMid =
    mood === 'frost'
      ? '#112a3d'
      : biomeId === 'foundry'
        ? '#261714'
        : biomeId === 'gardens'
          ? '#15302a'
          : '#143828';
  const ridgeNear =
    mood === 'frost'
      ? '#0c1f30'
      : biomeId === 'foundry'
        ? '#18100e'
        : biomeId === 'gardens'
          ? '#0f221e'
          : '#0e281d';

  ctx.fillStyle = ridgeFar;
  for (let x = 0; x < w; x += 2) {
    const hgt = 48 + Math.round(Math.sin(x * 0.08) * 5 + Math.cos(x * 0.21) * 3);
    ctx.fillRect(x, hgt, 2, h - hgt);
  }

  ctx.fillStyle = ridgeMid;
  for (let x = 2; x < w; x += 7) {
    const baseY = 60 + ((x * 13) % 7);
    const treeH = 12 + ((x * 5) % 6);
    for (let r = 0; r < treeH; r++) {
      const half = biomeId === 'foundry' ? 2 : Math.floor((r / treeH) * 4);
      ctx.fillRect(x - half, baseY - treeH + r, half * 2 + 1, 1);
    }
  }
  ctx.fillRect(0, 62, w, h - 62);
  ctx.fillStyle = ridgeNear;
  ctx.fillRect(0, 74, w, h - 74);

  return c;
}

export class ArenaRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./particles.js').EffectsManager} fx
   */
  constructor(canvas, fx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fx = fx;
    this.sprites = sharedSpriteBank;
    this.width = 360;
    this.height = 290;
    this.dpr = 1;
    this.layout = computeIsoLayout(this.width, this.height);
    this.visualTimeMs = 0;
    /** @type {Array<{ id: string, x: number, y: number, r: number }>} */
    this.enemyHitboxes = [];

    /** @type {Map<string, HTMLCanvasElement>} */
    this.backdropCache = new Map();
  }

  _getBackdrop(biomeId, mood) {
    const key = `${biomeId}_${mood}`;
    let bg = this.backdropCache.get(key);
    if (!bg) {
      bg = createPixelBackdrop(biomeId, mood);
      this.backdropCache.set(key, bg);
    }
    return bg;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(240, rect.width);
    this.height = Math.max(190, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.layout = computeIsoLayout(this.width, this.height);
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

  _heroScale() {
    // Bigger, crisper 24x24 heroes (~60-72px tall on mobile!)
    return this.width < 360 ? 2.5 : 3;
  }

  render(engine, dtMs) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.visualTimeMs += dtMs;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.imageSmoothingEnabled = false;

    // 1. Pixel-art mountain & forest backdrop per Biome (square-pixel cover crop!)
    const biomeId = engine.getEncounter()?.biomeId || 'forest';
    const mood =
      engine.hero.overdriveMs > 0 ? 'overdrive' : engine.frostSlowMs > 0 ? 'frost' : 'normal';
    const bg = this._getBackdrop(biomeId, mood);
    const scaleBg = Math.max(this.width / bg.width, this.height / bg.height);
    const drawW = Math.ceil(bg.width * scaleBg);
    const drawH = Math.ceil(bg.height * scaleBg);
    const drawX = Math.round((this.width - drawW) * 0.5);
    const drawY = Math.round((this.height - drawH) * 0.35);
    ctx.drawImage(bg, drawX, drawY, drawW, drawH);

    // Subtle drifting sunlit forest fireflies / pollen pixels
    this._drawAmbientFireflies(ctx, mood);

    const shake = this.fx.getShakeOffset();
    ctx.translate(shake.x, shake.y);

    // 2. Grassy highland isometric plateau
    this._drawForestFloor(ctx, engine);

    // 3. Framing background pine trees & mossy boulders (far top edge behind fighters)
    this._drawSceneryProps(ctx);

    // 4. Floor shockwaves
    this.fx.renderFloorWaves(ctx, this.layout);

    // 5. Telegraph trajectory beams
    this._drawGroundTelegraphLines(ctx, engine);

    // 6. Depth-sorted actors (hero, companions, prism, enemies)
    /** @type {Array<{ kind: string, sort: number, data: any }>} */
    const entities = [{ kind: 'hero', sort: engine.hero.gx + engine.hero.gy, data: engine.hero }];

    for (const comp of Object.values(engine.companions)) {
      if (comp.unlocked) {
        entities.push({ kind: 'companion', sort: comp.gx + comp.gy, data: comp });
      }
    }

    if (engine.prism.active) {
      entities.push({ kind: 'prism', sort: engine.prism.gx + engine.prism.gy, data: engine.prism });
    }

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'dead') {
        entities.push({ kind: 'enemy', sort: enemy.gx + enemy.gy, data: enemy });
      }
    }

    entities.sort((a, b) => a.sort - b.sort);

    this.enemyHitboxes = [];
    for (const ent of entities) {
      if (ent.kind === 'hero') this._drawHero(ctx, engine);
      else if (ent.kind === 'companion') this._drawCompanion(ctx, engine, ent.data);
      else if (ent.kind === 'prism') this._drawPrism(ctx, ent.data);
      else this._drawEnemy(ctx, engine, ent.data);
    }

    // 7. Timing rings (crisp high-contrast pixel-framed rings above sprites)
    this._drawTimingRings(ctx, engine);

    // 8. Beams, pixel particles, floating text & screen flash
    this.fx.renderForeground(ctx, this.layout, this.width, this.height);

    ctx.restore();
  }

  _drawAmbientFireflies(ctx, mood) {
    const col = mood === 'frost' ? '#a5f3fc' : mood === 'overdrive' ? '#fef08a' : '#bef264';
    ctx.fillStyle = col;
    for (let i = 0; i < 8; i++) {
      const px = ((i * 53 + this.visualTimeMs * (0.012 + (i % 3) * 0.004)) % (this.width + 20)) - 10;
      const py = 24 + (i * 23) % Math.max(40, this.height * 0.55) + Math.sin(this.visualTimeMs * 0.002 + i) * 5;
      ctx.globalAlpha = 0.3 + Math.sin(this.visualTimeMs * 0.004 + i * 2) * 0.25;
      ctx.fillRect(Math.round(px), Math.round(py), 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  _drawForestFloor(ctx, engine) {
    const layout = this.layout;
    const isFrosted = engine.frostSlowMs > 0;
    const biomeId = engine.getEncounter()?.biomeId || 'forest';

    // Earthen & stone cliff sides beneath the isometric glade
    const pRight = gridToScreen(GRID_SIZE, 0, 0, layout);
    const pBottom = gridToScreen(GRID_SIZE, GRID_SIZE, 0, layout);
    const pLeft = gridToScreen(0, GRID_SIZE, 0, layout);

    // Left cliff face (soil + rock lip)
    ctx.fillStyle = '#5c3a21';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 10);
    ctx.lineTo(pLeft.x, pLeft.y + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3b2618';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y + 10);
    ctx.lineTo(pBottom.x, pBottom.y + 10);
    ctx.lineTo(pBottom.x, pBottom.y + 22);
    ctx.lineTo(pLeft.x, pLeft.y + 22);
    ctx.closePath();
    ctx.fill();

    // Right cliff face (deeper shadow rock)
    ctx.fillStyle = '#3f2919';
    ctx.beginPath();
    ctx.moveTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 10);
    ctx.lineTo(pRight.x, pRight.y + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#261a12';
    ctx.beginPath();
    ctx.moveTo(pRight.x, pRight.y + 10);
    ctx.lineTo(pBottom.x, pBottom.y + 10);
    ctx.lineTo(pBottom.x, pBottom.y + 22);
    ctx.lineTo(pRight.x, pRight.y + 22);
    ctx.closePath();
    ctx.fill();

    // Grass & mossy stone isometric tiles
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        traceIsoDiamond(ctx, gx + 0.5, gy + 0.5, 0.96, layout);
        const checker = (gx + gy) % 2 === 0;
        const isStonePath = (gx === 1 && gy === 2) || (gx === 2 && gy === 2) || (gx === 3 && gy === 1);

        if (isFrosted && gx >= 2) {
          ctx.fillStyle = checker ? '#2d6a7a' : '#255868';
        } else if (biomeId === 'foundry') {
          ctx.fillStyle = isStonePath
            ? (checker ? '#8c5a32' : '#734828')
            : (checker ? '#475569' : '#3b4758');
        } else if (biomeId === 'gardens') {
          ctx.fillStyle = isStonePath
            ? (checker ? '#9488b8' : '#7a6fa0')
            : (checker ? '#257d5a' : '#1e694b');
        } else if (isStonePath) {
          ctx.fillStyle = checker ? '#52606d' : '#45515e';
        } else {
          ctx.fillStyle = checker ? '#2e7d43' : '#256938';
        }
        ctx.fill();

        ctx.strokeStyle = isFrosted && gx >= 2
          ? 'rgba(165, 243, 252, 0.25)'
          : 'rgba(14, 38, 22, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Pixel grass tufts & tiny flowers on non-path grass tiles
        if (!isStonePath && !isFrosted && biomeId !== 'foundry') {
          const center = gridToScreen(gx + 0.5, gy + 0.5, 0, layout);
          const seed = gx * 7 + gy * 13;
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(Math.round(center.x - 6 + (seed % 5)), Math.round(center.y - 2), 2, 3);
          ctx.fillRect(Math.round(center.x + 4 - (seed % 4)), Math.round(center.y + 1), 2, 2);
          if (seed % 5 === 0) {
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(Math.round(center.x + 2), Math.round(center.y - 3), 2, 2);
          } else if (seed % 7 === 0) {
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(Math.round(center.x - 4), Math.round(center.y + 2), 2, 2);
          }
        }
      }
    }

    // Crisp Spiral vanguard rune under Shieldbearer
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 1, layout);
    ctx.save();
    ctx.strokeStyle =
      engine.hero.overdriveMs > 0
        ? 'rgba(250, 204, 21, 0.85)'
        : 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(Math.round(heroPos.x), Math.round(heroPos.y), 28, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawSceneryProps(ctx) {
    const scale = this.width < 360 ? 2.2 : 2.6;
    // Far back-left & back-top pine trees and boulders framing the forest clearing
    const props = [
      { key: 'pine_tree', gx: 0.2, gy: 0.25, s: scale * 1.15 },
      { key: 'pine_tree', gx: 1.25, gy: 0.1, s: scale },
      { key: 'moss_rock', gx: 2.35, gy: 0.2, s: scale * 0.9 },
      { key: 'pine_tree', gx: 4.55, gy: 0.35, s: scale * 1.1 },
      { key: 'moss_rock', gx: 0.25, gy: 4.45, s: scale * 0.85 },
    ];
    for (const p of props) {
      const pos = gridToScreen(p.gx, p.gy, 0, this.layout);
      this.sprites.draw(ctx, p.key, pos.x, pos.y + 4, p.s);
    }
  }

  _drawGroundTelegraphLines(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 22, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, 22, this.layout);
      const progress = 1 - Math.max(0, tel.remainingMs) / tel.totalWindupMs;
      const inWindow = tel.remainingMs <= engine.timing.perfectGuardWindowMs;

      let dest = heroPos;
      if (tel.type === 'purple' && tel.targetAllyId && engine.companions[tel.targetAllyId]) {
        const ally = engine.companions[tel.targetAllyId];
        dest = gridToScreen(ally.gx, ally.gy, 22, this.layout);
      }

      const color =
        tel.type === 'red'
          ? (inWindow ? '#fecaca' : '#ef4444')
          : tel.type === 'purple'
            ? (inWindow ? '#f5d0fe' : '#a855f7')
            : (inWindow ? '#fef08a' : '#f59e0b');

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.42 + progress * 0.52;
      ctx.lineWidth = inWindow ? 4 : 3;
      ctx.setLineDash(tel.type === 'red' ? [8, 4] : [6, 4]);
      ctx.beginPath();
      ctx.moveTo(Math.round(ePos.x), Math.round(ePos.y));
      ctx.lineTo(Math.round(dest.x), Math.round(dest.y));
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawHero(ctx, engine) {
    const hero = engine.hero;
    const isOverdrive = hero.overdriveMs > 0;
    const bob = Math.round(Math.sin(this.visualTimeMs * 0.005) * 1.5);
    const scale = this._heroScale();

    let ox = 0;
    let oy = 0;
    if (hero.animState === 'impulse') {
      const k = Math.sin((hero.animTimerMs / 360) * Math.PI);
      ox = Math.round(k * 28);
      oy = Math.round(-k * 12);
    } else if (hero.animState === 'hurt') {
      const k = Math.sin((hero.animTimerMs / 260) * Math.PI);
      ox = Math.round(-k * 10);
      oy = Math.round(k * 5);
    } else if (hero.animState === 'perfect') {
      const k = Math.sin((hero.animTimerMs / 340) * Math.PI);
      ox = Math.round(k * 9);
      oy = Math.round(-k * 4);
    }

    const foot = gridToScreen(hero.gx, hero.gy, 0, this.layout);
    const x = foot.x + ox;
    const y = foot.y + oy + bob;

    // Pixel shadow
    ctx.fillStyle = 'rgba(7, 15, 10, 0.55)';
    ctx.fillRect(Math.round(foot.x - 18), Math.round(foot.y - 3), 36, 8);

    // Overdrive pixel aura
    if (isOverdrive) {
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(this.visualTimeMs * 0.015) * 0.12;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(Math.round(x - 28), Math.round(y - 68), 56, 68);
      ctx.restore();
    }

    const spriteKey = isOverdrive
      ? 'hero_overdrive'
      : hero.blockActiveMs > 0 || hero.animState === 'perfect'
        ? 'hero_guard'
        : 'hero_idle';

    this.sprites.draw(ctx, spriteKey, x, y + 6, scale, { flash: hero.animState === 'hurt' });

    // Energy guard barrier arc
    if (hero.blockActiveMs > 0 || hero.animState === 'perfect') {
      ctx.save();
      ctx.strokeStyle =
        hero.animState === 'perfect' ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = hero.animState === 'perfect' ? 4 : 3;
      ctx.beginPath();
      ctx.arc(Math.round(x + 16), Math.round(y - 28), 28, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCompanion(ctx, engine, comp) {
    const def = COMPANION_BY_ID[comp.id];
    const foot = gridToScreen(comp.gx, comp.gy, 0, this.layout);
    const scale = this._heroScale() * 0.92;
    const bob = comp.stunMs > 0 ? 0 : Math.round(Math.sin(this.visualTimeMs * 0.005 + comp.gy * 2) * 1.5);
    const spriteKey = comp.castAnimMs > 0 ? def.spriteCast : def.spriteIdle;

    ctx.fillStyle = 'rgba(7, 15, 10, 0.5)';
    ctx.fillRect(Math.round(foot.x - 15), Math.round(foot.y - 2), 30, 7);

    // Golden pixel highlight underfoot when Tier 2 evolved skill is READY!
    if (comp.charge >= 100 && comp.stunMs <= 0) {
      ctx.save();
      ctx.strokeStyle = engine.isCompanionUnisonReady(comp.id) ? '#ffffff' : '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(foot.x - 19), Math.round(foot.y - 6), 38, 12);
      ctx.restore();
    }

    ctx.save();
    if (comp.stunMs > 0) ctx.globalAlpha = 0.48;
    this.sprites.draw(ctx, spriteKey, foot.x, foot.y + 6 + bob, scale);
    ctx.restore();

    if (comp.stunMs > 0) {
      ctx.save();
      ctx.fillStyle = '#e9d5ff';
      ctx.font = '900 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`ОГЛУШ ${(comp.stunMs / 1000).toFixed(1)}с`, Math.round(foot.x), Math.round(foot.y - 54));
      ctx.restore();
    }
  }

  _drawPrism(ctx, prism) {
    const foot = gridToScreen(prism.gx, prism.gy, 0, this.layout);
    const floatZ = Math.round(8 + Math.sin(this.visualTimeMs * 0.007) * 4);
    const scale = this._heroScale() * 0.95;

    ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.fillRect(Math.round(foot.x - 14), Math.round(foot.y - 2), 28, 6);

    this.sprites.draw(ctx, 'crystal_prism', foot.x, foot.y - floatZ, scale);

    const ratio = prism.remainingMs / (prism.maxMs || 6000);
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(Math.round(foot.x - 17), Math.round(foot.y + 5), 34, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(Math.round(foot.x - 16), Math.round(foot.y + 6), Math.round(32 * ratio), 3);
  }

  _drawEnemy(ctx, engine, enemy) {
    const foot = gridToScreen(enemy.gx, enemy.gy, 0, this.layout);
    const isTarget = engine.targetId === enemy.id;
    const bob = enemy.state === 'stunned' ? 0 : Math.round(Math.sin(this.visualTimeMs * 0.0055 + enemy.gx * 2) * 2);

    let lungeX = 0;
    let lungeY = 0;
    if (enemy.state === 'windup' && enemy.telegraph) {
      const p = 1 - Math.max(0, enemy.telegraph.remainingMs) / enemy.telegraph.totalWindupMs;
      const pull = p < 0.8 ? -p * 8 : (p - 0.8) * 48;
      lungeX = Math.round(-pull);
      lungeY = Math.round(pull * 0.5);
    }

    const x = foot.x + lungeX;
    const y = foot.y + lungeY + bob;

    this.enemyHitboxes.push({
      id: enemy.id,
      x,
      y: y - enemy.radius * 0.85,
      r: Math.max(46, enemy.radius + 14),
    });

    // Stepped pixel target reticle underfoot
    if (isTarget) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      const rw = Math.round(enemy.radius * 1.45);
      const rh = Math.round(enemy.radius * 0.65);
      ctx.strokeRect(Math.round(foot.x - rw / 2), Math.round(foot.y - rh / 2), rw, rh);
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(7, 15, 10, 0.52)';
    const sw = Math.round(enemy.radius * 1.15);
    ctx.fillRect(Math.round(foot.x - sw / 2), Math.round(foot.y - 3), sw, 8);

    // Pixel sprite (larger 24x24 / 32x26!)
    const spriteKey = enemy.isBoss && enemy.phase === 2 ? enemy.spriteP2 : enemy.sprite;
    const scale = enemy.isBoss ? this._heroScale() * 1.08 : this._heroScale();
    this.sprites.draw(ctx, spriteKey, x, y + 6, scale, { flash: enemy.hitFlashMs > 0 });

    // Kira's Spiral Mine attached to enemy
    if (enemy.mine) {
      const pulse = 1 + Math.sin(this.visualTimeMs * 0.02) * 0.15;
      const mx = x + 20;
      const my = y - 16;
      this.sprites.draw(ctx, 'spiral_mine', mx, my, Math.round(2.4 * pulse));
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(enemy.mine.remainingMs / 1000).toFixed(1)}`, Math.round(mx), Math.round(my + 9));
    }

    // Crisp pixel overhead HP bar
    const barW = enemy.isBoss ? 78 : 52;
    const barY = enemy.isBoss ? -88 : -64;
    const hpRatio = enemy.hp / enemy.maxHp;

    ctx.fillStyle = '#090c14';
    ctx.fillRect(Math.round(x - barW / 2) - 1, Math.round(y + barY) - 1, barW + 2, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(Math.round(x - barW / 2), Math.round(y + barY), barW, 6);
    ctx.fillStyle = enemy.isBoss && enemy.phase === 2 ? '#ef4444' : '#f97316';
    ctx.fillRect(Math.round(x - barW / 2), Math.round(y + barY), Math.round(barW * hpRatio), 6);

    // Pixel debuff tags above HP bar
    const badges = [];
    if (enemy.state === 'stunned') badges.push('[ОГЛУШ]');
    if (enemy.mine) badges.push('[МИНА]');
    if (enemy.armorBreakMs > 0) badges.push('[БРОНЯ-]');
    if (enemy.bleedStacks > 0) badges.push(`[КРВ×${enemy.bleedStacks}]`);
    if (enemy.slowedMs > 0) badges.push('[ЛЁД]');

    if (badges.length > 0) {
      ctx.save();
      ctx.font = '900 10px "Courier New", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#090c14';
      const label = badges.join(' ');
      ctx.strokeText(label, Math.round(x), Math.round(y + barY - 5));
      ctx.fillStyle = '#fef08a';
      ctx.fillText(label, Math.round(x), Math.round(y + barY - 5));
      ctx.restore();
    }
  }

  _drawTimingRings(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 30, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, enemy.isBoss ? 46 : 32, this.layout);

      const rem = Math.max(0, tel.remainingMs);
      const progress = 1 - rem / tel.totalWindupMs;
      const isRed = tel.type === 'red';
      const isPurple = tel.type === 'purple';
      const inPerfect = rem <= engine.timing.perfectGuardWindowMs;
      const canParryRed = isRed && engine.hero.overdriveMs > 0;

      // Crisp pixel-styled diamond/square converging timing target!
      const innerR = 20;
      const outerR = Math.round(innerR + (1 - progress) * 44);

      ctx.save();
      // Inner Perfect Zone square-diamond
      ctx.strokeStyle = isRed
        ? (canParryRed ? '#facc15' : '#ef4444')
        : isPurple
          ? (inPerfect ? '#f5d0fe' : '#c084fc')
          : (inPerfect ? '#fef08a' : 'rgba(250, 204, 21, 0.72)');
      ctx.lineWidth = inPerfect ? 4 : 2;
      this._strokeDiamond(ctx, ePos.x, ePos.y, innerR);

      // Converging outer diamond
      ctx.strokeStyle = isRed
        ? (inPerfect && canParryRed ? '#ffffff' : '#ef4444')
        : isPurple
          ? (inPerfect ? '#ffffff' : '#c084fc')
          : (inPerfect ? '#ffffff' : '#f59e0b');
      ctx.lineWidth = inPerfect ? 4 : 3;
      this._strokeDiamond(ctx, ePos.x, ePos.y, outerR);

      // Mirror flash diamond right on Shieldbearer during 200ms Perfect Guard window!
      if (inPerfect && (!isRed || canParryRed)) {
        ctx.strokeStyle = isPurple ? '#e879f9' : '#fef08a';
        ctx.lineWidth = 4;
        this._strokeDiamond(ctx, heroPos.x + 12, heroPos.y, 34);
      }

      // Crisp pixel badge
      ctx.font = '900 10.5px "Courier New", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#090c14';
      let label = '';
      let fill = '#fde68a';
      if (isRed) {
        label = canParryRed ? '! ПАРИРУЙ !' : '! КРАСНЫЙ · СБЕЙ !';
        fill = canParryRed ? '#fef08a' : '#fca5a5';
      } else if (isPurple) {
        label = '+ ЛУЧ · ОТРАЗИ +';
        fill = '#e9d5ff';
      } else if (tel.totalHits > 1) {
        label = `СЕРИЯ ${tel.hitIndex}/${tel.totalHits}`;
      }
      if (label) {
        const ty = Math.round(ePos.y - innerR - 14);
        ctx.strokeText(label, Math.round(ePos.x), ty);
        ctx.fillStyle = fill;
        ctx.fillText(label, Math.round(ePos.x), ty);
      }
      ctx.restore();
    }
  }

  _strokeDiamond(ctx, cx, cy, r) {
    const x = Math.round(cx);
    const y = Math.round(cy);
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.stroke();
  }
}
