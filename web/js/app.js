/**
 * App entrypoint for Aegis of the Spiral (Full 16-bit Pixel-Art UI, Forest/Mountain Arena,
 * Single-Slot Evolving Companion Pictograms & Interactive Tutorial).
 */

import { SoundEngine } from './audio/sfx.js';
import { BIOME_NAME, FLOOR_ENCOUNTERS } from './data/encounters.js';
import { COMPANIONS, COMPANION_BY_ID } from './data/heroes.js';
import { SimulationClock } from './engine/clock.js';
import { BALANCE, CombatEngine } from './engine/combat-engine.js';
import { getDailySeed } from './engine/rng.js';
import { telegram } from './platform/telegram.js';
import { ArenaRenderer } from './render/arena-renderer.js';
import { EffectsManager } from './render/particles.js';
import { sharedSpriteBank } from './render/pixel-sprites.js';
import { TutorialManager } from './ui/tutorial.js';

function el(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node;
}

const dom = {
  biomeLabel: el('biome-label'),
  floorLabel: el('floor-label'),
  btnSound: el('btn-sound'),
  imgSound: /** @type {HTMLImageElement} */ (el('img-sound')),
  btnPause: el('btn-pause'),
  imgPause: /** @type {HTMLImageElement} */ (el('img-pause')),
  hpText: el('hp-text'),
  hpFill: el('hp-fill'),
  spiralText: el('spiral-text'),
  spiralFill: el('spiral-fill'),
  streakPill: el('streak-pill'),
  arenaCanvas: /** @type {HTMLCanvasElement} */ (el('arena-canvas')),
  overdriveBanner: el('overdrive-banner'),
  unisonBanner: el('unison-banner'),
  hintToast: el('hint-toast'),
  targetName: el('target-name'),
  targetStatus: el('target-status'),
  targetHpFill: el('target-hp-fill'),
  targetHpText: el('target-hp-text'),
  partyDock: el('party-dock'),
  btnImpulse: /** @type {HTMLButtonElement} */ (el('btn-impulse')),
  imgImpulse: /** @type {HTMLImageElement} */ (el('img-impulse')),
  impulseSub: el('impulse-sub'),
  btnOverdrive: /** @type {HTMLButtonElement} */ (el('btn-overdrive')),
  imgOverdrive: /** @type {HTMLImageElement} */ (el('img-overdrive')),
  overdriveSub: el('overdrive-sub'),
  btnBlock: /** @type {HTMLButtonElement} */ (el('btn-block')),
  imgShield: /** @type {HTMLImageElement} */ (el('img-shield')),
  blockCdMask: el('block-cd-mask'),
  blockLabel: el('block-label'),
  blockMeta: el('block-meta'),
  tutorialBanner: el('tutorial-banner'),
  tutorialTitle: el('tutorial-title'),
  tutorialBody: el('tutorial-body'),
  btnSkipTutorial: el('btn-skip-tutorial'),
  tooltipOverlay: el('tooltip-overlay'),
  tooltipEyebrow: el('tooltip-eyebrow'),
  tooltipTitle: el('tooltip-title'),
  tooltipBody: el('tooltip-body'),
  btnCloseTooltip: el('btn-close-tooltip'),
  overlay: el('overlay'),
  modalEyebrow: el('modal-eyebrow'),
  modalTitle: el('modal-title'),
  modalDesc: el('modal-desc'),
  modalLegend: el('modal-legend'),
  tutorialToggleWrap: el('tutorial-toggle-wrap'),
  chkTutorial: /** @type {HTMLInputElement} */ (el('chk-tutorial')),
  modalStats: el('modal-stats'),
  btnPrimary: /** @type {HTMLButtonElement} */ (el('btn-primary')),
  btnSecondary: /** @type {HTMLButtonElement} */ (el('btn-secondary')),
};

const clock = new SimulationClock();
const fx = new EffectsManager();
const sfx = new SoundEngine();
const tutorial = new TutorialManager();
const engine = new CombatEngine({ seed: getDailySeed() });
const renderer = new ArenaRenderer(dom.arenaCanvas, fx);

let modalMode = 'start';
let tooltipOpen = false;
let lastFrameTime = 0;
let floorTutorialTimer = null;

/** @type {Record<string, { btn: HTMLButtonElement, iconImg: HTMLImageElement, cdCurtain: HTMLElement, cdNum: HTMLElement, tierPip: HTMLElement, chargeFill: HTMLElement, lastIconKey: string }>} */
const partyDom = {};

function initStaticPixelIcons() {
  dom.imgPause.src = sharedSpriteBank.toDataUrl('icon_pause', 2);
  dom.imgImpulse.src = sharedSpriteBank.toDataUrl('icon_impulse', 2);
  dom.imgOverdrive.src = sharedSpriteBank.toDataUrl('icon_overdrive', 2);
  dom.imgShield.src = sharedSpriteBank.toDataUrl('icon_shield', 3);
  updateSoundIcon();
}

