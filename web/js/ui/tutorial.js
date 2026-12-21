/**
 * Interactive In-Combat Tutorial Controller (Pixel-Art Single-Slot Evolving Skills).
 */

const STORAGE_KEY = 'aegis_tutorial_done_v2';

export const TUTORIAL_STEPS = {
  perfect_guard: {
    id: 'perfect_guard',
    actionType: 'block',
    targetSelector: '#btn-block',
    title: 'ОБУЧЕНИЕ 1/4 · ИДЕАЛЬНЫЙ БЛОК',
    body: 'Ромб вспыхнул золотым (0.2с)! Жми <b>БЛОК</b> прямо сейчас: 0 урона, сброс КД, ударная волна и заряд напарников!',
  },
  lira_basic: {
    id: 'lira_basic',
    actionType: 'companion:lira',
    targetSelector: '[data-companion="lira"]',
    title: 'ОБУЧЕНИЕ 2/4 · ЛУЧНИЦА ЛИРА И ЗАРЯД',
    body: 'Ты спас <b>Лиру</b>! Жми её стрелу и парируй — на 100% шкалы снизу пиктограмма сменится на <b>Взрывную мину</b>! Пропуск удара сбрасывает заряд.',
  },
  ren_evolved: {
    id: 'ren_evolved',
    actionType: 'companion:ren',
    targetSelector: '[data-companion="ren"]',
    title: 'ОБУЧЕНИЕ 3/4 · ТЕНЕВОЙ ШАГ РЕНА',
    body: 'Заряд <b>Рена</b> полон — пиктограмма сменилась на <b>Теневой шаг</b>! Он сбивает <b>красные</b> касты, взрывает кровотечение и даёт <b>UNISON</b> после Идеального блока!',
  },
  elias_prism: {
    id: 'elias_prism',
    actionType: 'companion:elias',
    targetSelector: '[data-companion="elias"]',
    title: 'ОБУЧЕНИЕ 4/4 · ПРИЗМА И ЗАМОРОЗКА',
    body: '<b>Элиас</b> ставит <b>Призму</b> (расщепляет Гарпун и отражённые лучи по всем!), а на 100% заряда пиктограмма меняется на <b>Ледяные оковы</b>!',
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

  resetAll() {
    this.enabled = true;
    this.completedSteps.clear();
    this.activeStep = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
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
