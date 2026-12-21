/**
 * App entrypoint for Aegis of the Spiral (30-Floor Campaign, Animated Tower Map,
 * Always-Unlocked Paced Lore, Solo Boss 1 on Floor 10, Branching Ally Rescues,
 * Campfire Passive Upgrades every 10 Floors & Mid-Run Autosave).
 */

import { SoundEngine } from './audio/sfx.js';
import { FLOOR_ENCOUNTERS } from './data/encounters.js';
import { COMPANIONS, COMPANION_BY_ID } from './data/heroes.js';
import {
  CAMPFIRE_PASSIVES,
  CODEX_ORDER,
  CODEX_PAGES,
  getCampfireChoices,
  PROLOGUE_SLIDES,
  STORY_FORKS,
} from './data/story.js';
import { SimulationClock } from './engine/clock.js';
import { BALANCE, CombatEngine } from './engine/combat-engine.js';
import { getDailySeed } from './engine/rng.js';
import { telegram } from './platform/telegram.js';
import { ArenaRenderer } from './render/arena-renderer.js';
import { EffectsManager } from './render/particles.js';
import { sharedSpriteBank } from './render/pixel-sprites.js';
import { CodexStore } from './storage/codex-store.js';
import { TowerMapRenderer } from './ui/tower-map.js';
import { TutorialManager } from './ui/tutorial.js';

function el(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node;
}

const dom = {
  biomeLabel: el('biome-label'),
  floorLabel: el('floor-label'),
  btnCodex: el('btn-codex'),
  imgCodex: /** @type {HTMLImageElement} */ (el('img-codex')),
  codexCount: el('codex-count'),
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
  prologueArt: el('prologue-art'),
  imgPrologue: /** @type {HTMLImageElement} */ (el('img-prologue')),
  prologueDots: el('prologue-dots'),
  mapWrap: el('map-wrap'),
  mapCanvas: /** @type {HTMLCanvasElement} */ (el('map-canvas')),
  modalEyebrow: el('modal-eyebrow'),
  modalTitle: el('modal-title'),
  modalDesc: el('modal-desc'),
  foundPageCard: el('found-page-card'),
  foundPageNum: el('found-page-num'),
  foundPageTitle: el('found-page-title'),
  foundPageText: el('found-page-text'),
  forkChoices: el('fork-choices'),
  modalLegend: el('modal-legend'),
  tutorialToggleWrap: el('tutorial-toggle-wrap'),
  chkTutorial: /** @type {HTMLInputElement} */ (el('chk-tutorial')),
  modalStats: el('modal-stats'),
  modalActions: el('modal-actions'),
  btnPrimary: /** @type {HTMLButtonElement} */ (el('btn-primary')),
  btnSecondary: /** @type {HTMLButtonElement} */ (el('btn-secondary')),
};

const clock = new SimulationClock();
const fx = new EffectsManager();
const sfx = new SoundEngine();
const codex = new CodexStore();
const tutorial = new TutorialManager();
const engine = new CombatEngine({ seed: getDailySeed() });
const renderer = new ArenaRenderer(dom.arenaCanvas, fx);
const towerMap = new TowerMapRenderer(dom.mapCanvas);

let modalMode = 'prologue'; // 'prologue' | 'start' | 'campfire' | 'map' | 'pause' | 'victory' | 'defeat' | null
let prologueSlideIdx = 0;
let pendingTransition = null;
let isAnimatingMap = false;
let tooltipOpen = false;
let lastFrameTime = 0;
let floorTutorialTimer = null;

/** @type {Record<string, any>} */
const partyDom = {};

function initStaticPixelIcons() {
  dom.imgCodex.src = sharedSpriteBank.toDataUrl('icon_book', 2);
  dom.imgPause.src = sharedSpriteBank.toDataUrl('icon_pause', 2);
  dom.imgImpulse.src = sharedSpriteBank.toDataUrl('icon_impulse', 2);
  dom.imgOverdrive.src = sharedSpriteBank.toDataUrl('icon_overdrive', 2);
  dom.imgShield.src = sharedSpriteBank.toDataUrl('icon_shield', 3);
  updateSoundIcon();
  updateCodexBadge();
}

