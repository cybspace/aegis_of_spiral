/**
 * Sumi-e Ink & Gold Leaf Tall Expressive Character Renderer.
 * Replaces small boxy pixel chibis with tall, angular, animated ink-brush silhouettes
 * featuring flowing capes/scarves, gold-leaf spirals, vermilion accents & expressive poses!
 */

/**
 * Draw tall heroic Shieldbearer (Ronin Vanguard with Gold Leaf Spiral Shield).
 */
export function drawSumiShieldbearer(ctx, x, y, tMs, state) {
  const isOverdrive = state.overdriveMs > 0;
  const isGuard = state.blockActiveMs > 0 || state.animState === 'perfect';
  const isHurt = state.animState === 'hurt';
  const isImpulse = state.animState === 'impulse';

  const breath = Math.sin(tMs * 0.004) * 2.2;
  const wind = Math.sin(tMs * 0.0065) * 9;
  const wind2 = Math.cos(tMs * 0.005) * 6;

  let dx = 0;
  if (isImpulse) dx = Math.sin((state.animTimerMs / 360) * Math.PI) * 38;
  else if (isHurt) dx = -Math.sin((state.animTimerMs / 260) * Math.PI) * 14;
  else if (state.animState === 'perfect') dx = Math.sin((state.animTimerMs / 340) * Math.PI) * 12;

  ctx.save();
  ctx.translate(x + dx, y);

  // Ink-wash ground shadow
  ctx.fillStyle = 'rgba(20, 18, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Overdrive gold-leaf aura
  if (isOverdrive) {
    const pulse = 0.75 + Math.sin(tMs * 0.015) * 0.25;
    ctx.save();
    ctx.globalAlpha = 0.28 * pulse;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.ellipse(6, -68, 48, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Flowing Sumi-e calligraphy cape (animated with wind!)
  ctx.fillStyle = isOverdrive ? '#92400e' : '#161412';
  ctx.beginPath();
  ctx.moveTo(-10, -104 + breath);
  ctx.quadraticCurveTo(-56 + wind * 0.4, -76, -80 + wind, -24 + wind2 * 0.4);
  ctx.quadraticCurveTo(-48 + wind * 0.3, -32, -52 + wind * 0.6, -6);
  ctx.quadraticCurveTo(-24, -22, -6, -16);
  ctx.closePath();
  ctx.fill();

  // Vermilion inner sash accent trailing in wind
  ctx.strokeStyle = isOverdrive ? '#facc15' : '#b91c1c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12, -96 + breath);
  ctx.quadraticCurveTo(-42, -94 + wind2 * 0.5, -62 + wind * 0.8, -74 + wind2);
  ctx.stroke();

  // Tall braced legs & hakama boots
  ctx.fillStyle = isHurt ? '#b91c1c' : '#191715';
  ctx.beginPath();
  ctx.moveTo(-14, -44); ctx.lineTo(-4, -44); ctx.lineTo(-10, 0); ctx.lineTo(-22, 0); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -44); ctx.lineTo(14, -44); ctx.lineTo(22, 0); ctx.lineTo(10, 0); ctx.closePath();
  ctx.fill();

  // Lean angular armored torso
  ctx.fillStyle = isHurt ? '#dc2626' : '#1e1c1a';
  ctx.beginPath();
  ctx.moveTo(-16, -106 + breath);
  ctx.lineTo(12, -104 + breath);
  ctx.lineTo(18, -42);
  ctx.lineTo(-18, -42);
  ctx.closePath();
  ctx.fill();

  // Gold shoulder trim & belt
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-16, -54); ctx.lineTo(16, -54);
  ctx.stroke();

  // Horned Sumi-e kabuto helm + glowing gold visor
  ctx.fillStyle = '#12100e';
  ctx.beginPath();
  ctx.arc(0, -120 + breath, 15, 0, Math.PI * 2);
  ctx.fill();
  // Crescent gold kabuto crest
  ctx.strokeStyle = '#e5b832';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, -132 + breath);
  ctx.quadraticCurveTo(0, -142 + breath, 14, -136 + breath);
  ctx.stroke();
  // Fierce glowing eye slit
  ctx.fillStyle = isOverdrive ? '#ffffff' : '#facc15';
  ctx.fillRect(3, -123 + breath, 11, 3.5);

  // ANGULAR TOWER SHIELD WITH GOLD-LEAF SPIRAL DRILL!
  const shieldPush = isGuard ? 10 : 0;
  ctx.save();
  ctx.translate(22 + shieldPush, -68 + breath * 0.7);
  ctx.rotate(isGuard ? -0.06 : 0.03);

  ctx.fillStyle = isOverdrive ? '#2e1d08' : '#141210';
  ctx.strokeStyle = isOverdrive ? '#fef08a' : '#e5b832';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(24, -34);
  ctx.lineTo(20, 32);
  ctx.lineTo(0, 48);
  ctx.lineTo(-14, 30);
  ctx.lineTo(-14, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rotating golden calligraphic spiral emblem
  ctx.save();
  ctx.translate(4, 0);
  const spin = tMs * (isOverdrive ? 0.015 : 0.002 + (state.spiral / 100) * 0.005);
  ctx.rotate(spin);
  ctx.strokeStyle = isOverdrive ? '#ffffff' : '#fde047';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 3.8; a += 0.25) {
    const r = a * 1.15;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // Active guard gold calligraphy crescent arc
  if (isGuard) {
    ctx.strokeStyle = state.animState === 'perfect' ? '#fef08a' : '#e5b832';
    ctx.lineWidth = state.animState === 'perfect' ? 6 : 3.5;
    ctx.beginPath();
    ctx.arc(8, 0, 46, -0.95, 0.95);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw tall expressive Sumi-e Companions (Lira the Archer, Ren the Assassin, Elias the Mage).
 */
export function drawSumiCompanion(ctx, x, y, tMs, comp, isUnisonReady) {
  const breath = Math.sin(tMs * 0.0045 + x) * 2;
  const wind = Math.sin(tMs * 0.006 + y) * 7;
  const casting = comp.castAnimMs > 0;
  const stunned = comp.stunMs > 0;

  ctx.save();
  ctx.translate(x, y);
  if (stunned) ctx.globalAlpha = 0.45;

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 18, 16, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gold seal aura underfoot when Tier 2 evolved skill is ready!
  if (comp.charge >= 100 && !stunned) {
    ctx.strokeStyle = isUnisonReady ? '#dc2626' : '#d4af37';
    ctx.lineWidth = isUnisonReady ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 28, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (comp.id === 'lira') {
    // Tall Ranger Archer with emerald haori, fluttering vermilion scarf & long yumi bow
    ctx.fillStyle = '#1b3626';
    ctx.beginPath();
    ctx.moveTo(-10, -86 + breath); ctx.lineTo(-26, 0); ctx.lineTo(14, 0); ctx.lineTo(10, -86 + breath); ctx.closePath();
    ctx.fill();
    // Hooded head
    ctx.fillStyle = '#141210';
    ctx.beginPath(); ctx.arc(0, -98 + breath, 12, 0, Math.PI * 2); ctx.fill();
    // Flowing vermilion scarf
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(-8, -88 + breath);
    ctx.quadraticCurveTo(-36, -98 + wind * 0.5, -52 + wind, -76 + wind * 0.6);
    ctx.quadraticCurveTo(-30, -80, -6, -80 + breath);
    ctx.fill();
    // Tall curved Yumi bow
    ctx.strokeStyle = '#141210';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(12, -72 + breath, 38, -1.05, 1.05);
    ctx.stroke();
    // Drawn golden arrow
    ctx.strokeStyle = casting ? '#fef08a' : '#d4af37';
    ctx.lineWidth = casting ? 3.5 : 2.2;
    ctx.beginPath();
    ctx.moveTo(casting ? -4 : 4, -72 + breath);
    ctx.lineTo(casting ? 56 : 44, -72 + breath);
    ctx.stroke();
  } else if (comp.id === 'ren') {
    // Agile crouching Beastman Assassin with wolf ears, tattered crimson scarf & twin tanto
    ctx.fillStyle = '#181513';
    ctx.beginPath();
    ctx.moveTo(-14, -78 + breath); ctx.lineTo(14, -74 + breath); ctx.lineTo(18, 0); ctx.lineTo(-22, 0); ctx.closePath();
    ctx.fill();
    // Wolf ears + head
    ctx.beginPath(); ctx.arc(2, -88 + breath, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -96 + breath); ctx.lineTo(-10, -112 + breath); ctx.lineTo(1, -100 + breath); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, -98 + breath); ctx.lineTo(10, -112 + breath); ctx.lineTo(12, -96 + breath); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.fillRect(5, -90 + breath, 5, 2.5);
    // Crimson scarf
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-6, -78 + breath);
    ctx.quadraticCurveTo(-36, -74 + wind * 0.6, -50 + wind, -58 + wind * 0.4);
    ctx.quadraticCurveTo(-28, -64, -4, -70 + breath);
    ctx.fill();
    // Dual curved silver-crimson blades
    ctx.strokeStyle = casting ? '#dc2626' : '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, -62 + breath); ctx.lineTo(casting ? 42 : 30, -78 + breath);
    ctx.moveTo(10, -50 + breath); ctx.lineTo(casting ? 40 : 28, -42 + breath);
    ctx.stroke();
  } else {
    // Tall floating Ishtar Priest Elias with gold halo & crystal staff
    const hover = Math.sin(tMs * 0.004) * 5;
    ctx.translate(0, hover - 4);
    // Floating golden calligraphy halo
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -100, 19, 0, Math.PI * 2); ctx.stroke();
    // Long flowing indigo-ink robes
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.moveTo(-10, -90); ctx.lineTo(-22, -4); ctx.lineTo(20, -4); ctx.lineTo(10, -90); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-2, -88); ctx.lineTo(-2, -6); ctx.stroke();
    // Hooded head
    ctx.fillStyle = '#141210';
    ctx.beginPath(); ctx.arc(0, -100, 12, 0, Math.PI * 2); ctx.fill();
    // Tall prism staff
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20, -2); ctx.lineTo(22, -106); ctx.stroke();
    ctx.fillStyle = casting ? '#ffffff' : '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(22, -120); ctx.lineTo(30, -108); ctx.lineTo(22, -96); ctx.lineTo(14, -108); ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  if (stunned) {
    ctx.save();
    ctx.fillStyle = '#7e22ce';
    ctx.font = '900 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`ОГЛУШ ${(comp.stunMs / 1000).toFixed(1)}с`, x, y - 116);
    ctx.restore();
  }
}