function updateSoundIcon() {
  dom.imgSound.src = sharedSpriteBank.toDataUrl(sfx.muted ? 'icon_sound_off' : 'icon_sound_on', 2);
}

function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function setHint(html) {
  dom.hintToast.innerHTML = html;
}

function refreshClockPause() {
  clock.paused = Boolean(modalMode || tooltipOpen || tutorial.activeStep);
}

// ---------- Interactive Tutorial ----------
function clearTutorialSpotlight() {
  for (const node of document.querySelectorAll('.tutorial-spotlight')) {
    node.classList.remove('tutorial-spotlight');
  }
}

function showTutorialStep(stepId) {
  if (modalMode || tooltipOpen) return;
  const step = tutorial.trigger(stepId);
  if (!step) return;

  clearTutorialSpotlight();
  dom.tutorialTitle.textContent = step.title;
  dom.tutorialBody.innerHTML = step.body;
  dom.tutorialBanner.classList.remove('hidden');

  const targetEl = document.querySelector(step.targetSelector);
  if (targetEl) targetEl.classList.add('tutorial-spotlight');

  refreshClockPause();
  telegram.haptic('warning');
}

function dismissTutorialBanner() {
  clearTutorialSpotlight();
  dom.tutorialBanner.classList.add('hidden');
  refreshClockPause();
}

// ---------- Long-Press Pixel Tooltip ----------
function openCompanionTooltip(def) {
  tooltipOpen = true;
  dom.tooltipEyebrow.textContent = `${def.name.toUpperCase()} · ${def.role.toUpperCase()}`;
  dom.tooltipTitle.textContent = def.name;
  dom.tooltipBody.innerHTML = `
    <div class="tooltip-row"><b>1) ${def.basicSkill.name}</b><br/>${def.basicSkill.summary}</div>
    <div class="tooltip-row"><b>2) ${def.evolvedSkill.name}</b><br/>${def.evolvedSkill.summary}</div>
    <div class="tooltip-row"><b>ПАССИВКА · ${def.passive.name}:</b> ${def.passive.summary}</div>
  `;
  dom.tooltipOverlay.classList.remove('hidden');
  refreshClockPause();
  telegram.haptic('selection');
}

function closeTooltip() {
  tooltipOpen = false;
  dom.tooltipOverlay.classList.add('hidden');
  refreshClockPause();
}

// ---------- Single-Slot Pictogram Companion Dock ----------
function buildPartyDock() {
  dom.partyDock.innerHTML = '';

  for (const def of COMPANIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'comp-slot-btn';
    btn.dataset.companion = def.id;
    btn.setAttribute('aria-label', `${def.name}: навык`);

    const accentBar = document.createElement('span');
    accentBar.className = 'comp-accent-bar';
    accentBar.style.background = def.accent;

    const tierPip = document.createElement('span');
    tierPip.className = 'comp-tier-pip';
    tierPip.textContent = 'I';

    const keyTag = document.createElement('span');
    keyTag.className = 'comp-key-tag';
    keyTag.textContent = def.keyHint;

    const iconImg = document.createElement('img');
    iconImg.className = 'px-img comp-slot-icon';
    iconImg.alt = '';
    iconImg.src = sharedSpriteBank.toDataUrl(def.basicSkill.iconKey, 3);

    const cdCurtain = document.createElement('span');
    cdCurtain.className = 'comp-cd-curtain';
    cdCurtain.style.transform = 'scaleY(0)';

    const cdNum = document.createElement('span');
    cdNum.className = 'comp-cd-num';

    const chargeTrack = document.createElement('span');
    chargeTrack.className = 'comp-charge-track';
    const chargeFill = document.createElement('span');
    chargeFill.className = 'comp-charge-fill';
    chargeFill.style.width = '0%';
    chargeTrack.append(chargeFill);

    btn.append(accentBar, tierPip, keyTag, iconImg, cdCurtain, cdNum, chargeTrack);

    // Tap = cast active skill (Tier 1 or evolved Tier 2); Long-press (360ms) = pixel tooltip!
    let pressTimer = null;
    let longPressed = false;

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sfx.unlock();
      longPressed = false;
      pressTimer = window.setTimeout(() => {
        longPressed = true;
        openCompanionTooltip(def);
      }, 360);
    });

    const cancelHold = () => {
      if (pressTimer) {
        window.clearTimeout(pressTimer);
        pressTimer = null;
      }
    };

    btn.addEventListener('pointerup', (e) => {
      e.preventDefault();
      cancelHold();
      if (!longPressed) {
        handleCompanionTap(def.id);
      }
    });
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);

    dom.partyDock.append(btn);
    partyDom[def.id] = {
      btn,
      iconImg,
      cdCurtain,
      cdNum,
      tierPip,
      chargeFill,
      lastIconKey: def.basicSkill.iconKey,
    };
  }
}

