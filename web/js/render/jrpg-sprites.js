/**
 * HD-2D Fantasy Anime Pixel-Art Sprite Bank & Character Renderer.
 * Loads transparent PNG sprites extracted from anime.jpg / anime2.jpg and matching
 * fantasy monsters/bosses, rendering them with breathing, action pose swaps,
 * overdrive/parry auras, hit flashes, and crisp JRPG HP/status overlays.
 */

const SPRITE_FILES = {
  hero_idle: './assets/jrpg/hero_idle.png',
  hero_block: './assets/jrpg/hero_block.png',
  hero_attack: './assets/jrpg/hero_attack.png',
  lira_idle: './assets/jrpg/lira_idle.png',
  lira_cast: './assets/jrpg/lira_cast.png',
  ren_idle: './assets/jrpg/ren_idle.png',
  ren_cast: './assets/jrpg/ren_cast.png',
  elias_idle: './assets/jrpg/elias_idle.png',
  elias_cast: './assets/jrpg/elias_cast.png',
  slime_idle: './assets/jrpg/slime_idle.png',
  mole_idle: './assets/jrpg/mole_idle.png',
  automaton_idle: './assets/jrpg/automaton_idle.png',
  sky_knight_idle: './assets/jrpg/sky_knight_idle.png',
  sky_knight_attack: './assets/jrpg/sky_knight_attack.png',
  rune_mage_idle: './assets/jrpg/rune_mage_idle.png',
  rune_mage_cast: './assets/jrpg/rune_mage_cast.png',
  boss_drill_warden: './assets/jrpg/boss_drill_warden.png',
  boss_synchro_golem: './assets/jrpg/boss_synchro_golem.png',
  boss_archon_druaga: './assets/jrpg/boss_archon_druaga.png',
};

/** @type {Record<string, HTMLImageElement>} */
const spriteCache = {};
let preloaded = false;

export function preloadJrpgSprites() {
  if (preloaded || typeof Image === 'undefined') return;
  preloaded = true;
  for (const [key, src] of Object.entries(SPRITE_FILES)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    spriteCache[key] = img;
  }
}

/**
 * Returns a loaded HTMLImageElement for a sprite key, or null while loading.
 * @param {string} key
 */
export function getJrpgSprite(key) {
  if (!preloaded) preloadJrpgSprites();
  const img = spriteCache[key];
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}

export function getJrpgSpriteUrl(key) {
  return SPRITE_FILES[key] || SPRITE_FILES.hero_idle;
}

