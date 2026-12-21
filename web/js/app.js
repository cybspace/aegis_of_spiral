/**
 * App entrypoint for Aegis of the Spiral (Stage 1: Isometric Arena + Shield Feel).
 */

import { SoundEngine } from './audio/sfx.js';
import { BIOME_NAME, FLOOR_ENCOUNTERS } from './data/encounters.js';
import { SimulationClock } from './engine/clock.js';
import { BALANCE, CombatEngine } from './engine/combat-engine.js';
import { getDailySeed } from './engine/rng.js';
import { telegram } from './platform/telegram.js';
import { ArenaRenderer } from './render/arena-renderer.js';
import { EffectsManager } from './render/particles.js';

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
  hintToast: el('hint-toast'),
  targetName: el('target-name'),
  targetStatus: el('target-status'),
  targetHpFill: el('target-hp-fill'),
  targetHpText: el('target-hp-text'),
  btnImpulse: /** @type {HTMLButtonElement} */ (el('btn-impulse')),
  impulseSub: el('impulse-sub'),
  btnOverdrive: /** @type {HTMLButtonElement} */ (el('btn-overdrive')),
  overdriveSub: el('overdrive-sub'),
  btnBlock: /** @type {HTMLButtonElement} */ (el('btn-block')),
  blockCdRing: el('block-cd-ring'),
  blockLabel: el('block-label'),
  blockMeta: el('block-meta'),
  overlay: el('overlay'),
  modalEyebrow: el('modal-eyebrow'),
  modalTitle: el('modal-title'),
  modalDesc: el('modal-desc'),
  modalLegend: el('modal-legend'),
  modalStats: el('modal-stats'),
  btnPrimary: /** @type {HTMLButtonElement} */ (el('btn-primary')),
  btnSecondary: /** @type {HTMLButtonElement} */ (el('btn-secondary')),
};

const clock = new SimulationClock();
const fx = new EffectsManager();
const sfx = new SoundEngine();
const engine = new CombatEngine({ seed: getDailySeed() });
const renderer = new ArenaRenderer(dom.arenaCanvas, fx);

let modalMode = 'start'; // 'start' | 'pause' | 'floor_clear' | 'victory' | 'defeat' | null
let lastFrameTime = 0;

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

