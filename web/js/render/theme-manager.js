/**
 * Visual Theme Manager: switches cleanly between:
 *  - 'jrpg' (default): HD-2D Fantasy Anime Pixel-Art (from anime.jpg / anime2.jpg)
 *  - 'sumi': Preserved Sumi-e Ink, Rice Paper & Gold Leaf visual style
 * Persisted in localStorage so switching back and forth is instant.
 */

const THEME_STORAGE_KEY = 'aegis_visual_theme_v1';

export const VISUAL_THEMES = Object.freeze({
  jrpg: {
    id: 'jrpg',
    shortLabel: 'JRPG',
    label: 'Фэнтези JRPG',
    nextLabel: 'Стиль: Фэнтези JRPG (переключить на Суми-э)',
  },
  sumi: {
    id: 'sumi',
    shortLabel: 'СУМИ-Э',
    label: 'Суми-э (Тушь)',
    nextLabel: 'Стиль: Суми-э (переключить на Фэнтези JRPG)',
  },
});

class ThemeManager {
  constructor() {
    /** @type {'jrpg' | 'sumi'} */
    this.current = this._load();
    /** @type {Array<(theme: 'jrpg' | 'sumi') => void>} */
    this.listeners = [];
  }

  _load() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'sumi' || saved === 'jrpg') return saved;
    } catch {
      // ignore storage errors
    }
    return 'jrpg';
  }

  _save() {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, this.current);
    } catch {
      // ignore storage errors
    }
  }

  getTheme() {
    return this.current;
  }

  isJrpg() {
    return this.current === 'jrpg';
  }

  isSumi() {
    return this.current === 'sumi';
  }

  applyToDom() {
    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset.theme = this.current;
    }
  }

  /**
   * @param {'jrpg' | 'sumi'} themeId
   */
  setTheme(themeId) {
    if (themeId !== 'jrpg' && themeId !== 'sumi') return;
    this.current = themeId;
    this._save();
    this.applyToDom();
    for (const fn of this.listeners) fn(this.current);
  }

  toggle() {
    this.setTheme(this.current === 'jrpg' ? 'sumi' : 'jrpg');
    return this.current;
  }

  onChange(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
}

export const themeManager = new ThemeManager();
