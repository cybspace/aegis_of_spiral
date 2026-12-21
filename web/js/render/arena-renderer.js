/**
 * Pixel-Art Isometric 2D Canvas Arena Renderer (Stage 2).
 * Draws 16-bit JRPG sprites for Shieldbearer, Kira, Ren, Elias, Crystal Prism,
 * Spiral Mines, enemies, debuff badges, and 3-color converging timing rings.
 */

import { COMPANION_BY_ID } from '../data/heroes.js';
import { computeIsoLayout, GRID_SIZE, gridToScreen, traceIsoDiamond } from './iso.js';
import { PixelSpriteBank } from './pixel-sprites.js';

export class ArenaRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('./particles.js').EffectsManager} fx
   */
  constructor(canvas, fx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.fx = fx;
    this.sprites = new PixelSpriteBank();
    this.width = 360;
    this.height = 280;
    this.dpr = 1;
    this.layout = computeIsoLayout(this.width, this.height);
    this.visualTimeMs = 0;
    /** @type {Array<{ id: string, x: number, y: number, r: number }>} */
    this.enemyHitboxes = [];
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

  /**
   * Integer pixel scale adapted to arena width so sprites stay razor sharp.
   */
  _spriteScale() {
    return this.width < 360 ? 2.5 : 3;
  }

  render(engine, dtMs) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.visualTimeMs += dtMs;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Atmospheric dungeon cavern backdrop
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      16,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72,
    );
    if (engine.hero.overdriveMs > 0) {
      bgGrad.addColorStop(0, '#231e14');
      bgGrad.addColorStop(1, '#080a10');
    } else if (engine.frostSlowMs > 0) {
      bgGrad.addColorStop(0, '#0f2336');
      bgGrad.addColorStop(1, '#070a12');
    } else {
      bgGrad.addColorStop(0, '#131b2b');
      bgGrad.addColorStop(1, '#07090f');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    const shake = this.fx.getShakeOffset();
    ctx.translate(shake.x, shake.y);

    // 1. Isometric pixel-styled floor
    this._drawFloor(ctx, engine);

    // 2. Floor shockwaves
    this.fx.renderFloorWaves(ctx, this.layout);

    // 3. Telegraph warning lines
    this._drawGroundTelegraphLines(ctx, engine);

    // 4. Depth-sorted entities (hero, unlocked companions, prism, enemies)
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

    // 5. Timing rings drawn clearly over sprites
    this._drawTimingRings(ctx, engine);

    // 6. Beams, pixel particles, floating combat text, screen flash
    this.fx.renderForeground(ctx, this.layout, this.width, this.height);

    ctx.restore();
  }

  _drawFloor(ctx, engine) {
    const layout = this.layout;
    const isFrosted = engine.frostSlowMs > 0;

    // Platform stone sides
    const pRight = gridToScreen(GRID_SIZE, 0, 0, layout);
    const pBottom = gridToScreen(GRID_SIZE, GRID_SIZE, 0, layout);
    const pLeft = gridToScreen(0, GRID_SIZE, 0, layout);

    ctx.fillStyle = '#0d1320';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 16);
    ctx.lineTo(pLeft.x, pLeft.y + 16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 16);
    ctx.lineTo(pRight.x, pRight.y + 16);
    ctx.closePath();
    ctx.fill();

    for (let gx = 0; gx < GRID_SIZE; gx++) {
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        traceIsoDiamond(ctx, gx + 0.5, gy + 0.5, 0.94, layout);
        const checker = (gx + gy) % 2 === 0;
        const isPartySide = gx <= 1;
        if (isFrosted && !isPartySide) {
          ctx.fillStyle = checker ? '#162d42' : '#122436';
        } else {
          ctx.fillStyle = isPartySide
            ? (checker ? '#172337' : '#131d2f')
            : (checker ? '#161d2a' : '#121823');
        }
        ctx.fill();
        ctx.strokeStyle = isFrosted && !isPartySide
          ? 'rgba(165, 243, 252, 0.22)'
          : 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Pixelated Spiral floor emblem under Shieldbearer
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 1, layout);
    ctx.save();
    ctx.strokeStyle =
      engine.hero.overdriveMs > 0
        ? 'rgba(250, 204, 21, 0.7)'
        : 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(heroPos.x, heroPos.y, 28, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawGroundTelegraphLines(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 18, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, 18, this.layout);
      const progress = 1 - Math.max(0, tel.remainingMs) / tel.totalWindupMs;
      const inWindow = tel.remainingMs <= engine.timing.perfectGuardWindowMs;

      // Purple attacks aim at targeted companion (showing intercept trajectory through Shieldbearer)
      let dest = heroPos;
      if (tel.type === 'purple' && tel.targetAllyId && engine.companions[tel.targetAllyId]) {
        const ally = engine.companions[tel.targetAllyId];
        dest = gridToScreen(ally.gx, ally.gy, 18, this.layout);
      }

      const color =
        tel.type === 'red'
          ? (inWindow ? '#fecaca' : '#ef4444')
          : tel.type === 'purple'
            ? (inWindow ? '#f5d0fe' : '#a855f7')
            : (inWindow ? '#fef08a' : '#f59e0b');

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35 + progress * 0.55;
      ctx.lineWidth = inWindow ? 4 : 2.5;
      ctx.setLineDash(tel.type === 'red' ? [8, 4] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(ePos.x, ePos.y);
      ctx.lineTo(dest.x, dest.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawHero(ctx, engine) {
    const hero = engine.hero;
    const isOverdrive = hero.overdriveMs > 0;
    const bob = Math.round(Math.sin(this.visualTimeMs * 0.005) * 1.5);
    const scale = this._spriteScale();

    let ox = 0;
    let oy = 0;
    if (hero.animState === 'impulse') {
      const k = Math.sin((hero.animTimerMs / 360) * Math.PI);
      ox = Math.round(k * 26);
      oy = Math.round(-k * 12);
    } else if (hero.animState === 'hurt') {
      const k = Math.sin((hero.animTimerMs / 260) * Math.PI);
      ox = Math.round(-k * 10);
      oy = Math.round(k * 5);
    } else if (hero.animState === 'perfect') {
      const k = Math.sin((hero.animTimerMs / 340) * Math.PI);
      ox = Math.round(k * 8);
      oy = Math.round(-k * 4);
    }

    const foot = gridToScreen(hero.gx, hero.gy, 0, this.layout);
    const x = foot.x + ox;
    const y = foot.y + oy + bob;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + 2, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Overdrive pixel glow
    if (isOverdrive) {
      ctx.save();
      ctx.globalAlpha = 0.25 + Math.sin(this.visualTimeMs * 0.015) * 0.1;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x, y - 22, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const spriteKey = isOverdrive
      ? 'hero_overdrive'
      : hero.blockActiveMs > 0 || hero.animState === 'perfect'
        ? 'hero_guard'
        : 'hero_idle';

    this.sprites.draw(ctx, spriteKey, x, y, scale, { flash: hero.animState === 'hurt' });

    // Energy guard barrier arc
    if (hero.blockActiveMs > 0 || hero.animState === 'perfect') {
      ctx.save();
      ctx.strokeStyle =
        hero.animState === 'perfect'
          ? 'rgba(250, 204, 21, 0.95)'
          : 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = hero.animState === 'perfect' ? 4 : 3;
      ctx.beginPath();
      ctx.arc(x + 12, y - 22, 24, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawCompanion(ctx, engine, comp) {
    const def = COMPANION_BY_ID[comp.id];
    const foot = gridToScreen(comp.gx, comp.gy, 0, this.layout);
    const scale = this._spriteScale() * 0.88;
    const bob = comp.stunMs > 0 ? 0 : Math.round(Math.sin(this.visualTimeMs * 0.005 + comp.gy * 2) * 1.5);
    const isCasting = comp.castAnimMs > 0;
    const spriteKey = isCasting ? def.spriteCast : def.spriteIdle;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + 2, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (comp.stunMs > 0) {
      ctx.globalAlpha = 0.48;
    }
    this.sprites.draw(ctx, spriteKey, foot.x, foot.y + bob, scale);
    ctx.restore();

    if (comp.stunMs > 0) {
      ctx.save();
      ctx.fillStyle = '#d8b4fe';
      ctx.font = '900 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`★ ${(comp.stunMs / 1000).toFixed(1)}с`, foot.x, foot.y - 44);
      ctx.restore();
    } else if (engine.unisonWindow && engine.companions[comp.id]?.skills.some((s) => s.id === engine.unisonWindow.partnerId)) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y + 1, 20, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPrism(ctx, prism) {
    const foot = gridToScreen(prism.gx, prism.gy, 0, this.layout);
    const floatZ = Math.round(6 + Math.sin(this.visualTimeMs * 0.007) * 4);
    const scale = this._spriteScale() * 0.85;

    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + 2, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    this.sprites.draw(ctx, 'crystal_prism', foot.x, foot.y - floatZ, scale);

    // Remaining duration bar
    const ratio = prism.remainingMs / 6000;
    ctx.fillStyle = 'rgba(7, 10, 16, 0.85)';
    ctx.fillRect(foot.x - 16, foot.y + 6, 32, 4);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(foot.x - 15, foot.y + 7, 30 * ratio, 2);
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
      y: y - enemy.radius * 0.75,
      r: Math.max(44, enemy.radius + 14),
    });

    // Target reticle underfoot
    if (isTarget) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y + 2, enemy.radius * 0.9, enemy.radius * 0.44, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + 2, enemy.radius * 0.68, enemy.radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pixel sprite
    const spriteKey = enemy.isBoss && enemy.phase === 2 ? enemy.spriteP2 : enemy.sprite;
    const scale = enemy.isBoss ? this._spriteScale() * 1.15 : this._spriteScale();
    this.sprites.draw(ctx, spriteKey, x, y, scale, { flash: enemy.hitFlashMs > 0 });

    // Kira's Spiral Mine attached to enemy!
    if (enemy.mine) {
      const pulse = 1 + Math.sin(this.visualTimeMs * 0.02) * 0.15;
      const mx = x + 16;
      const my = y - 14;
      this.sprites.draw(ctx, 'spiral_mine', mx, my, Math.round(2 * pulse));
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(enemy.mine.remainingMs / 1000).toFixed(1)}`, mx, my + 8);
    }

    // Overhead HP bar + debuff tags
    const barW = enemy.isBoss ? 72 : 48;
    const barY = enemy.isBoss ? -76 : -54;
    const hpRatio = enemy.hp / enemy.maxHp;

    ctx.fillStyle = 'rgba(7, 10, 16, 0.9)';
    ctx.fillRect(Math.round(x - barW / 2), Math.round(y + barY), barW, 6);
    ctx.fillStyle = enemy.isBoss && enemy.phase === 2 ? '#ef4444' : '#f97316';
    ctx.fillRect(Math.round(x - barW / 2 + 1), Math.round(y + barY + 1), Math.round((barW - 2) * hpRatio), 4);

    // Debuffs line above HP bar
    const badges = [];
    if (enemy.state === 'stunned') badges.push('★ОГЛУШ');
    if (enemy.mine) badges.push('💣');
    if (enemy.armorBreakMs > 0) badges.push('🛡-40%');
    if (enemy.bleedStacks > 0) badges.push(`🩸×${enemy.bleedStacks}`);
    if (enemy.slowedMs > 0) badges.push('❄');

    if (badges.length > 0) {
      ctx.save();
      ctx.font = '800 10px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(badges.join(' '), x, y + barY - 4);
      ctx.restore();
    }
  }

  _drawTimingRings(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 26, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, enemy.isBoss ? 40 : 26, this.layout);

      const rem = Math.max(0, tel.remainingMs);
      const progress = 1 - rem / tel.totalWindupMs;
      const isRed = tel.type === 'red';
      const isPurple = tel.type === 'purple';
      const inPerfect = rem <= engine.timing.perfectGuardWindowMs;
      const canParryRed = isRed && engine.hero.overdriveMs > 0;

      const innerR = 20;
      const outerR = innerR + (1 - progress) * 42;

      ctx.save();
      ctx.strokeStyle = isRed
        ? (canParryRed ? '#facc15' : 'rgba(239, 68, 68, 0.92)')
        : isPurple
          ? (inPerfect ? '#f5d0fe' : 'rgba(192, 132, 252, 0.78)')
          : (inPerfect ? '#fef08a' : 'rgba(250, 204, 21, 0.55)');
      ctx.lineWidth = inPerfect ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(ePos.x, ePos.y, innerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isRed
        ? (inPerfect && canParryRed ? '#ffffff' : '#ef4444')
        : isPurple
          ? (inPerfect ? '#ffffff' : '#c084fc')
          : (inPerfect ? '#ffffff' : '#f59e0b');
      ctx.lineWidth = inPerfect ? 4 : 3;
      ctx.beginPath();
      ctx.arc(ePos.x, ePos.y, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Mirror flash ring right on Shieldbearer during 200ms Perfect Guard window!
      if (inPerfect && (!isRed || canParryRed)) {
        ctx.strokeStyle = isPurple ? '#e879f9' : '#fef08a';
        ctx.lineWidth = 4;
        ctx.shadowColor = isPurple ? '#a855f7' : '#facc15';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(heroPos.x + 10, heroPos.y, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.font = '900 10.5px "Courier New", ui-monospace, monospace';
      ctx.textAlign = 'center';
      if (isRed) {
        const label = canParryRed ? '⚡ ПАРИРУЙ!' : '⚠ КРАСНЫЙ · СБЕЙ!';
        ctx.fillStyle = canParryRed ? '#fef08a' : '#fca5a5';
        ctx.fillText(label, ePos.x, ePos.y - innerR - 13);
      } else if (isPurple) {
        ctx.fillStyle = '#e9d5ff';
        ctx.fillText('✦ ЛУЧ · ОТРАЗИ!', ePos.x, ePos.y - innerR - 13);
      } else if (tel.totalHits > 1) {
        ctx.fillStyle = '#fde68a';
        ctx.fillText(`СЕРИЯ ${tel.hitIndex}/${tel.totalHits}`, ePos.x, ePos.y - innerR - 11);
      }
      ctx.restore();
    }
  }
}
