/**
 * Animated Campfire Scene Renderer (supports both HD-2D Fantasy JRPG sprites and preserved Sumi-e Ink).
 * Renders the Shieldbearer — plus every recruited companion (Lira, Ren, Elias) —
 * gathered around a crackling campfire in front of an ancient sealed stone stele.
 */

import { getJrpgSprite, preloadJrpgSprites } from '../render/jrpg-sprites.js';
import { themeManager } from '../render/theme-manager.js';

const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  seed: i * 1.37 + 0.4,
  speed: 18 + (i % 5) * 6,
  drift: 8 + (i % 4) * 4,
  size: 1.5 + (i % 3) * 0.7,
  phase: (i / 16) * 2400,
}));

export class CampfireSceneRenderer {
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
   * @param {{
   *   floor: number,
   *   biomeId: 'forest' | 'foundry' | 'gardens',
   *   recruitedIds: Set<string> | string[],
   *   riddleSolved: boolean,
   * }} opts
   */
  show(opts) {
    this.stop();
    this.state = {
      floor: opts.floor || 10,
      biomeId: opts.biomeId || 'forest',
      recruitedIds: new Set(opts.recruitedIds ? [...opts.recruitedIds] : []),
      riddleSolved: Boolean(opts.riddleSolved),
      startTime: performance.now(),
    };

    const tick = (now) => {
      if (!this.state) return;
      this._draw(now - this.state.startTime);
      this.rafId = window.requestAnimationFrame(tick);
    };

    this.rafId = window.requestAnimationFrame(tick);
  }

  setRiddleSolved(flag) {
    if (this.state) {
      this.state.riddleSolved = Boolean(flag);
    }
  }