// ---------- Modals ----------
function buildStatsMarkup(stats) {
  const totalDef = stats.perfectGuards + stats.normalBlocks + stats.hitsTaken;
  const perfectPct = totalDef > 0 ? Math.round((stats.perfectGuards / totalDef) * 100) : 0;
  const rows = [
    ['ИДЕАЛ. БЛОКОВ', `${stats.perfectGuards} (${perfectPct}%)`],
    ['СИНЕРГИЙ/UNISON', `${stats.synergies} / ${stats.unisons}`],
    ['ПРЕРВАНО КРАСН.', String(stats.interrupts)],
    ['ВРЕМЯ БОЯ', formatTime(stats.elapsedMs)],
  ];
  return rows
    .map(
      ([label, val]) =>
        `<div class="stat-box"><span class="stat-label">${label}</span><span class="stat-val">${val}</span></div>`,
    )
    .join('');
}

function showModal(mode, opts = {}) {
  modalMode = mode;
  dom.overlay.classList.remove('hidden');

  dom.modalLegend.classList.toggle('hidden', mode !== 'start' && mode !== 'pause');
  dom.tutorialToggleWrap.classList.toggle('hidden', mode !== 'start');
  dom.modalStats.classList.toggle('hidden', mode === 'start');
  dom.btnSecondary.classList.toggle('hidden', mode === 'start');

  if (mode === 'start') {
    dom.chkTutorial.checked = tutorial.enabled;
    dom.modalEyebrow.textContent = `AEGIS v0.3 · ${getDailySeed()}`;
    dom.modalTitle.textContent = 'ЩИТ ПРОРЫВА';
    dom.modalDesc.innerHTML =
      'Парируй в окно <b>0.2с</b>, копи заряд напарников и превращай их пиктограммы в <b>Мину, Теневой шаг и Заморозку</b>! Пропуск удара сбрасывает часть заряда.';
    dom.btnPrimary.textContent = 'НАЧАТЬ ПРОРЫВ';
    telegram.setBackButton(null);
  } else if (mode === 'pause') {
    dom.modalEyebrow.textContent = `ПАУЗА · ЭТАЖ ${engine.getEncounter().floor}/${FLOOR_ENCOUNTERS.length}`;
    dom.modalTitle.textContent = 'ПЕРЕДЫШКА';
    dom.modalDesc.innerHTML =
      'Удерживай любую пиктограмму напарника в бою, чтобы открыть описание обоих навыков и пассивки на паузе.';
    dom.modalStats.innerHTML = buildStatsMarkup(engine.stats);
    dom.btnPrimary.textContent = 'ПРОДОЛЖИТЬ';
    dom.btnSecondary.textContent = 'ЗАНОВО С 1 ЭТАЖА';
    telegram.setBackButton(() => closeModalAndResume());
  } else if (mode === 'floor_clear') {
    const nextEnc = FLOOR_ENCOUNTERS[engine.floorIndex + 1];
    const joined = nextEnc?.joinedCompanion ? COMPANION_BY_ID[nextEnc.joinedCompanion] : null;
    dom.modalEyebrow.textContent = `ПРОХОД ОТКРЫТ · ЭТАЖ ${opts.floor}`;
    dom.modalTitle.textContent = joined ? `+ ${joined.name.toUpperCase()} В ОТРЯД!` : 'ЭТАЖ ЗАЧИЩЕН!';
    dom.modalDesc.innerHTML = joined
      ? `Восстановлено <b>+${BALANCE.floorHealAmount} HP</b>. Присоединяется <b>${joined.name}</b> (${joined.role}) — удерживай пиктограмму для деталей!`
      : `Отряд продвигается выше! Восстановлено <b>+${BALANCE.floorHealAmount} HP</b>.`;
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = `НА ЭТАЖ ${opts.nextFloor}`;
    dom.btnSecondary.textContent = 'ЗАНОВО С 1 ЭТАЖА';
    telegram.setBackButton(null);
  } else if (mode === 'victory') {
    dom.modalEyebrow.textContent = 'ИЗУМРУДНЫЙ ПЕРЕВАЛ ПРОЙДЕН';
    dom.modalTitle.textContent = 'ПОБЕДА!';
    dom.modalDesc.innerHTML =
      '<b>Буровой Страж-01</b> повержен! Отличный контроль ритма и эволюции навыков отряда.';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'ПРОЙТИ ЕЩЁ РАЗ';
    dom.btnSecondary.classList.add('hidden');
    telegram.setBackButton(null);
  } else if (mode === 'defeat') {
    dom.modalEyebrow.textContent = `ПОРАЖЕНИЕ · ЭТАЖ ${opts.floor || engine.getEncounter().floor}`;
    dom.modalTitle.textContent = 'ЩИТ ПРОБИТ';
    dom.modalDesc.innerHTML =
      'Не пропускай удары, чтобы быстрее заряжать <b>Мину, Шаг и Заморозку</b> напарников!';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'ПОВТОРИТЬ ЭТАЖ';
    dom.btnSecondary.textContent = 'СНАЧАЛА С 1 ЭТАЖА';
    telegram.setBackButton(null);
  }

  refreshClockPause();
}