function updateSoundIcon() {
  dom.imgSound.src = sharedSpriteBank.toDataUrl(sfx.muted ? 'icon_sound_off' : 'icon_sound_on', 2);
}

function updateCodexBadge() {
  dom.codexCount.textContent = `${codex.getCount()}/${codex.getTotal()}`;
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

// ---------- Long-Press Skill Tooltip & Codex Journal ----------
function openCompanionTooltip(def) {
  tooltipOpen = true;
  dom.tooltipEyebrow.textContent = `${def.name.toUpperCase()} · ${def.role.toUpperCase()}`;
  dom.tooltipTitle.textContent = def.name;
  const extraPassives = [...engine.ownedPassives]
    .map((id) => CAMPFIRE_PASSIVES[id])
    .filter((p) => p && p.heroId === def.id)
    .map((p) => `<div class="tooltip-row"><b>ПРИВАЛ · ${p.title}:</b> ${p.desc}</div>`)
    .join('');

  dom.tooltipBody.innerHTML = `
    <div class="tooltip-row"><b>1) ${def.basicSkill.name}</b><br/>${def.basicSkill.summary}</div>
    <div class="tooltip-row"><b>2) ${def.evolvedSkill.name}</b><br/>${def.evolvedSkill.summary}</div>
    <div class="tooltip-row"><b>ПАССИВКА · ${def.passive.name}:</b> ${def.passive.summary}</div>
    ${extraPassives}
  `;
  dom.tooltipOverlay.classList.remove('hidden');
  refreshClockPause();
  telegram.haptic('selection');
}

function openCodexJournal() {
  tooltipOpen = true;
  const passivesHtml =
    engine.ownedPassives.size > 0
      ? `<div class="codex-entry unlocked"><div class="codex-entry-head">ПАССИВКИ ПРИВАЛА (${engine.ownedPassives.size})</div><div class="codex-entry-body">${[...engine.ownedPassives]
          .map((id) => `• <b>${CAMPFIRE_PASSIVES[id]?.heroName}:</b> ${CAMPFIRE_PASSIVES[id]?.title}`)
          .join('<br/>')}</div></div>`
      : '';

  dom.tooltipEyebrow.textContent = `АРХИВ ПОВЕРХНОСТИ · ${codex.getCount()} / ${codex.getTotal()}`;
  dom.tooltipTitle.textContent = 'ДНЕВНИК И ПАССИВКИ';
  dom.tooltipBody.innerHTML =
    passivesHtml +
    CODEX_ORDER.map((id) => {
      const p = CODEX_PAGES[id];
      const unlocked = codex.hasPage(id);
      if (unlocked) {
        return `<div class="codex-entry unlocked">
          <div class="codex-entry-head">${p.num} · ${p.title}</div>
          <div class="codex-entry-body">${p.excerpt}</div>
        </div>`;
      }
      return `<div class="codex-entry locked">
        <div class="codex-entry-head">${p.num} · ???</div>
        <div class="codex-entry-body">Найдётся на: ${p.floorHint}</div>
      </div>`;
    }).join('');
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
    tierPip.textContent = '—';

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
      if (!longPressed) handleCompanionTap(def.id);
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

// ---------- Modals: Prologue, Start, Campfire (10/20/30), Animated Tower Map ----------
function buildStatsMarkup(stats) {
  const totalDef = stats.perfectGuards + stats.normalBlocks + stats.hitsTaken;
  const perfectPct = totalDef > 0 ? Math.round((stats.perfectGuards / totalDef) * 100) : 0;
  const rows = [
    ['ИДЕАЛ. БЛОКОВ', `${stats.perfectGuards} (${perfectPct}%)`],
    ['ОТРЯД', `${1 + engine.recruitedIds.size} / 4`],
    ['ПАССИВОК', String(engine.ownedPassives.size)],
    ['ВРЕМЯ БОЯ', formatTime(stats.elapsedMs)],
  ];
  return rows
    .map(
      ([label, val]) =>
        `<div class="stat-box"><span class="stat-label">${label}</span><span class="stat-val">${val}</span></div>`,
    )
    .join('');
}

function showFoundPageInModal(pageId) {
  const page = pageId ? CODEX_PAGES[pageId] : null;
  if (!page) {
    dom.foundPageCard.classList.add('hidden');
    return;
  }
  const isNew = codex.unlockPage(page.id);
  updateCodexBadge();
  dom.foundPageNum.textContent = isNew ? `НОВАЯ · ${page.num}` : page.num;
  dom.foundPageTitle.textContent = page.title;
  dom.foundPageText.textContent = page.excerpt;
  dom.foundPageCard.classList.remove('hidden');
}

function renderPrologueSlide() {
  const slide = PROLOGUE_SLIDES[prologueSlideIdx];
  dom.imgPrologue.src = sharedSpriteBank.toDataUrl(slide.iconKey, 4);
  dom.prologueDots.innerHTML = PROLOGUE_SLIDES.map(
    (_, idx) => `<span class="prologue-dot${idx === prologueSlideIdx ? ' active' : ''}"></span>`,
  ).join('');
  dom.modalEyebrow.textContent = slide.eyebrow;
  dom.modalTitle.textContent = slide.title;
  dom.modalDesc.textContent = slide.text;
  dom.btnPrimary.textContent =
    prologueSlideIdx < PROLOGUE_SLIDES.length - 1 ? 'ДАЛЕЕ' : 'К ПОРОГУ БАШНИ';
  dom.btnSecondary.textContent = 'ПРОПУСТИТЬ';
}

function renderCampfireChoices(floor, nextTransition) {
  const choices = getCampfireChoices(floor, engine.recruitedIds, engine.ownedPassives);
  dom.forkChoices.innerHTML = '';

  for (const p of choices) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `fork-card tone-${p.tone}`;
    card.innerHTML = `
      <span class="fork-icon-box"><img class="px-img" src="${sharedSpriteBank.toDataUrl(p.iconKey, 2)}" width="32" height="32" alt="" /></span>
      <span class="fork-copy">
        <span class="fork-tag">[ПАССИВКА · ${p.heroName.toUpperCase()}]</span>
        <span class="fork-title">${p.title}</span>
        <span class="fork-desc">${p.desc}</span>
      </span>
    `;
    card.addEventListener('click', () => {
      sfx.unlock();
      sfx.playHeal();
      engine.applyCampfirePassive(p.id);
      codex.saveActiveRun(engine.exportRunState(nextTransition.nextFloorIndex));
      showModal('map', nextTransition);
    });
    dom.forkChoices.append(card);
  }
}

function renderForkChoicesOnMap(fork, transition) {
  dom.forkChoices.innerHTML = '';
  for (const choice of fork.choices) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `fork-card tone-${choice.tagTone}`;
    card.innerHTML = `
      <span class="fork-icon-box"><img class="px-img" src="${sharedSpriteBank.toDataUrl(choice.iconKey, 2)}" width="32" height="32" alt="" /></span>
      <span class="fork-copy">
        <span class="fork-tag">[${choice.tag}]</span>
        <span class="fork-title">${choice.title}</span>
        <span class="fork-desc">${choice.desc}</span>
        <span class="fork-reward">${choice.rewardText}</span>
      </span>
    `;
    card.addEventListener('click', () => {
      if (isAnimatingMap) return;
      isAnimatingMap = true;
      sfx.unlock();
      sfx.playUiClick();
      // Animate pixel Shieldbearer walking along the chosen LEFT or RIGHT branch!
      towerMap.show({
        fromFloor: transition.floor,
        toFloor: transition.nextFloor,
        branchHistory: engine.branchHistory,
        animateBranch: choice.branch,
        onAnimationComplete: () => {
          isAnimatingMap = false;
          engine.applyForkChoice(transition.nextFloorIndex, choice);
          codex.saveActiveRun(engine.exportRunState(transition.nextFloorIndex));
          if (choice.recruitImmediate) {
            sfx.playVictory();
            showModal('recruit', { heroId: choice.recruitImmediate });
          } else {
            closeModalAndResume();
            engine.startCombat();
          }
        },
      });
    });
    dom.forkChoices.append(card);
  }
}