function buildStatsMarkup(stats) {
  const totalDef = stats.perfectGuards + stats.normalBlocks + stats.hitsTaken;
  const perfectPct = totalDef > 0 ? Math.round((stats.perfectGuards / totalDef) * 100) : 0;
  const rows = [
    ['Идеальных блоков', `${stats.perfectGuards} (${perfectPct}%)`],
    ['Лучшая серия', `×${stats.bestStreak}`],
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
  clock.paused = true;
  dom.overlay.classList.remove('hidden');

  dom.modalLegend.classList.toggle('hidden', mode !== 'start' && mode !== 'pause');
  dom.modalStats.classList.toggle('hidden', mode === 'start');
  dom.btnSecondary.classList.toggle('hidden', mode === 'start');

  if (mode === 'start') {
    dom.modalEyebrow.textContent = `AEGIS OF THE SPIRAL · ${getDailySeed()}`;
    dom.modalTitle.textContent = 'Щит Прорыва';
    dom.modalDesc.innerHTML =
      'Лови удары врагов в золотой вспышке (<b>0.2 сек</b>), чтобы сделать <b>Идеальный блок</b>: 0 урона, мгновенный сброс КД и ответная ударная волна.';
    dom.btnPrimary.textContent = 'Начать прорыв';
    telegram.setBackButton(null);
  } else if (mode === 'pause') {
    dom.modalEyebrow.textContent = `ПАУЗА · ЭТАЖ ${engine.getEncounter().floor} / ${FLOOR_ENCOUNTERS.length}`;
    dom.modalTitle.textContent = 'Передышка';
    dom.modalDesc.innerHTML = 'Бой поставлен на паузу. Проверь ритм врагов и возвращайся в строй.';
    dom.modalStats.innerHTML = buildStatsMarkup(engine.stats);
    dom.btnPrimary.textContent = 'Продолжить';
    dom.btnSecondary.textContent = 'Заново с 1 этажа';
    telegram.setBackButton(() => closeModalAndResume());
  } else if (mode === 'floor_clear') {
    dom.modalEyebrow.textContent = `ПОТОЛОК ПРОБИТ · ЭТАЖ ${opts.floor}`;
    dom.modalTitle.textContent = 'Этаж зачищен!';
    dom.modalDesc.innerHTML = `Щит пробурил проход выше! Восстановлено <b>+${BALANCE.floorHealAmount} HP</b>, накопленная Спираль сохранена.`;
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = `На этаж ${opts.nextFloor}`;
    dom.btnSecondary.textContent = 'Заново с 1 этажа';
    telegram.setBackButton(null);
  } else if (mode === 'victory') {
    dom.modalEyebrow.textContent = 'ГЛУБИНЫ КОПАТЕЛЕЙ ПРОЙДЕНЫ';
    dom.modalTitle.textContent = 'Потолок прорван!';
    dom.modalDesc.innerHTML =
      '<b>Буровой Страж-01</b> повержен! Этап 1 пройден — отличный тест реакции и контроля Спирали.';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'Пройти ещё раз';
    dom.btnSecondary.classList.add('hidden');
    telegram.setBackButton(null);
  } else if (mode === 'defeat') {
    dom.modalEyebrow.textContent = `ПОРАЖЕНИЕ · ЭТАЖ ${opts.floor || engine.getEncounter().floor}`;
    dom.modalTitle.textContent = 'Щит не выдержал';
    dom.modalDesc.innerHTML =
      'Попробуй ловить <b>золотую вспышку</b> для сброса КД и сбивать красные атаки <b>Импульсом бура (50%)</b>.';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'Повторить этаж';
    dom.btnSecondary.textContent = 'Сначала с 1 этажа';
    telegram.setBackButton(null);
  }
}

function closeModalAndResume() {
  modalMode = null;
  dom.overlay.classList.add('hidden');
  clock.paused = false;
  telegram.setBackButton(() => {
    if (engine.status === 'fighting' && !modalMode) {
      showModal('pause');
    }
  });
}

// Wire combat engine events -> VFX + SFX + Haptics + Modals
engine.onEvent((ev) => {
  switch (ev.type) {
    case 'FLOOR_LOADED':
      dom.biomeLabel.textContent = BIOME_NAME;
      dom.floorLabel.textContent = `Этаж ${ev.floor} / ${ev.totalFloors}`;
      setHint(ev.hint);
      fx.clear();
      break;

    case 'TELEGRAPH_FLASH':
      sfx.playTelegraphFlash(ev.telegraphType === 'red');
      break;

    case 'GUARD_STANCE':
      sfx.playGuardStance();
      telegram.haptic('light');
      break;

    case 'PERFECT_GUARD':
      clock.triggerHitStop(ev.hitStopMs);
      fx.triggerShake(ev.isRedParry ? 11 : 7);
      fx.triggerScreenFlash(ev.isRedParry ? '#facc15' : '#fef08a', ev.isRedParry ? 0.3 : 0.18);
      fx.spawnShockwave(ev.gx, ev.gy, ev.isOverdrive ? '#facc15' : '#38bdf8', ev.isOverdrive ? 150 : 120);
      fx.spawnBurst(ev.gx, ev.gy, 28, '#fef08a', ev.isRedParry ? 26 : 18, 190);
      fx.spawnText(
        ev.gx,
        ev.gy,
        66,
        ev.isRedParry ? 'КРАСНЫЙ ПАРИРОВАН!' : ev.streak > 1 ? `ИДЕАЛЬНЫЙ ×${ev.streak}!` : 'ИДЕАЛЬНЫЙ БЛОК!',
        '#facc15',
        ev.isRedParry ? 1.2 : 1.05,
      );
      sfx.playPerfectGuard(ev.streak, ev.isRedParry);
      telegram.haptic(ev.isRedParry ? 'success' : 'heavy');
      break;

    case 'NORMAL_BLOCK':
      fx.triggerShake(3.5);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#38bdf8', 10, 110);
      fx.spawnText(ev.gx, ev.gy, 58, `БЛОК -${ev.damageTaken}`, '#7dd3fc', 0.92);
      sfx.playNormalBlock();
      telegram.haptic('medium');
      break;

    case 'HERO_HIT':
      fx.triggerShake(ev.isRedPierce ? 12 : 7);
      fx.triggerScreenFlash('#ef4444', ev.isRedPierce ? 0.34 : 0.2);
      fx.spawnBurst(ev.gx, ev.gy, 24, '#ef4444', 16, 150);
      fx.spawnText(
        ev.gx,
        ev.gy,
        62,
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
      if (!ev.isImpulse) {
        fx.spawnText(
          ev.gx,
          ev.gy,
          52,
          `-${ev.amount}`,
          ev.isCounter ? '#fde047' : '#cbd5e1',
          ev.isSplash ? 0.82 : 0.95,
        );
      }
      break;

    case 'BOSS_PHASE_2':
      fx.triggerShake(10);
      fx.triggerScreenFlash('#ef4444', 0.22);
      setHint('<b>ФАЗА 2!</b> Буровой Страж ускоряется и бьёт серией <b>×3</b>!');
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
      window.setTimeout(() => showModal('floor_clear', ev), 420);
      break;

    case 'VICTORY':
      sfx.playVictory();
      telegram.haptic('success');
      window.setTimeout(() => showModal('victory', ev), 520);
      break;

    case 'DEFEAT':
      sfx.playDefeat();
      telegram.haptic('error');
      window.setTimeout(() => showModal('defeat', ev), 450);
      break;
  }
});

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
    if (target.state === 'stunned') {
      dom.targetStatus.textContent = '★ ОГЛУШЁН';
    } else if (target.telegraph?.type === 'red') {
      dom.targetStatus.textContent = '⚠ КРАСНЫЙ!';
    } else if (target.isBoss && target.phase === 2) {
      dom.targetStatus.textContent = 'ФАЗА 2';
    } else {
      dom.targetStatus.textContent = '';
    }
  } else {
    dom.targetName.textContent = '—';
    dom.targetHpFill.style.width = '0%';
    dom.targetHpText.textContent = '0 / 0';
    dom.targetStatus.textContent = '';
  }

  // Impulse button (50% Spiral)
  const canImpulse = engine.status === 'fighting' && hero.spiral >= BALANCE.impulseCost;
  const redIncoming = engine.hasIncomingRedAttack();
  dom.btnImpulse.disabled = !canImpulse;
  dom.btnImpulse.classList.toggle('ready', canImpulse);
  dom.btnImpulse.classList.toggle('urgent', canImpulse && redIncoming);
  dom.impulseSub.textContent =
    canImpulse && redIncoming
      ? '⚠ СБЕЙ КРАСНЫЙ КАСТ!'
      : '50% Спирали · Сбивает красный';

  // Overdrive button (100% Spiral)
  const canOverdrive =
    engine.status === 'fighting' && hero.spiral >= BALANCE.overdriveCost && !isOverdrive;
  dom.btnOverdrive.disabled = !canOverdrive;
  dom.btnOverdrive.classList.toggle('ready', canOverdrive);
  dom.btnOverdrive.classList.toggle('active', isOverdrive);
  dom.overdriveSub.textContent = isOverdrive
    ? `Активен: ${(hero.overdriveMs / 1000).toFixed(1)}с`
    : '100% Спирали · Парирует всё';

  // Block button + radial cooldown ring + golden window cue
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
    dom.blockMeta.textContent = isOverdrive ? 'ПАРИРУЕТ КРАСНЫЕ!' : 'SPACE · 200мс окно';
  }
}