function closeModalAndResume() {
  modalMode = null;
  dom.overlay.classList.add('hidden');
  refreshClockPause();
  telegram.setBackButton(() => {
    if (engine.status === 'fighting' && !modalMode && !tooltipOpen) {
      showModal('pause');
    }
  });
}

// ---------- Wire Combat Engine Events ----------
engine.onEvent((ev) => {
  switch (ev.type) {
    case 'FLOOR_LOADED':
      dom.biomeLabel.textContent = BIOME_NAME.toUpperCase();
      dom.floorLabel.textContent = `ЭТАЖ ${ev.floor} / ${ev.totalFloors}`;
      setHint(ev.hint);
      fx.clear();
      if (floorTutorialTimer) {
        window.clearTimeout(floorTutorialTimer);
        floorTutorialTimer = null;
      }
      break;

    case 'COMBAT_START':
      if (ev.floor === 2 && tutorial.canTrigger('kira_basic')) {
        floorTutorialTimer = window.setTimeout(() => showTutorialStep('kira_basic'), 450);
      } else if (ev.floor === 4 && tutorial.canTrigger('elias_prism')) {
        floorTutorialTimer = window.setTimeout(() => showTutorialStep('elias_prism'), 450);
      }
      break;

    case 'COMPANION_EVOLVED':
      fx.spawnShockwave(ev.gx, ev.gy, '#facc15', 70, 280);
      fx.spawnBurst(ev.gx, ev.gy, 28, '#fef08a', 14, 140);
      fx.spawnText(ev.gx, ev.gy, 68, 'НАВЫК II!', '#facc15', 1.05);
      sfx.playUnison();
      telegram.haptic('success');
      if (ev.heroId === 'ren' && tutorial.canTrigger('ren_evolved')) {
        showTutorialStep('ren_evolved');
      }
      break;

    case 'TELEGRAPH_FLASH':
      sfx.playTelegraphFlash(ev.telegraphType);
      if (ev.telegraphType === 'amber' && tutorial.canTrigger('perfect_guard')) {
        showTutorialStep('perfect_guard');
      }
      break;

    case 'GUARD_STANCE':
      sfx.playGuardStance();
      telegram.haptic('light');
      break;

    case 'PERFECT_GUARD':
      clock.triggerHitStop(ev.hitStopMs);
      fx.triggerShake(ev.isRedParry || ev.detonatedMines > 0 ? 10 : 6);
      fx.triggerScreenFlash(
        ev.isPurpleReflect ? '#e879f9' : '#fef08a',
        ev.isRedParry || ev.detonatedMines > 0 ? 0.28 : 0.16,
      );
      fx.spawnShockwave(
        ev.gx,
        ev.gy,
        ev.isPurpleReflect ? '#c084fc' : ev.isOverdrive ? '#facc15' : '#38bdf8',
        ev.isOverdrive ? 150 : 120,
      );
      fx.spawnBurst(ev.gx, ev.gy, 28, ev.isPurpleReflect ? '#e879f9' : '#fef08a', 16, 180);
      fx.spawnText(
        ev.gx,
        ev.gy,
        70,
        ev.isRedParry
          ? 'КРАСНЫЙ ПАРИРОВАН!'
          : ev.isPurpleReflect
            ? 'ЛУЧ ОТРАЖЁН!'
            : ev.streak > 1
              ? `ИДЕАЛЬНЫЙ x${ev.streak}!`
              : 'ИДЕАЛЬНЫЙ БЛОК!',
        ev.isPurpleReflect ? '#f0abfc' : '#facc15',
        ev.isRedParry ? 1.15 : 1.0,
      );
      sfx.playPerfectGuard(ev.streak, ev.isRedParry);
      telegram.haptic(ev.isRedParry || ev.isPurpleReflect ? 'success' : 'heavy');
      break;

    case 'SYNERGY_MINE_DETONATE':
      fx.triggerShake(11);
      fx.spawnShockwave(ev.gx, ev.gy, '#fb923c', 165, 380);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#fb923c', 24, 210);
      fx.spawnText(ev.gx, ev.gy, 78, `ДЕТОНАЦИЯ -${ev.damage}!`, '#fb923c', 1.18);
      sfx.playSynergyBurst();
      telegram.haptic('success');
      break;

    case 'SYNERGY_PRISM_SPLIT':
      fx.triggerShake(8);
      fx.spawnBurst(ev.gx, ev.gy, 28, '#38bdf8', 20, 185);
      for (const e of engine.enemies) {
        if (e.state !== 'dead' || e.hitFlashMs > 0) {
          fx.spawnBeam(
            ev.gx,
            ev.gy,
            e.gx,
            e.gy,
            ev.source === 'purple_reflect' ? '#e879f9' : '#38bdf8',
            6,
            300,
          );
        }
      }
      fx.spawnText(ev.gx, ev.gy, 72, 'ПРИЗМА x3!', '#7dd3fc', 1.15);
      sfx.playSynergyBurst();
      telegram.haptic('success');
      break;

    case 'UNISON_TRIGGERED':
      clock.triggerHitStop(ev.hitStopMs || 90);
      fx.triggerShake(10);
      fx.triggerScreenFlash('#facc15', 0.26);
      fx.spawnShockwave(ev.gx, ev.gy, '#facc15', 140, 360);
      fx.spawnBurst(ev.gx, ev.gy, 28, '#fef08a', 22, 195);
      fx.spawnText(ev.gx, ev.gy, 80, `UNISON! -${ev.damage}`, '#fef08a', 1.15);
      sfx.playUnison();
      telegram.haptic('success');
      break;

    case 'SKILL_CAST':
      if (ev.hitStopMs) clock.triggerHitStop(ev.hitStopMs);
      sfx.playSkillCast(ev.skillId === 'harpoon_shot' ? 'harpoon_drill' : ev.skillId);
      telegram.haptic(ev.interruptedRed ? 'success' : 'light');
      if (ev.interruptedRed) {
        fx.triggerShake(9);
        fx.spawnBurst(ev.gx, ev.gy, 28, '#facc15', 18, 175);
        fx.spawnText(ev.gx, ev.gy, 76, 'ПРЕРВАНО!', '#fef08a', 1.12);
      } else if (ev.overheated) {
        fx.spawnText(ev.gx, ev.gy, 72, 'ПЕРЕГРЕВ +45%', '#fb923c', 1.0);
      }
      if (ev.skillId === 'harpoon_shot') {
        fx.spawnBeam(engine.companions.kira.gx, engine.companions.kira.gy, ev.gx, ev.gy, '#fb923c', 4, 210);
      }
      break;

    case 'PRISM_PLACED':
      sfx.playSkillCast('crystal_prism');
      fx.spawnShockwave(ev.gx, ev.gy, '#38bdf8', 75, 280);
      fx.spawnText(ev.gx, ev.gy, 60, 'ПРИЗМА', '#7dd3fc', 0.95);
      telegram.haptic('light');
      break;

    case 'FROST_CHAINS':
      sfx.playSkillCast('frost_chains');
      fx.triggerScreenFlash('#38bdf8', 0.16);
      fx.spawnText(2.9, 1.8, 66, 'ЗАМОРОЗКА -40%', '#a5f3fc', 1.05);
      telegram.haptic('medium');
      break;

    case 'ISHTAR_LIGHT':
      sfx.playHeal();
      fx.spawnBurst(ev.gx, ev.gy, 26, '#4ade80', 14, 120);
      fx.spawnText(
        engine.hero.gx,
        engine.hero.gy,
        78,
        ev.cleansed ? `+${ev.healed} HP · ОЧИЩ.` : `+${ev.healed} HP`,
        '#4ade80',
        1.0,
      );
      break;

    case 'ALLY_STUNNED':
      fx.spawnBurst(ev.gx, ev.gy, 24, '#a855f7', 16, 140);
      fx.spawnText(ev.gx, ev.gy, 64, `${ev.name} ОГЛУШЁН!`, '#d8b4fe', 1.0);
      telegram.haptic('error');
      break;

    case 'NORMAL_BLOCK':
      fx.triggerShake(3);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#38bdf8', 10, 110);
      fx.spawnText(ev.gx, ev.gy, 62, `БЛОК -${ev.damageTaken}`, '#7dd3fc', 0.92);
      sfx.playNormalBlock();
      telegram.haptic('medium');
      break;

    case 'HERO_HIT':
      fx.triggerShake(ev.isRedPierce ? 11 : 7);
      fx.triggerScreenFlash('#ef4444', ev.isRedPierce ? 0.3 : 0.18);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#ef4444', 16, 150);
      fx.spawnText(
        ev.gx,
        ev.gy,
        66,
        ev.isRedPierce ? `ПРОБИТ -${ev.damage}` : `-${ev.damage}`,
        '#fca5a5',
        ev.isRedPierce ? 1.15 : 1.0,
      );
      sfx.playHitTaken(ev.isRedPierce);
      telegram.haptic('error');
      break;

    case 'RED_UNBLOCKABLE_WARN':
      fx.spawnText(engine.hero.gx, engine.hero.gy, 78, 'НЕБЛОКИРУЕМАЯ!', '#ef4444', 1.02);
      telegram.haptic('warning');
      break;

    case 'SPIRAL_IMPULSE':
      clock.triggerHitStop(ev.hitStopMs);
      fx.triggerShake(ev.interruptedRed ? 10 : 6);
      fx.spawnShockwave(ev.gx, ev.gy, '#38bdf8', 110);
      fx.spawnBurst(ev.gx, ev.gy, 26, ev.interruptedRed ? '#facc15' : '#38bdf8', 20, 175);
      fx.spawnText(
        ev.gx,
        ev.gy,
        72,
        ev.interruptedRed ? `ПРЕРВАНО -${ev.damage}!` : `БУР -${ev.damage}`,
        ev.interruptedRed ? '#fef08a' : '#38bdf8',
        ev.interruptedRed ? 1.15 : 1.0,
      );
      sfx.playSpiralImpulse(ev.interruptedRed);
      telegram.haptic(ev.interruptedRed ? 'success' : 'heavy');
      break;

    case 'OVERDRIVE_START':
      clock.triggerHitStop(ev.hitStopMs);
      fx.triggerShake(9);
      fx.triggerScreenFlash('#facc15', 0.26);
      fx.spawnShockwave(engine.hero.gx, engine.hero.gy, '#facc15', 180, 420);
      fx.spawnText(engine.hero.gx, engine.hero.gy, 78, 'ОВЕРДРАЙВ!', '#fef08a', 1.2);
      sfx.playOverdrive();
      telegram.haptic('success');
      break;

    case 'ENEMY_DAMAGED':
      if (!ev.isImpulse && !ev.isSynergy) {
        fx.spawnText(
          ev.gx,
          ev.gy,
          56,
          `-${ev.amount}`,
          ev.isBleed ? '#f87171' : ev.isCounter ? '#fde047' : '#f1f5f9',
          ev.isSplash || ev.isBleed || ev.isPassive ? 0.8 : 0.96,
        );
      }
      break;

    case 'BOSS_PHASE_2':
      fx.triggerShake(10);
      fx.triggerScreenFlash('#ef4444', 0.22);
      setHint('<b>ФАЗА 2!</b> Страж бьёт серией <b>×3</b> — заряжай <b>Заморозку Элиаса</b>!');
      telegram.haptic('warning');
      break;

    case 'ENEMY_DEFEATED':
      fx.spawnBurst(ev.gx, ev.gy, 24, '#f97316', 22, 170);
      fx.spawnShockwave(ev.gx, ev.gy, '#fb923c', 85);
      break;

    case 'TARGET_CHANGED':
      sfx.playUiClick();
      telegram.haptic('selection');
      break;

    case 'FLOOR_CLEAR':
      sfx.playVictory();
      telegram.haptic('success');
      dismissTutorialBanner();
      window.setTimeout(() => showModal('floor_clear', ev), 420);
      break;

    case 'VICTORY':
      sfx.playVictory();
      telegram.haptic('success');
      dismissTutorialBanner();
      window.setTimeout(() => showModal('victory', ev), 520);
      break;

    case 'DEFEAT':
      sfx.playDefeat();
      telegram.haptic('error');
      dismissTutorialBanner();
      window.setTimeout(() => showModal('defeat', ev), 450);
      break;
  }
});