function drawGroundShadow(ctx, rx, ry, alpha = 0.42) {
  ctx.fillStyle = `rgba(12, 16, 26, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(0, 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw sprite centered horizontally with feet anchored at (0, 0).
 */
function drawAnchoredSprite(ctx, img, drawW, drawH, flipX = false, scaleX = 1, scaleY = 1) {
  ctx.save();
  ctx.scale(flipX ? -scaleX : scaleX, scaleY);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -drawW * 0.5, -drawH, drawW, drawH);
  ctx.restore();
}

/**
 * Draw JRPG Paladin Shieldbearer with block/attack/overdrive poses & aura.
 */
export function drawJrpgShieldbearer(ctx, x, y, tMs, state) {
  const isOverdrive = state.overdriveMs > 0;
  const isBlock = state.blockActiveMs > 0 || state.animState === 'block';
  const isPerfect = state.animState === 'perfect';
  const isImpulse = state.animState === 'impulse';
  const isHurt = state.animState === 'hurt';

  const breath = Math.sin(tMs * 0.0045);
  let dx = 0;
  if (isImpulse) dx = Math.sin((state.animTimerMs / 360) * Math.PI) * 34;
  else if (isPerfect) dx = Math.sin((state.animTimerMs / 340) * Math.PI) * 14;
  else if (isHurt) dx = -Math.sin((state.animTimerMs / 260) * Math.PI) * 14;

  const spriteKey = isImpulse
    ? 'hero_attack'
    : isBlock || isPerfect
      ? 'hero_block'
      : 'hero_idle';
  const img = getJrpgSprite(spriteKey) || getJrpgSprite('hero_idle');

  ctx.save();
  ctx.translate(x + dx, y);

  drawGroundShadow(ctx, 36, 10, 0.45);

  // Overdrive radiant golden-blue paladin aura
  if (isOverdrive) {
    const pulse = 0.78 + Math.sin(tMs * 0.015) * 0.22;
    const aura = ctx.createRadialGradient(0, -56, 8, 0, -56, 66 * pulse);
    aura.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
    aura.addColorStop(0.55, 'rgba(250, 204, 21, 0.22)');
    aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -56, 66 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 3, 40 * pulse, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (img) {
    const size = isImpulse ? 132 : 124;
    const sx = 1 + breath * 0.014;
    const sy = 1 - breath * 0.018;
    if (isHurt) ctx.filter = 'brightness(1.45) sepia(0.75) hue-rotate(-38deg) saturate(2.5)';
    else if (isOverdrive) ctx.filter = 'brightness(1.12) saturate(1.18)';
    drawAnchoredSprite(ctx, img, size, size, false, sx, sy);
    ctx.filter = 'none';
  }

  // Active shield guard / perfect parry arcane barrier crescent
  if (isBlock || isPerfect) {
    ctx.strokeStyle = isPerfect ? '#fef08a' : '#60a5fa';
    ctx.lineWidth = isPerfect ? 6 : 3.5;
    ctx.shadowColor = isPerfect ? '#facc15' : '#38bdf8';
    ctx.shadowBlur = isPerfect ? 16 : 8;
    ctx.beginPath();
    ctx.arc(24, -56, 46, -0.95, 0.95);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

/**
 * Draw JRPG Companions (Lira Archer, Ren Assassin, Elias Sun Mage).
 */
export function drawJrpgCompanion(ctx, x, y, tMs, comp, isUnisonReady) {
  const breath = Math.sin(tMs * 0.0048 + x * 0.03);
  const casting = comp.castAnimMs > 0;
  const stunned = comp.stunMs > 0;

  const spriteKey = casting ? `${comp.id}_cast` : `${comp.id}_idle`;
  const img = getJrpgSprite(spriteKey) || getJrpgSprite(`${comp.id}_idle`);

  ctx.save();
  ctx.translate(x, y);
  if (stunned) ctx.globalAlpha = 0.48;

  drawGroundShadow(ctx, 28, 8, 0.4);

  // Ready Tier-2 Evolved Gold / Unison Magic Circle underfoot
  if (comp.charge >= 100 && !stunned) {
    const pulse = 0.85 + Math.sin(tMs * 0.01) * 0.15;
    ctx.strokeStyle = isUnisonReady ? '#f87171' : '#facc15';
    ctx.lineWidth = isUnisonReady ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 3, 34 * pulse, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (img) {
    const size = casting ? 114 : 106;
    const lunge = casting ? 10 : 0;
    const hoverY = comp.id === 'elias' ? Math.sin(tMs * 0.004) * 3.5 - 2 : 0;
    ctx.translate(lunge, hoverY);
    drawAnchoredSprite(ctx, img, size, size, false, 1 + breath * 0.012, 1 - breath * 0.018);
  }

  ctx.restore();

  if (stunned) {
    ctx.save();
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(15, 18, 32, 0.95)';
    const txt = `ОГЛУШ ${(comp.stunMs / 1000).toFixed(1)}с`;
    ctx.strokeText(txt, x, y - 108);
    ctx.fillStyle = '#e879f9';
    ctx.fillText(txt, x, y - 108);
    ctx.restore();
  }
}

/**
 * Draw JRPG Enemies & Bosses (facing left!).
 */
export function drawJrpgEnemy(ctx, x, y, tMs, enemy, isTarget) {
  const bob = enemy.state === 'stunned' ? 0 : Math.sin(tMs * 0.0052 + x * 0.04) * 2.5;
  const flash = enemy.hitFlashMs > 0;
  const isWindup = enemy.state === 'windup' && Boolean(enemy.telegraph);

  let lungeX = 0;
  if (isWindup) {
    const p = 1 - Math.max(0, enemy.telegraph.remainingMs) / enemy.telegraph.totalWindupMs;
    lungeX = p < 0.76 ? p * 12 : -(p - 0.76) * 60;
  }

  const ex = x + lungeX;
  const ey = y + bob;

  // Map enemy template/visual to our crisp JRPG PNGs
  let spriteKey = 'slime_idle';
  let flipX = false; // generated monsters already face LEFT; anime.jpg humanoids face RIGHT so flip them!
  let drawSize = 112;

  if (enemy.templateId === 'boss_drill_warden') {
    spriteKey = 'boss_drill_warden';
    drawSize = 186;
  } else if (enemy.templateId === 'boss_synchro_golem') {
    spriteKey = 'boss_synchro_golem';
    drawSize = 192;
  } else if (enemy.templateId === 'boss_archon_druaga') {
    spriteKey = 'boss_archon_druaga';
    drawSize = 192;
  } else if (enemy.visual === 'slime') {
    spriteKey = 'slime_idle';
    drawSize = 92;
  } else if (enemy.visual === 'mole') {
    spriteKey = 'mole_idle';
    drawSize = 110;
  } else if (enemy.visual === 'automaton') {
    spriteKey = 'automaton_idle';
    drawSize = 128;
  } else if (enemy.visual === 'sky_knight') {
    spriteKey = isWindup ? 'sky_knight_attack' : 'sky_knight_idle';
    flipX = true;
    drawSize = isWindup ? 128 : 118;
  } else if (enemy.visual === 'rune_mage') {
    spriteKey = isWindup ? 'rune_mage_cast' : 'rune_mage_idle';
    flipX = true;
    drawSize = isWindup ? 126 : 116;
  }

  const img = getJrpgSprite(spriteKey);

  ctx.save();
  ctx.translate(ex, ey);

  // Target selection RPG diamond/ring underfoot
  if (isTarget) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 4, enemy.radius * 1.18, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawGroundShadow(ctx, enemy.isBoss ? 54 : enemy.radius * 0.95, enemy.isBoss ? 14 : 9, 0.48);

  // Boss Phase 2 crimson-gold rage aura
  if (enemy.isBoss && enemy.phase === 2) {
    const p2Pulse = 0.85 + Math.sin(tMs * 0.012) * 0.15;
    const aura = ctx.createRadialGradient(0, -80, 10, 0, -80, 90 * p2Pulse);
    aura.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
    aura.addColorStop(0.6, 'rgba(220, 38, 38, 0.16)');
    aura.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -80, 90 * p2Pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  if (img) {
    const hoverY = enemy.templateId === 'boss_archon_druaga' ? Math.sin(tMs * 0.0045) * 6 - 8 : 0;
    const squash = enemy.visual === 'slime' ? Math.sin(tMs * 0.0065) * 0.05 : Math.sin(tMs * 0.0045) * 0.016;
    ctx.save();
    ctx.translate(0, hoverY);
    if (flash) {
      ctx.filter = 'brightness(2.5) contrast(1.1)';
    } else if (enemy.slowedMs > 0) {
      ctx.filter = 'hue-rotate(155deg) saturate(1.25) brightness(1.08)';
    } else if (enemy.isBoss && enemy.phase === 2) {
      ctx.filter = 'saturate(1.28) contrast(1.08)';
    }
    drawAnchoredSprite(ctx, img, drawSize, drawSize, flipX, 1 + squash, 1 - squash);
    ctx.filter = 'none';
    ctx.restore();
  }

  // Lira's explosive mine marker attached to enemy
  if (enemy.mine) {
    const mx = -22;
    const my = enemy.isBoss ? -96 : -54;
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(mx, my, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((enemy.mine.remainingMs / 1000).toFixed(1), mx, my + 3.5);
  }

  // Crisp Gilded JRPG HP Bar Overhead
  const barW = enemy.isBoss ? 116 : 70;
  const barY = enemy.isBoss ? -drawSize - 8 : -drawSize - 4;
  const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);

  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-barW / 2 - 2, barY - 2, barW + 4, 10);
  ctx.strokeRect(-barW / 2 - 2, barY - 2, barW + 4, 10);

  ctx.fillStyle = '#1f2937';
  ctx.fillRect(-barW / 2, barY, barW, 6);
  const grad = ctx.createLinearGradient(-barW / 2, 0, barW / 2, 0);
  if (enemy.isBoss && enemy.phase === 2) {
    grad.addColorStop(0, '#dc2626');
    grad.addColorStop(1, '#f97316');
  } else {
    grad.addColorStop(0, '#b91c1c');
    grad.addColorStop(1, '#ef4444');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(-barW / 2, barY, barW * hpRatio, 6);

  // Status tags
  const tags = [];
  if (enemy.state === 'stunned') tags.push('ОГЛУШ');
  if (enemy.mine) tags.push('МИНА');
  if (enemy.armorBreakMs > 0) tags.push('БР-40%');
  if (enemy.bleedStacks > 0) tags.push(`КРВ×${enemy.bleedStacks}`);
  if (enemy.slowedMs > 0) tags.push('ЛЁД');

  if (tags.length > 0) {
    ctx.font = '800 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.94)';
    const txt = tags.join(' · ');
    ctx.strokeText(txt, 0, barY - 7);
    ctx.fillStyle = '#fde047';
    ctx.fillText(txt, 0, barY - 7);
  }

  ctx.restore();
}