function handleBlockTrigger() {
  sfx.unlock();
  dom.btnBlock.classList.add('pressed');
  window.setTimeout(() => dom.btnBlock.classList.remove('pressed'), 80);
  engine.pressBlock();
}

function handleImpulseTrigger() {
  sfx.unlock();
  engine.pressSpiralImpulse();
}

function handleOverdriveTrigger() {
  sfx.unlock();
  engine.pressOverdrive();
}

function bindEvents() {
  // Pointerdown for lowest-latency mobile reaction on Block & Skills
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

  // Tap enemy on Canvas to switch target
  dom.arenaCanvas.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    const rect = dom.arenaCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const enemyId = renderer.pickEnemyAt(x, y);
    if (enemyId) {
      engine.setTarget(enemyId);
    }
  });

  dom.btnSound.addEventListener('click', () => {
    sfx.toggleMute();
    updateSoundIcon();
  });

  dom.btnPause.addEventListener('click', () => {
    sfx.unlock();
    if (modalMode === 'pause') {
      closeModalAndResume();
    } else if (engine.status === 'fighting' && !modalMode) {
      showModal('pause');
    }
  });

  dom.btnPrimary.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    if (modalMode === 'start') {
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
      // Retry current floor with full HP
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
    closeModalAndResume();
    engine.restartRun();
  });

  // Desktop keyboard controls
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Space') {
      e.preventDefault();
      if (modalMode) {
        dom.btnPrimary.click();
      } else {
        handleBlockTrigger();
      }
    } else if (e.code === 'KeyQ') {
      handleImpulseTrigger();
    } else if (e.code === 'KeyE') {
      handleOverdriveTrigger();
    } else if (e.code === 'Tab') {
      e.preventDefault();
      engine.cycleTarget();
    } else if (e.code === 'Escape') {
      if (modalMode === 'pause') {
        closeModalAndResume();
      } else if (engine.status === 'fighting' && !modalMode) {
        showModal('pause');
      }
    }
  });

  // Auto-pause on tab hide / Telegram deactivate / window blur
  const autoPause = () => {
    sfx.suspend();
    if (engine.status === 'fighting' && !modalMode) {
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
  updateSoundIcon();
  renderer.resize();
  bindEvents();
  showModal('start');
  syncHud();
  registerServiceWorker();
  window.requestAnimationFrame(frameLoop);
}

bootstrap();
