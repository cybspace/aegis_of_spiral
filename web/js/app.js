/**
 * App entrypoint for Aegis of the Spiral (Stage 2: Pixel-Art Isometric Arena,
 * 3 Companions with Passives, Synergies/Unison, Purple Backline Reflect & Interactive Tutorial).
 */

import { SoundEngine } from './audio/sfx.js';
import { BIOME_NAME, FLOOR_ENCOUNTERS } from './data/encounters.js';
import { COMPANIONS, COMPANION_BY_ID, SKILL_BY_ID } from './data/heroes.js';
import { SimulationClock } from './engine/clock.js';
import { BALANCE, CombatEngine } from './engine/combat-engine.js';
import { getDailySeed } from './engine/rng.js';
import { telegram } from './platform/telegram.js';
import { ArenaRenderer } from './render/arena-renderer.js';
import { EffectsManager } from './render/particles.js';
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
  btnPause: el('btn-pause'),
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
  impulseSub: el('impulse-sub'),
  btnOverdrive: /** @type {HTMLButtonElement} */ (el('btn-overdrive')),
  overdriveSub: el('overdrive-sub'),
  btnBlock: /** @type {HTMLButtonElement} */ (el('btn-block')),
  blockCdRing: el('block-cd-ring'),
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

/** @type {Record<string, { col: HTMLElement, passiveBtn: HTMLButtonElement, skills: Record<string, { btn: HTMLButtonElement, cdBar: HTMLElement, timer: HTMLElement }> }>} */
const partyDom = {};

function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateSoundIcon() {
  dom.btnSound.textContent = sfx.muted ? '🔇' : '🔊';
}

function setHint(html) {
  dom.hintToast.innerHTML = html;
}

function refreshClockPause() {
  clock.paused = Boolean(modalMode || tooltipOpen || tutorial.activeStep);
}

// ---------- Interactive Tutorial Spotlight ----------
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

// ---------- Long-Press Tactical Tooltip ----------
function openTooltip(eyebrow, title, body) {
  tooltipOpen = true;
  dom.tooltipEyebrow.textContent = eyebrow;
  dom.tooltipTitle.textContent = title;
  dom.tooltipBody.textContent = body;
  dom.tooltipOverlay.classList.remove('hidden');
  refreshClockPause();
  telegram.haptic('selection');
}

function closeTooltip() {
  tooltipOpen = false;
  dom.tooltipOverlay.classList.add('hidden');
  refreshClockPause();
}

// ---------- Companion Skill Dock Builder ----------
function buildPartyDock() {
  dom.partyDock.innerHTML = '';

  for (const def of COMPANIONS) {
    const col = document.createElement('div');
    col.className = 'companion-col';
    col.dataset.companion = def.id;

    const head = document.createElement('div');
    head.className = 'comp-head';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'comp-name';
    const dot = document.createElement('span');
    dot.className = 'comp-dot';
    dot.style.background = def.accent;
    nameSpan.append(dot, document.createTextNode(def.name));

    const passiveBtn = document.createElement('button');
    passiveBtn.type = 'button';
    passiveBtn.className = 'passive-pill';
    passiveBtn.textContent = def.passive.icon;
    passiveBtn.title = def.passive.name;
    passiveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openTooltip(
        `${def.name.toUpperCase()} · ПАССИВКА`,
        `${def.passive.icon} ${def.passive.name}`,
        def.passive.summary,
      );
    });

    head.append(nameSpan, passiveBtn);
    col.append(head);

    const lockedNote = document.createElement('div');
    lockedNote.className = 'comp-locked-note';
    lockedNote.textContent = `Этаж ${def.unlockFloor}`;
    col.append(lockedNote);

    /** @type {Record<string, any>} */
    const skillRefs = {};
    for (const sk of def.skills) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'comp-skill-btn';
      btn.dataset.skill = sk.id;

      const cdBar = document.createElement('span');
      cdBar.className = 'comp-skill-cd';
      cdBar.style.transform = 'scaleX(0)';

      const main = document.createElement('span');
      main.className = 'comp-skill-main';
      main.textContent = `${sk.icon} ${sk.shortName}`;

      const timer = document.createElement('span');
      timer.className = 'comp-skill-timer';
      timer.textContent = sk.keyHint;

      btn.append(cdBar, main, timer);

      // Tap = instant cast; Long-press (360ms) = tactical tooltip with auto-pause!
      let pressTimer = null;
      let longPressed = false;

      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sfx.unlock();
        longPressed = false;
        pressTimer = window.setTimeout(() => {
          longPressed = true;
          openTooltip(
            `${def.name.toUpperCase()} · КД ${(sk.cooldownMs / 1000).toFixed(0)}с · КЛАВИША ${sk.keyHint}`,
            `${sk.icon} ${sk.name}`,
            sk.summary,
          );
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
          handleCompanionSkill(sk.id);
        }
      });
      btn.addEventListener('pointerleave', cancelHold);
      btn.addEventListener('pointercancel', cancelHold);

      col.append(btn);
      skillRefs[sk.id] = { btn, cdBar, timer };
    }

    dom.partyDock.append(col);
    partyDom[def.id] = { col, passiveBtn, lockedNote, skills: skillRefs };
  }
}

