/**
 * Interactive In-Combat Tutorial Controller.
 * Pauses combat at key first-time moments, spotlights the exact target button,
 * and seamlessly executes the action the moment the player taps it.
 */

const STORAGE_KEY = 'aegis_tutorial_done_v1';

export const TUTORIAL_STEPS = {
  perfect_guard: {
    id: 'perfect_guard',
    actionType: 'block',
    targetSelector: '#btn-block',
    title: 'ОБУЧЕНИЕ 1/4 · ИДЕАЛЬНЫЙ БЛОК',
    body: 'Кольцо вспыхнуло золотым (0.2с)! Жми <b>БЛОК</b> прямо сейчас — получишь 0 урона, сброс КД и ответную волну!',
  },
  kira_mine: {
    id: 'kira_mine',
    actionType: 'skill:spiral_mine',
    targetSelector: '[data-skill="spiral_mine"]',
    title: 'ОБУЧЕНИЕ 2/4 · КИРА И ДЕТОНАЦИЯ',
    body: 'К отряду присоединилась <b>Кира</b>! Жми <b>Мина</b>, а потом поймай Идеальный блок — ударная волна взорвёт мину по ВСЕМ врагам с оглушением!',
  },
  ren_interrupt: {
    id: 'ren_interrupt',
    actionType: 'skill:shadow_step',
    targetSelector: '[data-skill="shadow_step"]',
    title: 'ОБУЧЕНИЕ 3/4 · ПРЕРЫВАНИЕ КРАСНОГО',
    body: 'Автоматон заряжает <b>КРАСНЫЙ удар</b> (пробивает щит!). Жми <b>Шаг</b> Рена, чтобы сбить каст и повесить кровотечение!',
  },
  elias_prism: {
    id: 'elias_prism',
    actionType: 'skill:crystal_prism',
    targetSelector: '[data-skill="crystal_prism"]',
    title: 'ОБУЧЕНИЕ 4/4 · ПРИЗМА ЭЛИАСА',
    body: '<b>Элиас</b> в строю! Нажми <b>Призма</b> — следующий Гарпун Киры или отражённый фиолетовый луч расщепится по всем врагам!',
  },
};

export class TutorialManager {
  constructor() {
    this.enabled = !this._loadCompleted();
    /** @type {Set<string>} */
    this.completedSteps = new Set();
    /** @type {any} */
    this.activeStep = null;
  }

  _loadCompleted() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  _saveCompleted() {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (this.enabled) {
      this.completedSteps.clear();
      this.activeStep = null;
    } else {
      this.activeStep = null;
      this._saveCompleted();
    }
  }

  resetForReplay() {
    this.enabled = true;
    this.completedSteps.clear();
    this.activeStep = null;
  }

  canTrigger(stepId) {
    return this.enabled && !this.activeStep && !this.completedSteps.has(stepId);
  }

  trigger(stepId) {
    if (!this.canTrigger(stepId)) return null;
    const step = TUTORIAL_STEPS[stepId];
    if (!step) return null;
    this.activeStep = step;
    return step;
  }

  /**
   * Check whether a player action satisfies the active tutorial step.
   * @param {string} actionType e.g. 'block' or 'skill:spiral_mine'
   */
  completeIfMatches(actionType) {
    if (!this.activeStep) return false;
    if (this.activeStep.actionType !== actionType) return false;

    this.completedSteps.add(this.activeStep.id);
    this.activeStep = null;

    if (this.completedSteps.size >= Object.keys(TUTORIAL_STEPS).length) {
      this._saveCompleted();
    }
    return true;
  }

  skipAll() {
    this.enabled = false;
    this.activeStep = null;
    this._saveCompleted();
  }
}