/**
 * Draw expressive Sumi-e Yokai / Oni / Ink-Golem Enemies & Bosses (facing left!).
 */
export function drawSumiEnemy(ctx, x, y, tMs, enemy, isTarget) {
  const bob = enemy.state === 'stunned' ? 0 : Math.sin(tMs * 0.005 + x * 0.05) * 3;
  const flash = enemy.hitFlashMs > 0;

  let lungeX = 0;
  if (enemy.state === 'windup' && enemy.telegraph) {
    const p = 1 - Math.max(0, enemy.telegraph.remainingMs) / enemy.telegraph.totalWindupMs;
    lungeX = p < 0.78 ? p * 14 : -(p - 0.78) * 65;
  }

  const ex = x + lungeX;
  const ey = y + bob;

  ctx.save();
  ctx.translate(ex, ey);

  // Target red hanko ring underfoot
  if (isTarget) {
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 3, enemy.radius * 1.15, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Ink shadow
  ctx.fillStyle = 'rgba(20, 18, 16, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 3, enemy.radius * 0.9, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const mainInk = flash ? '#ffffff' : '#161412';

  if (enemy.visual === 'slime') {
    // Flowing ink-blob yokai with emerald wash & bright amber eyes
    ctx.fillStyle = flash ? '#ffffff' : '#1b3b29';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(-36, -56, -4, -58);
    ctx.quadraticCurveTo(34, -56, 34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#12100e'; ctx.lineWidth = 3.5; ctx.stroke();
    // Ink splatters around blob
    ctx.fillStyle = '#12100e';
    ctx.beginPath(); ctx.arc(-32, -46, 5, 0, Math.PI * 2); ctx.arc(28, -42, 4, 0, Math.PI * 2); ctx.fill();
    // Fierce golden eyes
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(-14, -32, 4.5, 0, Math.PI * 2); ctx.arc(-1, -30, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.visual === 'mole') {
    // Spiky beast-yokai with bronze spiral drill snout
    ctx.fillStyle = mainInk;
    ctx.beginPath();
    ctx.moveTo(-34, -18); ctx.lineTo(-10, -72); ctx.lineTo(28, -62); ctx.lineTo(38, 0); ctx.lineTo(-28, 0); ctx.closePath();
    ctx.fill();
    // Golden spiral drill nose
    ctx.fillStyle = '#d4af37';
    ctx.beginPath(); ctx.moveTo(-26, -34); ctx.lineTo(-64, -22); ctx.lineTo(-26, -12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#141210'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(-14, -46, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.visual === 'automaton') {
    // Heavy angular ink-iron samurai golem with glowing furnace core
    ctx.fillStyle = mainInk;
    ctx.beginPath();
    ctx.moveTo(-34, -108); ctx.lineTo(26, -116); ctx.lineTo(42, -55); ctx.lineTo(34, 0); ctx.lineTo(-30, 0); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3; ctx.stroke();
    // Heavy piston fist
    ctx.fillStyle = '#44403c';
    ctx.fillRect(-58, -74, 28, 22);
    ctx.strokeRect(-58, -74, 28, 22);
    // Glowing crimson core eye
    ctx.fillStyle = enemy.telegraph?.type === 'red' ? '#fef08a' : '#dc2626';
    ctx.beginPath(); ctx.arc(-12, -82, 9, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.visual === 'rune_mage') {
    // Floating ink shrine-spirit with paper talismans & purple aura
    ctx.translate(0, -10);
    ctx.fillStyle = mainInk;
    ctx.beginPath();
    ctx.moveTo(0, -114); ctx.lineTo(28, -68); ctx.lineTo(18, 0); ctx.lineTo(-20, 0); ctx.lineTo(-28, -68); ctx.closePath();
    ctx.fill();
    // Pale Noh mask with glowing purple eyes
    ctx.fillStyle = '#f3ead6';
    ctx.beginPath(); ctx.ellipse(-6, -84, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9333ea';
    ctx.fillRect(-13, -86, 5, 4); ctx.fillRect(-3, -86, 5, 4);
    // Floating arcane orb
    ctx.fillStyle = '#c084fc';
    ctx.beginPath(); ctx.arc(-36, -64, 9, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.visual === 'sky_knight') {
    // Tall spectral gilded samurai with spear
    ctx.fillStyle = mainInk;
    ctx.beginPath();
    ctx.moveTo(-20, -124); ctx.lineTo(18, -120); ctx.lineTo(26, 0); ctx.lineTo(-22, 0); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e5b832'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.moveTo(-18, -124); ctx.lineTo(-30, -142); ctx.lineTo(-4, -128); ctx.fill();
    // Long gilded halberd
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(14, -40); ctx.lineTo(-68, -96); ctx.stroke();
  } else {
    // COLOSSAL INK ONI BOSS (Floors 10, 20, 30!)
    const p2 = enemy.phase === 2;
    ctx.fillStyle = flash ? '#ffffff' : p2 ? '#290d0d' : '#141210';
    ctx.beginPath();
    ctx.moveTo(-56, -158); ctx.lineTo(24, -182); ctx.lineTo(68, -112); ctx.lineTo(58, 0); ctx.lineTo(-48, 0); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = p2 ? '#dc2626' : '#d4af37'; ctx.lineWidth = 4; ctx.stroke();

    // Sweeping golden Oni horns
    ctx.fillStyle = p2 ? '#facc15' : '#e5b832';
    ctx.beginPath(); ctx.moveTo(-34, -162); ctx.lineTo(-56, -206); ctx.lineTo(-14, -174); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -174); ctx.lineTo(26, -212); ctx.lineTo(28, -168); ctx.closePath(); ctx.fill();

    // Burning eyes & armored chest crest
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(-26, -128, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(-26, -128, 4, 0, Math.PI * 2); ctx.fill();

    // Giant drill-club arm
    ctx.fillStyle = '#44403c';
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-38, -88); ctx.lineTo(-96, -72); ctx.lineTo(-42, -52); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Lira's explosive seal-mine attached to enemy
  if (enemy.mine) {
    const mx = -20;
    const my = enemy.isBoss ? -84 : -48;
    ctx.fillStyle = '#b91c1c';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText((enemy.mine.remainingMs / 1000).toFixed(1), mx, my + 4);
  }

  // Clean calligraphic HP bar overhead (tailored to each enemy silhouette height)
  const barW = enemy.isBoss ? 108 : 64;
  const barY = enemy.isBoss
    ? -218
    : enemy.visual === 'slime'
      ? -76
      : enemy.visual === 'mole'
        ? -88
        : enemy.visual === 'sky_knight'
          ? -152
          : -130;
  const hpRatio = enemy.hp / enemy.maxHp;

  ctx.fillStyle = '#181512';
  ctx.fillRect(-barW / 2 - 2, barY - 2, barW + 4, 9);
  ctx.fillStyle = '#3f3832';
  ctx.fillRect(-barW / 2, barY, barW, 5);
  ctx.fillStyle = enemy.isBoss && enemy.phase === 2 ? '#dc2626' : '#b91c1c';
  ctx.fillRect(-barW / 2, barY, barW * hpRatio, 5);

  const tags = [];
  if (enemy.state === 'stunned') tags.push('ОГЛУШ');
  if (enemy.mine) tags.push('МИНА');
  if (enemy.armorBreakMs > 0) tags.push('БР-40%');
  if (enemy.bleedStacks > 0) tags.push(`КРВ×${enemy.bleedStacks}`);
  if (enemy.slowedMs > 0) tags.push('ЛЁД');

  if (tags.length > 0) {
    ctx.font = '700 10.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(24, 21, 18, 0.9)';
    const txt = tags.join(' · ');
    ctx.strokeText(txt, 0, barY - 6);
    ctx.fillStyle = '#fde047';
    ctx.fillText(txt, 0, barY - 6);
  }

  ctx.restore();
}