// ---------- Modals ----------
function buildStatsMarkup(stats) {
  const totalDef = stats.perfectGuards + stats.normalBlocks + stats.hitsTaken;
  const perfectPct = totalDef > 0 ? Math.round((stats.perfectGuards / totalDef) * 100) : 0;
  const rows = [
    ['Идеальных блоков', `${stats.perfectGuards} (${perfectPct}%)`],
    ['Синергий / Unison', `${stats.synergies} / ${stats.unisons}`],
    ['Прервано красных', String(stats.interrupts)],
    ['Время боя', formatTime(stats.elapsedMs)],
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
    dom.modalEyebrow.textContent = `AEGIS OF THE SPIRAL · ${getDailySeed()}`;
    dom.modalTitle.textContent = 'Щит Прорыва';
    dom.modalDesc.innerHTML =
      'Изометрическая JRPG на реакцию и смекалку: парируй в окно <b>0.2 сек</b>, собирай отряд (<b>Кира</b>, <b>Рен</b>, <b>Элиас</b>) и жги комбо-синергии.';
    dom.btnPrimary.textContent = 'Начать прорыв';
    telegram.setBackButton(null);
  } else if (mode === 'pause') {
    dom.modalEyebrow.textContent = `ПАУЗА · ЭТАЖ ${engine.getEncounter().floor} / ${FLOOR_ENCOUNTERS.length}`;
    dom.modalTitle.textContent = 'Передышка';
    dom.modalDesc.innerHTML = 'Удерживай кнопку любого навыка в бою (или жми на значок пассивки) для подсказки с автопаузой.';
    dom.modalStats.innerHTML = buildStatsMarkup(engine.stats);
    dom.btnPrimary.textContent = 'Продолжить';
    dom.btnSecondary.textContent = 'Заново с 1 этажа';
    telegram.setBackButton(() => closeModalAndResume());
  } else if (mode === 'floor_clear') {
    const nextEnc = FLOOR_ENCOUNTERS[engine.floorIndex + 1];
    const joined = nextEnc?.joinedCompanion ? COMPANION_BY_ID[nextEnc.joinedCompanion] : null;
    dom.modalEyebrow.textContent = `ПОТОЛОК ПРОБИТ · ЭТАЖ ${opts.floor}`;
    dom.modalTitle.textContent = joined ? `К отряду идёт ${joined.name}!` : 'Этаж зачищен!';
    dom.modalDesc.innerHTML = joined
      ? `Восстановлено <b>+${BALANCE.floorHealAmount} HP</b>. На этаже ${opts.nextFloor} присоединится <b>${joined.name}</b> (${joined.role})!`
      : `Щит пробурил проход выше! Восстановлено <b>+${BALANCE.floorHealAmount} HP</b>.`;
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = `На этаж ${opts.nextFloor}`;
    dom.btnSecondary.textContent = 'Заново с 1 этажа';
    telegram.setBackButton(null);
  } else if (mode === 'victory') {
    dom.modalEyebrow.textContent = 'ГЛУБИНЫ КОПАТЕЛЕЙ ПРОЙДЕНЫ';
    dom.modalTitle.textContent = 'Потолок прорван!';
    dom.modalDesc.innerHTML =
      '<b>Буровой Страж-01</b> повержен полным отрядом! Отличная реакция и работа с синергиями.';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'Пройти ещё раз';
    dom.btnSecondary.classList.add('hidden');
    telegram.setBackButton(null);
  } else if (mode === 'defeat') {
    dom.modalEyebrow.textContent = `ПОРАЖЕНИЕ · ЭТАЖ ${opts.floor || engine.getEncounter().floor}`;
    dom.modalTitle.textContent = 'Щит не выдержал';
    dom.modalDesc.innerHTML =
      'Комбинируй <b>Мину + Блок</b> для оглушения, сбивай красные касты <b>Шагом Рена</b> и замедляй босса <b>Льдом Элиаса</b>.';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'Повторить этаж';
    dom.btnSecondary.textContent = 'Сначала с 1 этажа';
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

// ---------- Wire Combat Engine Events -> VFX, SFX, Haptics & Tutorial ----------
engine.onEvent((ev) => {
  switch (ev.type) {
    case 'FLOOR_LOADED':
      dom.biomeLabel.textContent = BIOME_NAME;
      dom.floorLabel.textContent = `Этаж ${ev.floor} / ${ev.totalFloors}`;
      setHint(ev.hint);
      fx.clear();
      if (floorTutorialTimer) {
        window.clearTimeout(floorTutorialTimer);
        floorTutorialTimer = null;
      }
      break;

    case 'COMBAT_START':
      if (ev.floor === 2 && tutorial.canTrigger('kira_mine')) {
        floorTutorialTimer = window.setTimeout(() => showTutorialStep('kira_mine'), 450);
      } else if (ev.floor === 4 && tutorial.canTrigger('elias_prism')) {
        floorTutorialTimer = window.setTimeout(() => showTutorialStep('elias_prism'), 450);
      }
      break;

    case 'TELEGRAPH_START':
      if (ev.telegraphType === 'red' && engine.companions.ren?.unlocked && tutorial.canTrigger('ren_interrupt')) {
        engine.setTarget(ev.enemyId);
        showTutorialStep('ren_interrupt');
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
      fx.triggerShake(ev.isRedParry || ev.detonatedMines > 0 ? 11 : 7);
      fx.triggerScreenFlash(
        ev.isPurpleReflect ? '#e879f9' : '#fef08a',
        ev.isRedParry || ev.detonatedMines > 0 ? 0.28 : 0.17,
      );
      fx.spawnShockwave(
        ev.gx,
        ev.gy,
        ev.isPurpleReflect ? '#c084fc' : ev.isOverdrive ? '#facc15' : '#38bdf8',
        ev.isOverdrive ? 150 : 120,
      );
      fx.spawnBurst(ev.gx, ev.gy, 26, ev.isPurpleReflect ? '#e879f9' : '#fef08a', 18, 185);
      fx.spawnText(
        ev.gx,
        ev.gy,
        64,
        ev.isRedParry
          ? 'КРАСНЫЙ ПАРИРОВАН!'
          : ev.isPurpleReflect
            ? 'ЛУЧ ОТРАЖЁН!'
            : ev.streak > 1
              ? `ИДЕАЛЬНЫЙ ×${ev.streak}!`
              : 'ИДЕАЛЬНЫЙ БЛОК!',
        ev.isPurpleReflect ? '#f0abfc' : '#facc15',
        ev.isRedParry ? 1.15 : 1.02,
      );
      sfx.playPerfectGuard(ev.streak, ev.isRedParry);
      telegram.haptic(ev.isRedParry || ev.isPurpleReflect ? 'success' : 'heavy');
      break;

    case 'SYNERGY_MINE_DETONATE':
      fx.triggerShake(12);
      fx.spawnShockwave(ev.gx, ev.gy, '#fb923c', 165, 380);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#fb923c', 26, 210);
      fx.spawnText(ev.gx, ev.gy, 72, `ДЕТОНАЦИЯ! -${ev.damage}`, '#fb923c', 1.2);
      sfx.playSynergyBurst();
      telegram.haptic('success');
      break;

    case 'SYNERGY_PRISM_SPLIT':
      fx.triggerShake(9);
      fx.spawnBurst(ev.gx, ev.gy, 28, '#38bdf8', 22, 190);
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
      fx.spawnText(ev.gx, ev.gy, 68, 'ПРИЗМА ×3!', '#7dd3fc', 1.2);
      sfx.playSynergyBurst();
      telegram.haptic('success');
      break;

    case 'UNISON_TRIGGERED':
      clock.triggerHitStop(ev.hitStopMs || 90);
      fx.triggerShake(11);
      fx.triggerScreenFlash('#facc15', 0.28);
      fx.spawnShockwave(ev.gx, ev.gy, '#facc15', 140, 360);
      fx.spawnBurst(ev.gx, ev.gy, 28, '#fef08a', 24, 200);
      fx.spawnText(ev.gx, ev.gy, 74, `UNISON: ${ev.name.toUpperCase()}!`, '#fef08a', 1.15);
      sfx.playUnison();
      telegram.haptic('success');
      break;

    case 'SKILL_CAST':
      if (ev.hitStopMs) clock.triggerHitStop(ev.hitStopMs);
      sfx.playSkillCast(ev.skillId);
      telegram.haptic(ev.interruptedRed ? 'success' : 'light');
      if (ev.interruptedRed) {
        fx.triggerShake(9);
        fx.spawnBurst(ev.gx, ev.gy, 26, '#facc15', 20, 180);
        fx.spawnText(ev.gx, ev.gy, 70, 'ПРЕРВАНО!', '#fef08a', 1.15);
      } else if (ev.overheated) {
        fx.spawnText(ev.gx, ev.gy, 66, '⚡ ПЕРЕГРЕВ +45%', '#fb923c', 1.0);
      }
      if (ev.skillId === 'harpoon_drill') {
        fx.spawnBeam(engine.companions.kira.gx, engine.companions.kira.gy, ev.gx, ev.gy, '#fb923c', 4, 220);
      }
      break;

    case 'PRISM_PLACED':
      sfx.playSkillCast('crystal_prism');
      fx.spawnShockwave(ev.gx, ev.gy, '#38bdf8', 75, 280);
      fx.spawnText(ev.gx, ev.gy, 58, 'ПРИЗМА', '#7dd3fc', 0.95);
      telegram.haptic('light');
      break;

    case 'FROST_CHAINS':
      sfx.playSkillCast('frost_chains');
      fx.triggerScreenFlash('#38bdf8', 0.16);
      fx.spawnText(2.9, 1.8, 60, '❄ ЗАМЕДЛЕНИЕ -40%', '#a5f3fc', 1.05);
      telegram.haptic('medium');
      break;

    case 'ISHTAR_LIGHT':
      sfx.playHeal();
      fx.spawnBurst(ev.gx, ev.gy, 26, '#4ade80', 14, 120);
      fx.spawnText(
        engine.hero.gx,
        engine.hero.gy,
        74,
        ev.cleansed ? `✦ +${ev.healed} HP · ОЧИЩЕНИЕ` : `✦ +${ev.healed} HP`,
        '#4ade80',
        1.0,
      );
      break;

    case 'ALLY_STUNNED':
      fx.spawnBurst(ev.gx, ev.gy, 24, '#a855f7', 16, 140);
      fx.spawnText(ev.gx, ev.gy, 60, `${ev.name} ОГЛУШЁН!`, '#d8b4fe', 1.0);
      telegram.haptic('error');
      break;

    case 'NORMAL_BLOCK':
      fx.triggerShake(3.5);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#38bdf8', 10, 110);
      fx.spawnText(ev.gx, ev.gy, 56, `БЛОК -${ev.damageTaken}`, '#7dd3fc', 0.92);
      sfx.playNormalBlock();
      telegram.haptic('medium');
      break;

    case 'HERO_HIT':
      fx.triggerShake(ev.isRedPierce ? 12 : 7);
      fx.triggerScreenFlash('#ef4444', ev.isRedPierce ? 0.32 : 0.18);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#ef4444', 16, 150);
      fx.spawnText(
        ev.gx,
        ev.gy,
        60,
        ev.isRedPierce ? `ПРОБИТ! -${ev.damage}` : `-${ev.damage}`,
        '#fca5a5',
        ev.isRedPierce ? 1.15 : 1.0,
      );
      sfx.playHitTaken(ev.isRedPierce);
      telegram.haptic('error');
      break;

    case 'RED_UNBLOCKABLE_WARN':
      fx.spawnText(engine.hero.gx, engine.hero.gy, 72, 'НЕБЛОКИРУЕМАЯ!', '#ef4444', 1.05);
      telegram.haptic('warning');
      break;

    case 'SPIRAL_IMPULSE':
      clock.triggerHitStop(ev.hitStopMs);
      fx.triggerShake(ev.interruptedRed ? 10 : 6);
      fx.spawnShockwave(ev.gx, ev.gy, '#38bdf8', 110);
      fx.spawnBurst(ev.gx, ev.gy, 26, ev.interruptedRed ? '#facc15' : '#38bdf8', 22, 180);
      fx.spawnText(
        ev.gx,
        ev.gy,
        66,
        ev.interruptedRed ? `ПРЕРВАНО! -${ev.damage}` : `БУР -${ev.damage}`,
        ev.interruptedRed ? '#fef08a' : '#38bdf8',
        ev.interruptedRed ? 1.18 : 1.0,
      );
      sfx.playSpiralImpulse(ev.interruptedRed);
      telegram.haptic(ev.interruptedRed ? 'success' : 'heavy');
      break;

    case 'OVERDRIVE_START':
      clock.triggerHitStop(ev.hitStopMs);
      fx.triggerShake(9);
      fx.triggerScreenFlash('#facc15', 0.28);
      fx.spawnShockwave(engine.hero.gx, engine.hero.gy, '#facc15', 180, 420);
      fx.spawnText(engine.hero.gx, engine.hero.gy, 74, 'ОВЕРДРАЙВ!', '#fef08a', 1.25);
      sfx.playOverdrive();
      telegram.haptic('success');
      break;

    case 'ENEMY_DAMAGED':
      if (!ev.isImpulse && !ev.isSynergy) {
        fx.spawnText(
          ev.gx,
          ev.gy,
          50,
          `-${ev.amount}`,
          ev.isBleed ? '#f87171' : ev.isCounter ? '#fde047' : '#e2e8f0',
          ev.isSplash || ev.isBleed || ev.isPassive ? 0.8 : 0.96,
        );
      }
      break;

    case 'BOSS_PHASE_2':
      fx.triggerShake(10);
      fx.triggerScreenFlash('#ef4444', 0.22);
      setHint('<b>ФАЗА 2!</b> Буровой Страж бьёт серией <b>×3</b> — замедляй <b>Льдом Элиаса</b>!');
      telegram.haptic('warning');
      break;

    case 'ENEMY_DEFEATED':
      fx.spawnBurst(ev.gx, ev.gy, 22, '#f97316', 24, 175);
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
  dom.hpText.textContent = `${hero.hp} / ${hero.maxHp}`;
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

  // Unison floating banner
  const unisonActive =
    engine.unisonWindow && engine.isSkillReady(engine.unisonWindow.partnerId);
  dom.unisonBanner.classList.toggle('hidden', !unisonActive);
  if (unisonActive) {
    dom.unisonBanner.textContent = `⚡ UNISON: ${engine.unisonWindow.name.toUpperCase()}!`;
  }

  if (stats.currentStreak >= 2) {
    dom.streakPill.textContent = `×${stats.currentStreak}`;
    dom.streakPill.classList.remove('hidden');
  } else {
    dom.streakPill.classList.add('hidden');
  }

  // Target intel strip
  const target = engine.getTarget();
  if (target) {
    dom.targetName.textContent = target.name;
    dom.targetHpFill.style.width = `${(target.hp / target.maxHp) * 100}%`;
    dom.targetHpText.textContent = `${target.hp} / ${target.maxHp}`;
    const tags = [];
    if (target.state === 'stunned') tags.push('★ОГЛУШ');
    if (target.telegraph?.type === 'red') tags.push('⚠КРАСН');
    if (target.mine) tags.push('💣');
    if (target.armorBreakMs > 0) tags.push('🛡-40%');
    if (target.bleedStacks > 0) tags.push(`🩸×${target.bleedStacks}`);
    if (target.slowedMs > 0) tags.push('❄');
    dom.targetStatus.textContent = tags.join(' ');
  } else {
    dom.targetName.textContent = '—';
    dom.targetHpFill.style.width = '0%';
    dom.targetHpText.textContent = '0 / 0';
    dom.targetStatus.textContent = '';
  }

  // Companion 3-column dock
  const redIncoming = engine.hasIncomingRedAttack();
  for (const def of COMPANIONS) {
    const comp = engine.companions[def.id];
    const refs = partyDom[def.id];
    const isLocked = !comp.unlocked;
    const isStunned = comp.stunMs > 0;

    refs.col.classList.toggle('locked', isLocked);
    refs.col.classList.toggle('stunned', isStunned);
    refs.lockedNote.classList.toggle('hidden', !isLocked);

    // Live passive badge state
    if (def.id === 'kira') {
      refs.passiveBtn.textContent = `⚡${engine.overheatCounter}/3`;
      refs.passiveBtn.classList.toggle('charged', !isLocked && engine.overheatCounter === 2);
    } else if (def.id === 'elias') {
      refs.passiveBtn.textContent = `✦${engine.ishtarParryCounter}/3`;
      refs.passiveBtn.classList.toggle('charged', !isLocked && engine.ishtarParryCounter === 2);
    } else {
      refs.passiveBtn.textContent = isStunned ? '★' : '🩸';
      refs.passiveBtn.classList.toggle('charged', false);
    }

    for (const skState of comp.skills) {
      const sRef = refs.skills[skState.id];
      const skDef = SKILL_BY_ID[skState.id];
      sRef.btn.classList.toggle('hidden', isLocked);
      if (isLocked) continue;

      const ready = engine.isSkillReady(skState.id);
      const isUnison = engine.isSkillUnisonHighlighted(skState.id);
      const isUrgentInterrupt = skState.id === 'shadow_step' && ready && redIncoming;

      sRef.btn.disabled = !ready;
      sRef.btn.classList.toggle('unison-ready', isUnison);
      sRef.btn.classList.toggle('urgent-interrupt', isUrgentInterrupt);

      const cdRatio = skState.maxCdMs > 0 ? skState.cdMs / skState.maxCdMs : 0;
      sRef.cdBar.style.transform = `scaleX(${cdRatio.toFixed(3)})`;
      sRef.timer.textContent = isStunned
        ? `${(comp.stunMs / 1000).toFixed(0)}с`
        : skState.cdMs > 0
          ? `${(skState.cdMs / 1000).toFixed(1)}`
          : isUnison
            ? '⚡'
            : skDef.keyHint;
    }
  }

  // Impulse & Overdrive
  const canImpulse = engine.status === 'fighting' && hero.spiral >= BALANCE.impulseCost;
  dom.btnImpulse.disabled = !canImpulse;
  dom.btnImpulse.classList.toggle('ready', canImpulse);
  dom.btnImpulse.classList.toggle('urgent', canImpulse && redIncoming);
  dom.impulseSub.textContent =
    canImpulse && redIncoming
      ? '⚠ СБЕЙ КРАСНЫЙ КАСТ!'
      : '50% Спирали · Сбивает красный';

  const canOverdrive =
    engine.status === 'fighting' && hero.spiral >= BALANCE.overdriveCost && !isOverdrive;
  dom.btnOverdrive.disabled = !canOverdrive;
  dom.btnOverdrive.classList.toggle('ready', canOverdrive);
  dom.btnOverdrive.classList.toggle('active', isOverdrive);
  dom.overdriveSub.textContent = isOverdrive
    ? `Активен: ${(hero.overdriveMs / 1000).toFixed(1)}с`
    : '100% Спирали · Парирует всё';

  // Block button
  const maxCd = engine.getCurrentBlockMaxCdMs();
  const cdRatio = maxCd > 0 ? hero.blockCdMs / maxCd : 0;
  dom.blockCdRing.style.setProperty('--cd-deg', `${Math.round(cdRatio * 360)}deg`);
  dom.btnBlock.classList.toggle('on-cooldown', hero.blockCdMs > 0);
  dom.btnBlock.classList.toggle('overdrive', isOverdrive);
  dom.btnBlock.classList.toggle(
    'perfect-window',
    hero.blockCdMs <= 0 && engine.isAnyAttackInPerfectWindow(),
  );

  if (hero.blockCdMs > 0) {
    dom.blockLabel.textContent = `${(hero.blockCdMs / 1000).toFixed(1)}с`;
    dom.blockMeta.textContent = 'ОТКАТ ЩИТА';
  } else {
    dom.blockLabel.textContent = isOverdrive ? 'БУР-БЛОК' : 'БЛОК';
    dom.blockMeta.textContent = isOverdrive ? 'ПАРИРУЕТ КРАСНЫЕ!' : 'SPACE · 200мс';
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

function handleCompanionSkill(skillId) {
  sfx.unlock();
  if (tutorial.activeStep) {
    if (!tutorial.completeIfMatches(`skill:${skillId}`)) return;
    dismissTutorialBanner();
  }
  engine.castCompanionSkill(skillId);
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

  // Desktop keyboard shortcuts (Space, Q, E, 1-6, Tab, Esc)
  const keyToSkill = {
    Digit1: 'spiral_mine',
    Digit2: 'harpoon_drill',
    Digit3: 'shadow_step',
    Digit4: 'harvest',
    Digit5: 'crystal_prism',
    Digit6: 'frost_chains',
  };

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
    } else if (keyToSkill[e.code]) {
      handleCompanionSkill(keyToSkill[e.code]);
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

  if (!clock.paused) {
    fx.update(rawDt);
  }

  renderer.render(engine, clock.paused ? 0 : rawDt);
  syncHud();

  window.requestAnimationFrame(frameLoop);
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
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
  buildPartyDock();
  updateSoundIcon();
  renderer.resize();
  bindEvents();
  showModal('start');
  syncHud();
  registerServiceWorker();
  window.requestAnimationFrame(frameLoop);
}

bootstrap();