function showModal(mode, opts = {}) {
  towerMap.stop();
  isAnimatingMap = false;
  modalMode = mode;
  dom.overlay.classList.remove('hidden');

  dom.prologueArt.classList.toggle('hidden', !['prologue', 'campfire', 'recruit'].includes(mode));
  dom.mapWrap.classList.toggle('hidden', mode !== 'map');
  dom.forkChoices.classList.toggle(
    'hidden',
    mode !== 'campfire' && mode !== 'recruit' && !(mode === 'map' && opts.forkId),
  );
  dom.foundPageCard.classList.add('hidden');
  dom.modalLegend.classList.toggle('hidden', mode !== 'start' && mode !== 'pause');
  dom.tutorialToggleWrap.classList.toggle('hidden', mode !== 'start');
  dom.modalStats.classList.toggle('hidden', !['pause', 'victory', 'defeat'].includes(mode));
  dom.modalActions.classList.toggle('hidden', mode === 'campfire' || (mode === 'map' && Boolean(opts.forkId)));
  dom.btnSecondary.classList.toggle('hidden', ['victory', 'map', 'recruit'].includes(mode));

  if (mode === 'prologue') {
    prologueSlideIdx = 0;
    dom.prologueDots.classList.remove('hidden');
    renderPrologueSlide();
    telegram.setBackButton(null);
  } else if (mode === 'recruit') {
    const def = COMPANION_BY_ID[opts.heroId];
    dom.imgPrologue.src = sharedSpriteBank.toDataUrl(def.spriteIdle, 3);
    dom.prologueDots.classList.add('hidden');
    dom.modalEyebrow.textContent = `НОВЫЙ ГЕРОЙ В ОТРЯДЕ · КЛАВИША ${def.keyHint}`;
    dom.modalTitle.textContent = `${def.name.toUpperCase()} — ${def.role.toUpperCase()}`;
    dom.modalDesc.innerHTML =
      'Накопи <b>100% заряда</b> (Идеальными блоками и базовым навыком), чтобы пиктограмма сменилась на <b>Навык II</b>!';

    const ico1 = sharedSpriteBank.toDataUrl(def.basicSkill.iconKey, 2);
    const ico2 = sharedSpriteBank.toDataUrl(def.evolvedSkill.iconKey, 2);
    dom.forkChoices.innerHTML = `
      <div class="recruit-skill-row">
        <span class="recruit-ico-box"><img class="px-img" src="${ico1}" width="26" height="26" alt="" /></span>
        <span class="recruit-skill-copy">
          <strong>[I] ${def.basicSkill.name}</strong>
          ${def.basicSkill.summary}
        </span>
      </div>
      <div class="recruit-skill-row tier2">
        <span class="recruit-ico-box"><img class="px-img" src="${ico2}" width="26" height="26" alt="" /></span>
        <span class="recruit-skill-copy">
          <strong>[II] ${def.evolvedSkill.name}</strong>
          ${def.evolvedSkill.summary}
        </span>
      </div>
      <div class="recruit-skill-row passive">
        <span class="recruit-ico-box">★</span>
        <span class="recruit-skill-copy">
          <strong>ПАССИВКА · ${def.passive.name}</strong>
          ${def.passive.summary}
        </span>
      </div>
    `;
    dom.btnPrimary.textContent = `В БОЙ С ${def.name.toUpperCase()}!`;
    telegram.setBackButton(null);
  } else if (mode === 'start') {
    const saved = codex.loadActiveRun();
    dom.chkTutorial.checked = tutorial.enabled;
    dom.modalEyebrow.textContent = `AEGIS v0.6 · 30 ЭТАЖЕЙ`;
    dom.modalTitle.textContent = 'ЩИТ ПРОРЫВА';
    dom.modalDesc.innerHTML = saved && saved.floorIndex > 0
      ? `Сохранён поход на <b>Этаж ${saved.floorIndex + 1} / ${FLOOR_ENCOUNTERS.length}</b> (отряд: ${1 + (saved.recruitedIds?.length || 0)}). Можешь продолжить или начать заново.`
      : '30 этажей, 3 биома, первый босс на 10-м этаже в одиночку, привалы каждые 10 этажей и развилки на карте Башни.';
    dom.btnPrimary.textContent =
      saved && saved.floorIndex > 0 ? `ПРОДОЛЖИТЬ (ЭТАЖ ${saved.floorIndex + 1})` : 'ВОЙТИ В БАШНЮ';
    dom.btnSecondary.textContent = saved && saved.floorIndex > 0 ? 'НОВЫЙ ЗАБЕГ С 1 ЭТАЖА' : 'ЧИТАТЬ ПРОЛОГ';
    telegram.setBackButton(null);
  } else if (mode === 'campfire') {
    pendingTransition = opts;
    dom.imgPrologue.src = sharedSpriteBank.toDataUrl('icon_campfire', 4);
    dom.prologueDots.classList.add('hidden');
    dom.modalEyebrow.textContent = `ПРИВАЛ · ЭТАЖ ${opts.floor}`;
    dom.modalTitle.textContent = 'КОСТЁР НА ЯРУСЕ';
    dom.modalDesc.innerHTML =
      `Босс повержен! Отряд отдыхает (<b>+${BALANCE.campfireHealAmount} HP</b>). Выбери новый <b>пассивный навык</b> для героя:`;
    showFoundPageInModal(opts.lorePageId);
    renderCampfireChoices(opts.floor, opts);
    telegram.setBackButton(null);
  } else if (mode === 'map') {
    pendingTransition = opts;
    const fork = opts.forkId ? STORY_FORKS[opts.forkId] : null;
    const nextEnc = FLOOR_ENCOUNTERS[opts.nextFloorIndex];

    // Lore & Archer's Distress Note ALWAYS unlock & display — NEVER gated behind choices!
    const pageToDisplay = fork?.alwaysUnlockPageId || opts.lorePageId || null;
    showFoundPageInModal(pageToDisplay);

    if (fork) {
      dom.modalEyebrow.textContent = fork.eyebrow;
      dom.modalTitle.textContent = fork.title;
      dom.modalDesc.innerHTML = fork.story;
      renderForkChoicesOnMap(fork, opts);
    } else {
      dom.modalEyebrow.textContent = `КАРТА БАШНИ · ${nextEnc.biomeName.toUpperCase()}`;
      dom.modalTitle.textContent = `ЭТАЖ ${opts.floor} → ЭТАЖ ${opts.nextFloor}`;
      dom.modalDesc.innerHTML = `Впереди: <b>${nextEnc.title}</b>${nextEnc.isBoss ? ' (<b>СТРАЖ ПОТОЛКА!</b>)' : ''}. Восстановлено <b>+${BALANCE.floorHealAmount} HP</b>.`;
      dom.btnPrimary.textContent = `ПОДНЯТЬСЯ НА ЭТАЖ ${opts.nextFloor}`;
    }

    towerMap.show({
      fromFloor: opts.floor,
      toFloor: opts.nextFloor,
      branchHistory: engine.branchHistory,
      highlightFork: Boolean(fork),
      animateBranch: null,
    });
    telegram.setBackButton(null);
  } else if (mode === 'pause') {
    dom.modalEyebrow.textContent = `ПАУЗА · ЭТАЖ ${engine.getEncounter().floor}/${FLOOR_ENCOUNTERS.length}`;
    dom.modalTitle.textContent = 'ПЕРЕДЫШКА';
    dom.modalDesc.innerHTML =
      'Прогресс сохраняется после каждого этажа. Открой Дневник сверху, чтобы увидеть найденные страницы и пассивки Привала.';
    dom.modalStats.innerHTML = buildStatsMarkup(engine.stats);
    dom.btnPrimary.textContent = 'ПРОДОЛЖИТЬ';
    dom.btnSecondary.textContent = 'НОВЫЙ ЗАБЕГ С 1 ЭТАЖА';
    telegram.setBackButton(() => closeModalAndResume());
  } else if (mode === 'victory') {
    codex.clearActiveRun();
    dom.modalEyebrow.textContent = '30 ЭТАЖЕЙ БАШНИ ПРОЙДЕНЫ!';
    dom.modalTitle.textContent = 'ПОТОЛОК ПРОРВАН!';
    dom.modalDesc.innerHTML =
      '<b>Архонт Потолка</b> повержен! Створки верхнего купола открываются — впереди настоящее Небо.';
    showFoundPageInModal(opts.lorePageId || 'page_6');
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'НОВЫЙ ЗАБЕГ';
    telegram.setBackButton(null);
  } else if (mode === 'defeat') {
    dom.modalEyebrow.textContent = `ПОРАЖЕНИЕ · ЭТАЖ ${opts.floor || engine.getEncounter().floor}`;
    dom.modalTitle.textContent = 'ЩИТ ПРОБИТ';
    dom.modalDesc.innerHTML =
      'Не пропускай удары, чтобы быстрее заряжать 2-й навык напарников и пассивки Привала!';
    dom.modalStats.innerHTML = buildStatsMarkup(opts.stats || engine.stats);
    dom.btnPrimary.textContent = 'ПОВТОРИТЬ ЭТАЖ';
    dom.btnSecondary.textContent = 'НОВЫЙ ЗАБЕГ С 1 ЭТАЖА';
    telegram.setBackButton(null);
  }

  refreshClockPause();
}