// ---------- HUD Sync ----------
function syncHud() {
  const { hero, stats } = engine;
  const hpPct = (hero.hp / hero.maxHp) * 100;
  dom.hpText.textContent = `${hero.hp}/${hero.maxHp}`;
  dom.hpFill.style.width = `${hpPct}%`;
  dom.hpFill.classList.toggle('low', hpPct <= 30);

  const isOverdrive = hero.overdriveMs > 0;
  const spiralPct = isOverdrive
    ? (hero.overdriveMs / engine.timing.overdriveDurationMs) * 100
    : hero.spiral;
  dom.spiralText.textContent = isOverdrive
    ? `${(hero.overdriveMs / 1000).toFixed(1)}с`
    : `${Math.round(hero.spiral)}%`;
  dom.spiralFill.style.width = `${spiralPct}%`;
  dom.spiralFill.classList.toggle('overdrive', isOverdrive);
  dom.overdriveBanner.classList.toggle('hidden', !isOverdrive);

  const unisonActive =
    engine.unisonWindow && engine.isCompanionUnisonReady(engine.unisonWindow.partnerHeroId);
  dom.unisonBanner.classList.toggle('hidden', !unisonActive);
  if (unisonActive) {
    dom.unisonBanner.textContent = `UNISON: ${engine.unisonWindow.name.toUpperCase()}!`;
  }

  if (stats.currentStreak >= 2) {
    dom.streakPill.textContent = `x${stats.currentStreak}`;
    dom.streakPill.classList.remove('hidden');
  } else {
    dom.streakPill.classList.add('hidden');
  }

  const target = engine.getTarget();
  if (target) {
    dom.targetName.textContent = target.name;
    dom.targetHpFill.style.width = `${(target.hp / target.maxHp) * 100}%`;
    dom.targetHpText.textContent = `${target.hp}/${target.maxHp}`;
    const tags = [];
    if (target.state === 'stunned') tags.push('ОГЛУШ');
    if (target.telegraph?.type === 'red') tags.push('!КРАСН');
    if (target.mine) tags.push('МИНА');
    if (target.armorBreakMs > 0) tags.push('БР-40%');
    if (target.bleedStacks > 0) tags.push(`КРВx${target.bleedStacks}`);
    if (target.slowedMs > 0) tags.push('ЛЁД');
    dom.targetStatus.textContent = tags.join(' ');
  } else {
    dom.targetName.textContent = '—';
    dom.targetHpFill.style.width = '0%';
    dom.targetHpText.textContent = '0/0';
    dom.targetStatus.textContent = '';
  }

  // Sync 3 icon-only evolving companion buttons
  const redIncoming = engine.hasIncomingRedAttack();
  for (const def of COMPANIONS) {
    const info = engine.getCompanionActiveSkill(def.id);
    const { tier, skill, comp } = info;
    const ref = partyDom[def.id];
    const isLocked = !comp.unlocked;
    const isStunned = comp.stunMs > 0;
    const isEvolved = !isLocked && tier === 2;
    const ready = engine.isCompanionReady(def.id);
    const isUnison = engine.isCompanionUnisonReady(def.id);
    const isUrgentInterrupt = def.id === 'ren' && isEvolved && ready && redIncoming;

    // Swap pixel pictogram cleanly whenever Tier 1 <-> Tier 2 changes!
    if (ref.lastIconKey !== skill.iconKey) {
      ref.iconImg.src = sharedSpriteBank.toDataUrl(skill.iconKey, 3);
      ref.lastIconKey = skill.iconKey;
    }

    ref.btn.disabled = isLocked || !ready;
    ref.btn.classList.toggle('locked', isLocked);
    ref.btn.classList.toggle('stunned', isStunned);
    ref.btn.classList.toggle('evolved', isEvolved);
    ref.btn.classList.toggle('on-cd', !isLocked && !isStunned && !isEvolved && comp.cdMs > 0);
    ref.btn.classList.toggle('unison-ready', isUnison);
    ref.btn.classList.toggle('urgent-interrupt', isUrgentInterrupt);
    ref.btn.classList.toggle('charge-drop', comp.chargeDropFlashMs > 0);

    ref.tierPip.textContent = isLocked ? `Э${def.unlockFloor}` : isEvolved ? 'II' : 'I';
    ref.chargeFill.style.width = isLocked ? '0%' : `${Math.round(comp.charge)}%`;

    if (isLocked) {
      ref.cdCurtain.style.transform = 'scaleY(0)';
      ref.cdNum.textContent = '';
    } else if (isStunned) {
      ref.cdCurtain.style.transform = 'scaleY(1)';
      ref.cdNum.textContent = `${(comp.stunMs / 1000).toFixed(1)}`;
    } else if (!isEvolved && comp.cdMs > 0) {
      const ratio = comp.maxCdMs > 0 ? comp.cdMs / comp.maxCdMs : 0;
      ref.cdCurtain.style.transform = `scaleY(${ratio.toFixed(3)})`;
      ref.cdNum.textContent = `${(comp.cdMs / 1000).toFixed(1)}`;
    } else {
      ref.cdCurtain.style.transform = 'scaleY(0)';
      ref.cdNum.textContent = '';
    }
  }

  // Impulse & Overdrive
  const canImpulse = engine.status === 'fighting' && hero.spiral >= BALANCE.impulseCost;
  dom.btnImpulse.disabled = !canImpulse;
  dom.btnImpulse.classList.toggle('ready', canImpulse);
  dom.btnImpulse.classList.toggle('urgent', canImpulse && redIncoming);
  dom.impulseSub.textContent = canImpulse && redIncoming ? '! СБИТЬ КРАСН.' : '50% · СБИТЬ';

  const canOverdrive =
    engine.status === 'fighting' && hero.spiral >= BALANCE.overdriveCost && !isOverdrive;
  dom.btnOverdrive.disabled = !canOverdrive;
  dom.btnOverdrive.classList.toggle('ready', canOverdrive);
  dom.btnOverdrive.classList.toggle('active', isOverdrive);
  dom.overdriveSub.textContent = isOverdrive
    ? `АКТ: ${(hero.overdriveMs / 1000).toFixed(1)}с`
    : '100% · БУР';

  // Block button
  const maxCd = engine.getCurrentBlockMaxCdMs();
  const cdRatio = maxCd > 0 ? hero.blockCdMs / maxCd : 0;
  dom.blockCdMask.style.transform = `scaleY(${cdRatio.toFixed(3)})`;
  dom.btnBlock.classList.toggle('on-cooldown', hero.blockCdMs > 0);
  dom.btnBlock.classList.toggle('overdrive', isOverdrive);
  dom.btnBlock.classList.toggle(
    'perfect-window',
    hero.blockCdMs <= 0 && engine.isAnyAttackInPerfectWindow(),
  );

  if (hero.blockCdMs > 0) {
    dom.blockLabel.textContent = `${(hero.blockCdMs / 1000).toFixed(1)}с`;
    dom.blockMeta.textContent = 'ОТКАТ';
  } else {
    dom.blockLabel.textContent = isOverdrive ? 'БУР-БЛОК' : 'БЛОК';
    dom.blockMeta.textContent = isOverdrive ? 'ПАРИРУЕТ ВСЁ' : 'SPACE · 0.2с';
  }
}

