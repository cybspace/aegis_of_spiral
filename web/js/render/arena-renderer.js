/**
 * Isometric 2D Canvas Arena Renderer for Aegis of the Spiral.
 * Renders subterranean stone tiles, Shieldbearer with spiral drill core,
 * stylized enemies, crisp converging timing rings, and handles touch target-picking.
 */

import { computeIsoLayout, GRID_SIZE, gridToScreen, traceIsoDiamond } from './iso.js';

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
    this.drillAngle = 0;
    /** @type {Array<{ id: string, x: number, y: number, r: number }>} */
    this.enemyHitboxes = [];
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(240, rect.width);
    this.height = Math.max(200, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.layout = computeIsoLayout(this.width, this.height);
  }

  /**
   * Find an enemy under pointer coordinates (CSS pixels relative to canvas).
   * @param {number} x
   * @param {number} y
   * @returns {string | null}
   */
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
   * Render one frame of the isometric arena.
   * @param {import('../engine/combat-engine.js').CombatEngine} engine
   * @param {number} dtMs
   */
  render(engine, dtMs) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.visualTimeMs += dtMs;
    const spinSpeed = engine.hero.overdriveMs > 0 ? 0.016 : 0.002 + (engine.hero.spiral / 100) * 0.006;
    this.drillAngle += dtMs * spinSpeed;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Background atmosphere
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      20,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72,
    );
    bgGrad.addColorStop(0, engine.hero.overdriveMs > 0 ? '#1b1d2e' : '#121a29');
    bgGrad.addColorStop(1, '#070a10');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Camera shake
    const shake = this.fx.getShakeOffset();
    ctx.translate(shake.x, shake.y);

    // 1. Isometric dungeon floor
    this._drawFloor(ctx, engine);

    // 2. Floor shockwaves
    this.fx.renderFloorWaves(ctx, this.layout);

    // 3. Telegraph warning lines on the ground
    this._drawGroundTelegraphLines(ctx, engine);

    // 4. Depth-sorted entities (hero + enemies)
    const entities = [{ kind: 'hero', sort: engine.hero.gx + engine.hero.gy, data: engine.hero }];
    for (const enemy of engine.enemies) {
      if (enemy.state !== 'dead') {
        entities.push({ kind: 'enemy', sort: enemy.gx + enemy.gy, data: enemy });
      }
    }
    entities.sort((a, b) => a.sort - b.sort);

    this.enemyHitboxes = [];
    for (const ent of entities) {
      if (ent.kind === 'hero') {
        this._drawHero(ctx, engine);
      } else {
        this._drawEnemy(ctx, engine, ent.data);
      }
    }

    // 5. Converging timing rings (drawn above entities so never obscured!)
    this._drawTimingRings(ctx, engine);

    // 6. Particles, floating combat text, screen flash
    this.fx.renderForeground(ctx, this.layout, this.width, this.height);

    ctx.restore();
  }

  _drawFloor(ctx, engine) {
    const layout = this.layout;

    // Platform base bevel
    const pTop = gridToScreen(0, 0, 0, layout);
    const pRight = gridToScreen(GRID_SIZE, 0, 0, layout);
    const pBottom = gridToScreen(GRID_SIZE, GRID_SIZE, 0, layout);
    const pLeft = gridToScreen(0, GRID_SIZE, 0, layout);

    ctx.fillStyle = '#0c121d';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 18);
    ctx.lineTo(pLeft.x, pLeft.y + 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090e17';
    ctx.beginPath();
    ctx.moveTo(pRight.x, pRight.y);
    ctx.lineTo(pBottom.x, pBottom.y);
    ctx.lineTo(pBottom.x, pBottom.y + 18);
    ctx.lineTo(pRight.x, pRight.y + 18);
    ctx.closePath();
    ctx.fill();

    // Individual isometric stone tiles
    for (let gx = 0; gx < GRID_SIZE; gx++) {
      for (let gy = 0; gy < GRID_SIZE; gy++) {
        traceIsoDiamond(ctx, gx + 0.5, gy + 0.5, 0.96, layout);
        const checker = (gx + gy) % 2 === 0;
        const isVanguardZone = gx <= 1 && gy >= 1;
        ctx.fillStyle = isVanguardZone
          ? (checker ? '#162235' : '#131d2e')
          : (checker ? '#151c29' : '#111722');
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.11)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Glowing spiral rune circle under Shieldbearer
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 1, layout);
    ctx.save();
    ctx.strokeStyle =
      engine.hero.overdriveMs > 0
        ? 'rgba(250, 204, 21, 0.65)'
        : 'rgba(56, 189, 248, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(heroPos.x, heroPos.y, 32, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawGroundTelegraphLines(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 16, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, 16, this.layout);
      const progress = 1 - Math.max(0, tel.remainingMs) / tel.totalWindupMs;
      const inWindow = tel.remainingMs <= engine.timing.perfectGuardWindowMs;

      const color =
        tel.type === 'red'
          ? (inWindow ? '#fecaca' : '#ef4444')
          : (inWindow ? '#fef08a' : '#f59e0b');

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28 + progress * 0.55;
      ctx.lineWidth = inWindow ? 4 : 2.5;
      ctx.setLineDash(tel.type === 'red' ? [8, 5] : [5, 5]);
      ctx.beginPath();
      ctx.moveTo(ePos.x, ePos.y);
      ctx.lineTo(heroPos.x, heroPos.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawHero(ctx, engine) {
    const hero = engine.hero;
    const isOverdrive = hero.overdriveMs > 0;
    const breath = Math.sin(this.visualTimeMs * 0.004) * 2;
    let dashOffsetX = 0;
    let dashOffsetY = 0;

    if (hero.animState === 'impulse') {
      const k = Math.sin((hero.animTimerMs / 360) * Math.PI);
      dashOffsetX = k * 28;
      dashOffsetY = -k * 14;
    } else if (hero.animState === 'hurt') {
      const k = Math.sin((hero.animTimerMs / 260) * Math.PI);
      dashOffsetX = -k * 12;
      dashOffsetY = k * 6;
    } else if (hero.animState === 'perfect') {
      const k = Math.sin((hero.animTimerMs / 340) * Math.PI);
      dashOffsetX = k * 10;
      dashOffsetY = -k * 5;
    }

    const foot = gridToScreen(hero.gx, hero.gy, 0, this.layout);
    const x = foot.x + dashOffsetX;
    const y = foot.y + dashOffsetY;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + 3, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Overdrive aura
    if (isOverdrive) {
      const pulse = 0.7 + Math.sin(this.visualTimeMs * 0.015) * 0.3;
      ctx.save();
      ctx.globalAlpha = 0.32 * pulse;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(x, y - 28, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shieldbearer body (armored cloak + torso)
    ctx.save();
    ctx.translate(x, y + breath);

    // Cape
    ctx.fillStyle = isOverdrive ? '#b45309' : '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(-14, -40);
    ctx.lineTo(-24, -4);
    ctx.lineTo(-4, -8);
    ctx.closePath();
    ctx.fill();

    // Torso
    ctx.fillStyle = hero.animState === 'hurt' ? '#ef4444' : '#334155';
    ctx.beginPath();
    ctx.roundRect(-12, -42, 22, 34, 7);
    ctx.fill();

    // Helmet & visor
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(-1, -50, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isOverdrive ? '#fef08a' : '#38bdf8';
    ctx.fillRect(1, -53, 9, 4);

    // Massive Aegis Shield + Spiral Drill Core (held toward enemies top-right)
    const shieldShift = hero.blockActiveMs > 0 || hero.animState === 'perfect' ? 7 : 0;
    ctx.save();
    ctx.translate(15 + shieldShift, -28);

    // Shield plate
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = isOverdrive ? '#facc15' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(17, -15);
    ctx.lineTo(15, 14);
    ctx.lineTo(0, 24);
    ctx.lineTo(-10, 13);
    ctx.lineTo(-10, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embedded rotating Spiral Drill Core
    ctx.save();
    ctx.translate(4, 0);
    ctx.rotate(this.drillAngle);
    ctx.strokeStyle = isOverdrive ? '#fef08a' : '#7dd3fc';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.2; a += 0.25) {
      const r = a * 1.15;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();

    // Active Guard energy barrier arc
    if (hero.blockActiveMs > 0 || hero.animState === 'perfect') {
      ctx.strokeStyle =
        hero.animState === 'perfect'
          ? 'rgba(250, 204, 21, 0.95)'
          : 'rgba(56, 189, 248, 0.8)';
      ctx.lineWidth = hero.animState === 'perfect' ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(4, 0, 29, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }

  _drawEnemy(ctx, engine, enemy) {
    const foot = gridToScreen(enemy.gx, enemy.gy, 0, this.layout);
    const isTarget = engine.targetId === enemy.id;
    const bob = Math.sin(this.visualTimeMs * 0.005 + enemy.gx * 2) * 2.5;

    let lungeX = 0;
    let lungeY = 0;
    if (enemy.state === 'windup' && enemy.telegraph) {
      const p = 1 - Math.max(0, enemy.telegraph.remainingMs) / enemy.telegraph.totalWindupMs;
      // Pull back during windup, snap forward right before hit
      const pull = p < 0.8 ? -p * 10 : (p - 0.8) * 55;
      lungeX = -pull;
      lungeY = pull * 0.5;
    }

    const x = foot.x + lungeX;
    const y = foot.y + lungeY;

    // Register generous touch hitbox (min 44px radius for mobile taps)
    this.enemyHitboxes.push({
      id: enemy.id,
      x,
      y: y - enemy.radius * 0.7,
      r: Math.max(44, enemy.radius + 14),
    });

    // Target reticle underfoot
    if (isTarget) {
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.ellipse(foot.x, foot.y + 2, enemy.radius * 0.95, enemy.radius * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(foot.x, foot.y + 3, enemy.radius * 0.72, enemy.radius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Visual body by enemy type
    ctx.save();
    ctx.translate(x, y + bob);
    const flash = enemy.hitFlashMs > 0;

    if (enemy.visual === 'slime') {
      ctx.fillStyle = flash ? '#ffffff' : '#22c55e';
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.quadraticCurveTo(-24, -36, 0, -34);
      ctx.quadraticCurveTo(24, -36, 22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Eyes
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(-10, -20, 5, 6);
      ctx.fillRect(0, -19, 5, 6);
    } else if (enemy.visual === 'mole') {
      ctx.fillStyle = flash ? '#ffffff' : '#92400e';
      ctx.beginPath();
      ctx.ellipse(0, -22, 24, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Drill snout pointing toward hero (left-down)
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(-18, -22);
      ctx.lineTo(-36, -15);
      ctx.lineTo(-16, -10);
      ctx.closePath();
      ctx.fill();
      // Goggles
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(-7, -28, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (enemy.visual === 'automaton') {
      ctx.fillStyle = flash ? '#ffffff' : '#64748b';
      ctx.beginPath();
      ctx.roundRect(-22, -52, 44, 48, 8);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Furnace core
      ctx.fillStyle = enemy.telegraph?.type === 'red' ? '#ef4444' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(-4, -28, 8, 0, Math.PI * 2);
      ctx.fill();
      // Piston arm
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-32, -38, 12, 24);
    } else {
      // Boss: Буровой Страж-01
      const p2 = enemy.phase === 2;
      ctx.fillStyle = flash ? '#ffffff' : (p2 ? '#451a03' : '#334155');
      ctx.beginPath();
      ctx.roundRect(-34, -74, 68, 70, 12);
      ctx.fill();
      ctx.strokeStyle = p2 ? '#ef4444' : '#facc15';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Twin shoulder drills
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-34, -56);
      ctx.lineTo(-56, -42);
      ctx.lineTo(-34, -32);
      ctx.closePath();
      ctx.fill();

      // Glowing visor & spiral core
      ctx.fillStyle = p2 ? '#ef4444' : '#38bdf8';
      ctx.fillRect(-18, -62, 30, 8);
      ctx.beginPath();
      ctx.arc(-2, -32, 12, 0, Math.PI * 2);
      ctx.fillStyle = p2 ? '#facc15' : '#0ea5e9';
      ctx.fill();
    }

    // Stunned indicator
    if (enemy.state === 'stunned') {
      ctx.fillStyle = '#facc15';
      ctx.font = '800 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ ОГЛУШЁН', 0, -(enemy.isBoss ? 86 : 62));
    }

    // Compact overhead HP bar
    const barW = enemy.isBoss ? 76 : 48;
    const barY = enemy.isBoss ? -82 : -58;
    const hpRatio = enemy.hp / enemy.maxHp;
    ctx.fillStyle = 'rgba(7, 10, 16, 0.85)';
    ctx.fillRect(-barW / 2, barY, barW, 6);
    ctx.fillStyle = enemy.isBoss && enemy.phase === 2 ? '#ef4444' : '#f97316';
    ctx.fillRect(-barW / 2 + 1, barY + 1, (barW - 2) * hpRatio, 4);

    ctx.restore();
  }

  _drawTimingRings(ctx, engine) {
    const heroPos = gridToScreen(engine.hero.gx, engine.hero.gy, 28, this.layout);

    for (const enemy of engine.enemies) {
      if (enemy.state !== 'windup' || !enemy.telegraph) continue;
      const tel = enemy.telegraph;
      const ePos = gridToScreen(enemy.gx, enemy.gy, enemy.isBoss ? 44 : 28, this.layout);

      const rem = Math.max(0, tel.remainingMs);
      const progress = 1 - rem / tel.totalWindupMs;
      const isRed = tel.type === 'red';
      const inPerfect = rem <= engine.timing.perfectGuardWindowMs;
      const canParryRed = isRed && engine.hero.overdriveMs > 0;

      // Converging ring centered on the enemy (easy to see who attacks) AND crisp inner target ring
      const innerR = 22;
      const outerR = innerR + (1 - progress) * 44;

      ctx.save();
      // Target Perfect Zone ring
      ctx.strokeStyle = isRed
        ? (canParryRed ? '#facc15' : 'rgba(239, 68, 68, 0.9)')
        : (inPerfect ? '#fef08a' : 'rgba(250, 204, 21, 0.55)');
      ctx.lineWidth = inPerfect ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.arc(ePos.x, ePos.y, innerR, 0, Math.PI * 2);
      ctx.stroke();

      // Shrinking outer timing ring
      ctx.strokeStyle = isRed
        ? (inPerfect && canParryRed ? '#ffffff' : '#ef4444')
        : (inPerfect ? '#ffffff' : '#f59e0b');
      ctx.lineWidth = inPerfect ? 4 : 3;
      ctx.beginPath();
      ctx.arc(ePos.x, ePos.y, outerR, 0, Math.PI * 2);
      ctx.stroke();

      // Mirror flash ring right on Shieldbearer during the 200ms Perfect Guard window!
      if (inPerfect && (!isRed || canParryRed)) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(heroPos.x + 12, heroPos.y, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Badge above timing ring (Combo pips or RED warning)
      ctx.font = '900 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      if (isRed) {
        const label = canParryRed ? '⚡ ПАРИРУЙ!' : '⚠ КРАСНЫЙ · СБЕЙ!';
        ctx.fillStyle = canParryRed ? '#fef08a' : '#fca5a5';
        ctx.fillText(label, ePos.x, ePos.y - innerR - 14);
      } else if (tel.totalHits > 1) {
        ctx.fillStyle = '#fde68a';
        ctx.fillText(`СЕРИЯ ${tel.hitIndex}/${tel.totalHits}`, ePos.x, ePos.y - innerR - 12);
      }

      ctx.restore();
    }
  }
}