function closeModalAndResume() {
  towerMap.stop();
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
      dom.biomeLabel.textContent = ev.hardRoute
        ? `${ev.biomeName.toUpperCase()} · СЛОЖНЫЙ`
        : ev.biomeName.toUpperCase();
      dom.floorLabel.textContent = `ЭТАЖ ${ev.floor} / ${ev.totalFloors}`;
      setHint(ev.hint);
      fx.clear();
      if (floorTutorialTimer) {
        window.clearTimeout(floorTutorialTimer);
        floorTutorialTimer = null;
      }
      break;

    case 'COMBAT_START':
      if (ev.floor === 12 && engine.companions.lira?.unlocked && tutorial.canTrigger('lira_basic')) {
        floorTutorialTimer = window.setTimeout(() => showTutorialStep('lira_basic'), 450);
      } else if (ev.floor === 23 && engine.companions.elias?.unlocked && tutorial.canTrigger('elias_prism')) {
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

    case 'PARTY_HEALED':
      sfx.playHeal();
      fx.spawnBurst(ev.gx, ev.gy, 26, '#4ade80', 12, 120);
      fx.spawnText(ev.gx, ev.gy, 82, `+${ev.amount} HP`, '#4ade80', 1.02);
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
            ev.source === 'purple_reflect' ? '#e879f9' : '#4ade80',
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
      sfx.playSkillCast(ev.skillId === 'pierce_arrow' ? 'harpoon_drill' : ev.skillId);
      telegram.haptic(ev.interruptedRed ? 'success' : 'light');
      if (ev.interruptedRed) {
        fx.triggerShake(9);
        fx.spawnBurst(ev.gx, ev.gy, 28, '#facc15', 18, 175);
        fx.spawnText(ev.gx, ev.gy, 76, 'ПРЕРВАНО!', '#fef08a', 1.12);
      } else if (ev.overheated) {
        fx.spawnText(ev.gx, ev.gy, 72, 'МЕТКИЙ +45%', '#4ade80', 1.0);
      }
      if (ev.skillId === 'pierce_arrow') {
        fx.spawnBeam(engine.companions.lira.gx, engine.companions.lira.gy, ev.gx, ev.gy, '#4ade80', 4, 210);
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
      setHint('<b>ФАЗА 2!</b> Босс ускоряется до серии <b>×3</b>!');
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
      codex.saveActiveRun(engine.exportRunState(ev.nextFloorIndex));
      window.setTimeout(() => {
        if (ev.isCampfireAfter) {
          showModal('campfire', ev);
        } else {
          showModal('map', ev);
        }
      }, 420);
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

    ref.tierPip.textContent = isLocked ? '—' : isEvolved ? 'II' : 'I';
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
    : engine.hasPassive('shield_overdrive_heal')
      ? '100% · ХИЛ'
      : engine.hasPassive('shield_overdrive_dmg')
        ? '100% · ×2.5'
        : '100% · БУР';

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

  dom.btnCodex.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    if (tooltipOpen) closeTooltip();
    else openCodexJournal();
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
    if (modalMode === 'prologue') {
      if (prologueSlideIdx < PROLOGUE_SLIDES.length - 1) {
        prologueSlideIdx++;
        renderPrologueSlide();
      } else {
        codex.markPrologueSeen();
        showModal('start');
      }
    } else if (modalMode === 'start') {
      tutorial.setEnabled(dom.chkTutorial.checked);
      const saved = codex.loadActiveRun();
      closeModalAndResume();
      if (saved && saved.floorIndex > 0) {
        engine.importRunState(saved);
        engine.startCombat();
      } else {
        engine.startCombat();
      }
    } else if (modalMode === 'map' && pendingTransition && !isAnimatingMap) {
      isAnimatingMap = true;
      const tr = pendingTransition;
      towerMap.show({
        fromFloor: tr.floor,
        toFloor: tr.nextFloor,
        branchHistory: engine.branchHistory,
        animateBranch: 'center',
        onAnimationComplete: () => {
          isAnimatingMap = false;
          closeModalAndResume();
          engine.loadFloor(tr.nextFloorIndex, { fullReset: false });
          codex.saveActiveRun(engine.exportRunState(tr.nextFloorIndex));
          engine.startCombat();
        },
      });
    } else if (modalMode === 'recruit') {
      closeModalAndResume();
      engine.startCombat();
    } else if (modalMode === 'pause') {
      closeModalAndResume();
    } else if (modalMode === 'victory') {
      codex.clearActiveRun();
      closeModalAndResume();
      engine.restartRun();
    } else if (modalMode === 'defeat') {
      closeModalAndResume();
      const idx = engine.floorIndex;
      engine.loadFloor(idx, { fullReset: idx === 0, difficulty: engine.currentDifficulty });
      engine.hero.hp = engine.hero.maxHp;
      engine.startCombat();
    }
  });

  dom.btnSecondary.addEventListener('click', () => {
    sfx.unlock();
    sfx.playUiClick();
    if (modalMode === 'prologue') {
      codex.markPrologueSeen();
      showModal('start');
    } else if (modalMode === 'start') {
      const saved = codex.loadActiveRun();
      if (saved && saved.floorIndex > 0) {
        codex.clearActiveRun();
        closeModalAndResume();
        engine.restartRun();
      } else {
        showModal('prologue');
      }
    } else {
      codex.clearActiveRun();
      dismissTutorialBanner();
      closeModalAndResume();
      engine.restartRun();
    }
  });

  const keyToHero = { Digit1: 'lira', Digit2: 'ren', Digit3: 'elias' };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (tooltipOpen) {
      if (e.code === 'Escape' || e.code === 'Space') closeTooltip();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (modalMode && modalMode !== 'campfire' && !(modalMode === 'map' && pendingTransition?.forkId)) {
        dom.btnPrimary.click();
      } else if (!modalMode) {
        handleBlockTrigger();
      }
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
  const enc = engine.getEncounter();
  dom.biomeLabel.textContent = enc.biomeName.toUpperCase();
  dom.floorLabel.textContent = `ЭТАЖ ${enc.floor} / ${FLOOR_ENCOUNTERS.length}`;
  showModal(codex.prologueSeen ? 'start' : 'prologue');
  syncHud();
  registerServiceWorker();
  window.requestAnimationFrame(frameLoop);
}

bootstrap();