  stop() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _draw(tMs) {
    const ctx = this.ctx;
    if (!ctx || !this.state) return;

    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width || 350));
    const h = Math.max(175, Math.round(rect.height || 195));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const { biomeId, recruitedIds, riddleSolved } = this.state;
    const cx = w * 0.5;
    const groundY = h * 0.77;
    const flicker = 0.92 + Math.sin(tMs * 0.013) * 0.05 + Math.cos(tMs * 0.023) * 0.03;

    // 1. Night / Dusk Sumi-e Sky Backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (biomeId === 'foundry') {
      skyGrad.addColorStop(0, '#16110e');
      skyGrad.addColorStop(0.58, '#291d16');
      skyGrad.addColorStop(1, '#140f0c');
    } else if (biomeId === 'gardens') {
      skyGrad.addColorStop(0, '#0d1326');
      skyGrad.addColorStop(0.58, '#1a2340');
      skyGrad.addColorStop(1, '#10121c');
    } else {
      skyGrad.addColorStop(0, '#111618');
      skyGrad.addColorStop(0.58, '#1d2624');
      skyGrad.addColorStop(1, '#12100e');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Biome Architectural / Natural Silhouette Backdrop
    this._drawBiomeBackdrop(ctx, w, h, groundY, biomeId, tMs);

    // 3. Ancient Carved Seal Stele behind the Campfire
    this._drawSealStele(ctx, cx, groundY - 20, riddleSolved, tMs);

    // 4. Ground & Warm Firelight Glow Pool
    ctx.fillStyle = '#14110f';
    ctx.fillRect(0, groundY, w, h - groundY);

    const glowR = 128 * flicker;
    const fireGlow = ctx.createRadialGradient(cx, groundY - 12, 8, cx, groundY - 10, glowR);
    fireGlow.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
    fireGlow.addColorStop(0.45, 'rgba(220, 88, 28, 0.16)');
    fireGlow.addColorStop(1, 'rgba(20, 17, 15, 0)');
    ctx.fillStyle = fireGlow;
    ctx.fillRect(0, 0, w, h);

    const groundLight = ctx.createRadialGradient(cx, groundY + 12, 10, cx, groundY + 12, 130 * flicker);
    groundLight.addColorStop(0, 'rgba(217, 119, 6, 0.34)');
    groundLight.addColorStop(0.55, 'rgba(120, 53, 15, 0.14)');
    groundLight.addColorStop(1, 'rgba(20, 17, 15, 0)');
    ctx.fillStyle = groundLight;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 10, 145, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5. Seated Party Members Around the Fire (back row first, then foreground!)
    const hasLira = recruitedIds.has('lira');
    const hasRen = recruitedIds.has('ren');
    const hasElias = recruitedIds.has('elias');
    const partyCount = 1 + (hasLira ? 1 : 0) + (hasRen ? 1 : 0) + (hasElias ? 1 : 0);

    if (themeManager.isJrpg()) {
      this._drawJrpgCampParty(ctx, cx, groundY, tMs, flicker, { hasLira, hasRen, hasElias, partyCount });
    } else {
      // Back-left: Ren (if recruited)
      if (hasRen) {
        this._drawSeatedRen(ctx, cx - 96, groundY + 2, tMs, flicker);
      }

      // Back-right: Elias (if recruited)
      if (hasElias) {
        this._drawSeatedElias(ctx, cx + 96, groundY + 2, tMs, flicker);
      }

      // Front-left: Shieldbearer (always seated by the fire; slightly closer when solo)
      const heroX = partyCount === 1 ? cx - 64 : cx - 62;
      this._drawSeatedShieldbearer(ctx, heroX, groundY + 12, tMs, flicker);

      // Front-right: Lira (if recruited)
      if (hasLira) {
        this._drawSeatedLira(ctx, cx + 62, groundY + 12, tMs, flicker);
      }
    }

    // 6. Flickering Campfire Stones, Crossed Logs, Layered Flames & Rising Embers
    this._drawCampfire(ctx, cx, groundY + 8, tMs, flicker);

    // 7. Lacquer Scroll Frame & Party Roster Label
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    const names = ['Щитоносец'];
    if (hasLira) names.push('Лира');
    if (hasRen) names.push('Рен');
    if (hasElias) names.push('Элиас');

    ctx.fillStyle = 'rgba(14, 12, 10, 0.72)';
    ctx.fillRect(8, h - 24, w - 16, 17);
    ctx.font = '700 9.5px Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#e6dac0';
    ctx.textAlign = 'left';
    ctx.fillText(`У КОСТРА (${partyCount}): ${names.join(' · ')}`, 14, h - 12);

    ctx.textAlign = 'right';
    ctx.fillStyle = riddleSolved ? '#facc15' : '#f87171';
    ctx.fillText(riddleSolved ? 'ПЕЧАТЬ ОТКРЫТА' : 'ПЕЧАТЬ ЗАКРЫТА', w - 14, h - 12);

    ctx.restore();
  }

  _drawBiomeBackdrop(ctx, w, h, groundY, biomeId, tMs) {
    if (biomeId === 'forest') {
      // Pale crescent moon
      ctx.fillStyle = 'rgba(243, 235, 216, 0.72)';
      ctx.beginPath();
      ctx.arc(w - 44, 32, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#141a1c';
      ctx.beginPath();
      ctx.arc(w - 39, 29, 11, 0, Math.PI * 2);
      ctx.fill();

      // Sumi-e pine silhouettes along horizon
      ctx.fillStyle = '#0d1211';
      const trees = [24, 56, 88, w - 88, w - 52, w - 22];
      for (let i = 0; i < trees.length; i++) {
        const tx = trees[i];
        const th = 58 + (i % 3) * 18;
        ctx.beginPath();
        ctx.moveTo(tx, groundY - th);
        ctx.lineTo(tx - 16, groundY + 2);
        ctx.lineTo(tx + 16, groundY + 2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (biomeId === 'foundry') {
      // Industrial stone pillars & broken cogwheel silhouette
      ctx.fillStyle = '#120d0a';
      ctx.fillRect(18, 0, 22, groundY + 2);
      ctx.fillRect(w - 40, 0, 22, groundY + 2);
      ctx.strokeStyle = 'rgba(180, 120, 60, 0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.82, 46, 28, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // False Sky Gardens: crystal dome ribs & stars
      ctx.strokeStyle = 'rgba(148, 197, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w * 0.5, groundY + 12, w * 0.52, Math.PI, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 18; i++) {
        const sx = ((i * 67 + 19) % Math.max(1, w - 24)) + 12;
        const sy = 14 + ((i * 37) % Math.max(1, Math.round(groundY * 0.58)));
        const tw = 0.35 + 0.45 * Math.abs(Math.sin(tMs * 0.002 + i));
        ctx.fillStyle = `rgba(254, 249, 195, ${tw.toFixed(2)})`;
        ctx.fillRect(sx, sy, 2, 2);
      }
    }
  }

  _drawSealStele(ctx, cx, baseY, solved, tMs) {
    const pulse = 0.72 + Math.sin(tMs * 0.005) * 0.28;
    ctx.save();
    ctx.translate(cx, baseY);

    // Tall ancient carved stone pillar
    ctx.fillStyle = '#1b1815';
    ctx.strokeStyle = solved ? '#d4af37' : '#4a4138';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, 16);
    ctx.lineTo(-18, -74);
    ctx.lineTo(0, -86);
    ctx.lineTo(18, -74);
    ctx.lineTo(22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing spiral rune carved into the stele
    const runeCol = solved
      ? `rgba(250, 204, 21, ${(0.8 + pulse * 0.2).toFixed(2)})`
      : `rgba(220, 38, 38, ${(0.45 + pulse * 0.35).toFixed(2)})`;

    if (solved) {
      const aura = ctx.createRadialGradient(0, -48, 2, 0, -48, 30);
      aura.addColorStop(0, 'rgba(250, 204, 21, 0.35)');
      aura.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -48, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = runeCol;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.4; a += 0.24) {
      const r = a * 1.05;
      const px = Math.cos(a) * r;
      const py = -48 + Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawJrpgCampParty(ctx, cx, groundY, tMs, flicker, { hasLira, hasRen, hasElias, partyCount }) {
    const drawCamper = (key, x, y, size, flipX, seatCol, phase) => {
      const breath = Math.sin(tMs * 0.0035 + phase);
      ctx.save();
      ctx.translate(x, y);

      // Camp log / stone seat under hero
      ctx.fillStyle = seatCol;
      ctx.strokeStyle = '#120f0c';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 3, 24, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm firelight reflection glow around seated hero
      const rim = ctx.createRadialGradient(flipX ? -12 : 12, -26, 4, 0, -28, 36);
      rim.addColorStop(0, `rgba(251, 146, 60, ${(0.28 * flicker).toFixed(2)})`);
      rim.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(0, -28, 36, 0, Math.PI * 2);
      ctx.fill();

      const img = getJrpgSprite(key);
      if (img) {
        ctx.save();
        // Slight seated squat compression + gentle breathing
        const sx = (flipX ? -1 : 1) * (1 + breath * 0.012);
        const sy = 0.92 - breath * 0.016;
        ctx.scale(sx, sy);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, -size * 0.5, -size + 6, size, size);
        ctx.restore();
      }
      ctx.restore();
    };

    // Back row first for proper depth
    if (hasRen) {
      drawCamper('ren_idle', cx - 104, groundY + 2, 74, false, '#3b2d22', 1.6);
    }
    if (hasElias) {
      drawCamper('elias_idle', cx + 104, groundY + 2, 74, true, '#333b52', 2.4);
    }

    // Foreground left: Shieldbearer (always present!)
    const heroX = partyCount === 1 ? cx - 64 : cx - 60;
    drawCamper('hero_idle', heroX, groundY + 13, 84, false, '#4a3525', 0);

    // Foreground right: Lira
    if (hasLira) {
      drawCamper('lira_idle', cx + 60, groundY + 13, 82, true, '#3b362b', 0.9);
    }
  }

  _drawSeatedShieldbearer(ctx, x, y, tMs, flicker) {
    const breath = Math.sin(tMs * 0.0032) * 1.4;
    ctx.save();
    ctx.translate(x, y);

    // Log seat
    ctx.fillStyle = '#2b2017';
    ctx.strokeStyle = '#120e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-6, 4, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tower shield leaning against log behind/beside hero
    ctx.save();
    ctx.translate(-26, -18);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#161311';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(12, -16);
    ctx.lineTo(10, 16);
    ctx.lineTo(0, 24);
    ctx.lineTo(-9, 16);
    ctx.lineTo(-9, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Small spiral mark on shield
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(1, 0, 5, 0, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();

    // Seated body & draped cloak facing right toward fire
    ctx.fillStyle = '#14110f';
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.quadraticCurveTo(-20, -28 + breath, -8, -42 + breath);
    ctx.lineTo(10, -38 + breath);
    ctx.quadraticCurveTo(18, -16, 20, 4);
    ctx.closePath();
    ctx.fill();

    // Warm firelight rim on right side of cloak
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.55 * flicker).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(8, -37 + breath);
    ctx.quadraticCurveTo(16, -16, 18, 2);
    ctx.stroke();

    // Vermilion sash
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -34 + breath);
    ctx.quadraticCurveTo(-18, -22, -24, -8);
    ctx.stroke();

    // Hand extended toward campfire warmth
    ctx.strokeStyle = '#1f1a17';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -24 + breath);
    ctx.lineTo(24, -20 + breath);
    ctx.stroke();

    // Kabuto helmet & gold crest + visor
    ctx.fillStyle = '#12100e';
    ctx.beginPath();
    ctx.arc(1, -50 + breath, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e5b832';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -58 + breath);
    ctx.quadraticCurveTo(2, -65 + breath, 10, -59 + breath);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(4, -52 + breath, 6, 2.2);

    ctx.restore();
  }

  _drawSeatedLira(ctx, x, y, tMs, flicker) {
    const breath = Math.sin(tMs * 0.0036 + 1.1) * 1.3;
    ctx.save();
    ctx.translate(x, y);

    // Stone seat
    ctx.fillStyle = '#2a241f';
    ctx.beginPath();
    ctx.ellipse(4, 4, 20, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Curved Yumi bow resting beside her
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(22, -22, 24, -0.95, 0.95);
    ctx.stroke();

    // Seated ranger silhouette in emerald haori facing left toward fire
    ctx.fillStyle = '#193324';
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.quadraticCurveTo(18, -24 + breath, 6, -38 + breath);
    ctx.lineTo(-10, -35 + breath);
    ctx.quadraticCurveTo(-16, -14, -18, 4);
    ctx.closePath();
    ctx.fill();

    // Warm firelight rim on left side facing campfire
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.55 * flicker).toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, -34 + breath);
    ctx.quadraticCurveTo(-15, -14, -16, 2);
    ctx.stroke();

    // Hooded head + vermilion scarf
    ctx.fillStyle = '#14110f';
    ctx.beginPath();
    ctx.arc(-1, -46 + breath, 9.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(4, -38 + breath);
    ctx.quadraticCurveTo(18, -36, 24, -22);
    ctx.quadraticCurveTo(12, -28, 2, -31 + breath);
    ctx.fill();

    ctx.restore();
  }

  _drawSeatedRen(ctx, x, y, tMs, flicker) {
    const breath = Math.sin(tMs * 0.0042 + 2.2) * 1.2;
    ctx.save();
    ctx.translate(x, y);

    // Agile crouching assassin silhouette facing fire
    ctx.fillStyle = '#161311';
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.quadraticCurveTo(-15, -22 + breath, -4, -32 + breath);
    ctx.lineTo(10, -28 + breath);
    ctx.quadraticCurveTo(15, -12, 16, 4);
    ctx.closePath();
    ctx.fill();

    // Crimson scarf
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-4, -28 + breath);
    ctx.quadraticCurveTo(-16, -24, -22, -12);
    ctx.stroke();

    // Head + distinctive wolf ears + glowing gold eye
    ctx.fillStyle = '#14110f';
    ctx.beginPath();
    ctx.arc(1, -39 + breath, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, -45 + breath);
    ctx.lineTo(-8, -56 + breath);
    ctx.lineTo(0, -47 + breath);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2, -46 + breath);
    ctx.lineTo(7, -56 + breath);
    ctx.lineTo(8, -44 + breath);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.fillRect(3, -41 + breath, 4, 2);

    // Warm firelight edge
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.45 * flicker).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9, -27 + breath);
    ctx.lineTo(15, 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawSeatedElias(ctx, x, y, tMs, flicker) {
    const breath = Math.sin(tMs * 0.0028 + 0.7) * 1.4;
    ctx.save();
    ctx.translate(x, y);

    // Planted crystal prism staff glowing softly beside him
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(18, 4);
    ctx.lineTo(20, -56);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(20, -66);
    ctx.lineTo(25, -58);
    ctx.lineTo(20, -50);
    ctx.lineTo(15, -58);
    ctx.closePath();
    ctx.fill();

    // Subtle golden halo behind hood
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -42 + breath, 13, 0, Math.PI * 2);
    ctx.stroke();

    // Cross-legged indigo meditation robe
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.quadraticCurveTo(-14, -22 + breath, -5, -34 + breath);
    ctx.lineTo(7, -34 + breath);
    ctx.quadraticCurveTo(16, -20 + breath, 18, 4);
    ctx.closePath();
    ctx.fill();

    // Gold center sash
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-1, -33 + breath);
    ctx.lineTo(-1, 3);
    ctx.stroke();

    // Hooded head
    ctx.fillStyle = '#12100e';
    ctx.beginPath();
    ctx.arc(0, -42 + breath, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Warm firelight edge
    ctx.strokeStyle = `rgba(251, 146, 60, ${(0.45 * flicker).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -33 + breath);
    ctx.lineTo(-16, 2);
    ctx.stroke();

    ctx.restore();
  }

  _drawCampfire(ctx, cx, cy, tMs, flicker) {
    ctx.save();
    ctx.translate(cx, cy);

    // Crossed dark inked logs
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.lineTo(18, -3);
    ctx.moveTo(-16, -3);
    ctx.lineTo(18, 5);
    ctx.stroke();

    // Stone ring around fire
    ctx.fillStyle = '#2d2722';
    ctx.strokeStyle = '#120f0d';
    ctx.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(i * 7.5, 6 + Math.abs(i) * 0.5, 5.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Layered animated Sumi-e flames (vermilion -> amber -> bright gold core)
    const sway1 = Math.sin(tMs * 0.011) * 4;
    const sway2 = Math.cos(tMs * 0.017) * 3;
    const h1 = 36 * flicker;

    // Outer vermilion flame
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.quadraticCurveTo(-18, -16, sway1, -h1);
    ctx.quadraticCurveTo(18, -16, 14, 2);
    ctx.closePath();
    ctx.fill();

    // Mid amber flame
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-12, -13, sway2 * 0.9, -h1 * 0.78);
    ctx.quadraticCurveTo(12, -13, 10, 2);
    ctx.closePath();
    ctx.fill();

    // Bright gold core
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-5, 2);
    ctx.quadraticCurveTo(-6, -8, sway1 * 0.4, -h1 * 0.45);
    ctx.quadraticCurveTo(6, -8, 5, 2);
    ctx.closePath();
    ctx.fill();

    // Rising glowing embers
    for (const em of EMBERS) {
      const cycle = ((tMs + em.phase) % 2400) / 2400;
      const ex = Math.sin(cycle * Math.PI * 3 + em.seed) * em.drift;
      const ey = -12 - cycle * 96;
      const alpha = Math.sin(cycle * Math.PI) * 0.9;
      ctx.fillStyle = cycle < 0.45
        ? `rgba(254, 240, 138, ${alpha.toFixed(2)})`
        : `rgba(249, 115, 22, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, em.size * (1 - cycle * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