// ---------- Action Handlers ----------
function handleBlockTrigger() {
  sfx.unlock();
  if (tutorial.activeStep) {
    if (!tutorial.completeIfMatches('block')) return;
    dismissTutorialBanner();
  }
  dom.btnBlock.classList.add('pressed');
  window.setTimeout(() => dom.btnBlock.classList.remove('pressed'), 80);
  engine.pressBlock();
}

function handleCompanionTap(heroId) {
  sfx.unlock();
  if (tutorial.activeStep) {
    if (!tutorial.completeIfMatches(`companion:${heroId}`)) return;
    dismissTutorialBanner();
  }
  engine.castCompanion(heroId);
}

function handleImpulseTrigger() {
  if (tutorial.activeStep) return;
  sfx.unlock();
  engine.pressSpiralImpulse();
}

function handleOverdriveTrigger() {
  if (tutorial.activeStep) return;
  sfx.unlock();
  engine.pressOverdrive();
}

function bindEvents() {
  dom.btnBlock.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleBlockTrigger();
  });

  dom.btnImpulse.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!dom.btnImpulse.disabled) handleImpulseTrigger();
  });

  dom.btnOverdrive.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!dom.btnOverdrive.disabled) handleOverdriveTrigger();
  });

  dom.arenaCanvas.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    const rect = dom.arenaCanvas.getBoundingClientRect();
    const enemyId = renderer.pickEnemyAt(e.clientX - rect.left, e.clientY - rect.top);
    if (enemyId) engine.setTarget(enemyId);
  });

  dom.btnSound.addEventListener('click', () => {
    sfx.toggleMute();
    updateSoundIcon();
  });

  dom.btnPause.addEventListener('click', () => {
    sfx.unlock();
    if (modalMode === 'pause') closeModalAndResume();
    else if (engine.status === 'fighting' && !modalMode) showModal('pause');
  });

  dom.btnSkipTutorial.addEventListener('click', () => {
    tutorial.skipAll();
    dismissTutorialBanner();
  });

  dom.btnCloseTooltip.addEventListener('click', closeTooltip);
  dom.tooltipOverlay.addEventListener('click', (e) => {
    if (e.target === dom.tooltipOverlay) closeTooltip();
  });

  dom.btnPrimary.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    if (modalMode === 'start') {
      tutorial.setEnabled(dom.chkTutorial.checked);
      closeModalAndResume();
      engine.startCombat();
    } else if (modalMode === 'pause') {
      closeModalAndResume();
    } else if (modalMode === 'floor_clear') {
      closeModalAndResume();
      engine.nextFloor();
    } else if (modalMode === 'victory') {
      closeModalAndResume();
      engine.restartRun();
    } else if (modalMode === 'defeat') {
      closeModalAndResume();
      const idx = engine.floorIndex;
      engine.loadFloor(idx, { fullReset: idx === 0 });
      engine.hero.hp = BALANCE.maxHp;
      engine.startCombat();
    }
  });

  dom.btnSecondary.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    dismissTutorialBanner();
    closeModalAndResume();
    engine.restartRun();
  });

  // Desktop keyboard shortcuts (Space, Q, E, 1-3, Tab, Esc)
  const keyToHero = { Digit1: 'kira', Digit2: 'ren', Digit3: 'elias' };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (tooltipOpen) {
      if (e.code === 'Escape' || e.code === 'Space') closeTooltip();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (modalMode) dom.btnPrimary.click();
      else handleBlockTrigger();
    } else if (e.code === 'KeyQ') {
      handleImpulseTrigger();
    } else if (e.code === 'KeyE') {
      handleOverdriveTrigger();
    } else if (keyToHero[e.code]) {
      handleCompanionTap(keyToHero[e.code]);
    } else if (e.code === 'Tab') {
      e.preventDefault();
      engine.cycleTarget();
    } else if (e.code === 'Escape') {
      if (modalMode === 'pause') closeModalAndResume();
      else if (engine.status === 'fighting' && !modalMode) showModal('pause');
    }
  });

  const autoPause = () => {
    sfx.suspend();
    if (engine.status === 'fighting' && !modalMode && !tooltipOpen && !tutorial.activeStep) {
      showModal('pause');
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') autoPause();
  });
  window.addEventListener('blur', autoPause);
  telegram.onDeactivate(autoPause);
  window.addEventListener('resize', () => renderer.resize());
}

function frameLoop(now) {
  if (!lastFrameTime) lastFrameTime = now;
  const rawDt = Math.min(100, Math.max(0, now - lastFrameTime));
  lastFrameTime = now;

  clock.advance(rawDt, (dtMs) => {
    engine.step(dtMs);
  });

  if (!clock.paused) fx.update(rawDt);

  renderer.render(engine, clock.paused ? 0 : rawDt);
  syncHud();

  window.requestAnimationFrame(frameLoop);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    });
  }
}

async function bootstrap() {
  await telegram.init();
  initStaticPixelIcons();
  buildPartyDock();
  renderer.resize();
  bindEvents();
  showModal('start');
  syncHud();
  registerServiceWorker();
  window.requestAnimationFrame(frameLoop);
}

bootstrap();
