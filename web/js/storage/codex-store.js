/**
 * Local Codex, Prologue & Mid-Run Autosave persistence (strictly outside 60 FPS loop).
 */

import { CODEX_ORDER, CODEX_PAGES } from '../data/story.js';

const CODEX_KEY = 'aegis_codex_pages_v2';
const PROLOGUE_KEY = 'aegis_prologue_seen_v1';
const ACTIVE_RUN_KEY = 'aegis_active_run_v1';

export class CodexStore {
  constructor() {
    /** @type {Set<string>} */
    this.unlocked = this._loadPages();
    this.prologueSeen = this._loadPrologueSeen();
  }

  _loadPages() {
    try {
      const raw = localStorage.getItem(CODEX_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr.filter((id) => Boolean(CODEX_PAGES[id])) : []);
    } catch {
      return new Set();
    }
  }

  _savePages() {
    try {
      localStorage.setItem(CODEX_KEY, JSON.stringify([...this.unlocked]));
    } catch {
      // ignore storage errors
    }
  }

  _loadPrologueSeen() {
    try {
      return localStorage.getItem(PROLOGUE_KEY) === '1';
    } catch {
      return false;
    }
  }

  markPrologueSeen() {
    this.prologueSeen = true;
    try {
      localStorage.setItem(PROLOGUE_KEY, '1');
    } catch {
      // ignore
    }
  }

  unlockPage(pageId) {
    if (!pageId || !CODEX_PAGES[pageId]) return false;
    if (this.unlocked.has(pageId)) return false;
    this.unlocked.add(pageId);
    this._savePages();
    return true;
  }

  hasPage(pageId) {
    return this.unlocked.has(pageId);
  }

  getCount() {
    return this.unlocked.size;
  }

  getTotal() {
    return CODEX_ORDER.length;
  }

  saveActiveRun(snapshot) {
    try {
      localStorage.setItem(ACTIVE_RUN_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore
    }
  }

  loadActiveRun() {
    try {
      const raw = localStorage.getItem(ACTIVE_RUN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.floorIndex !== 'number') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  clearActiveRun() {
    try {
      localStorage.removeItem(ACTIVE_RUN_KEY);
    } catch {
      // ignore
    }
  }

  hasAnyProgress() {
    return (
      this.prologueSeen ||
      this.unlocked.size > 0 ||
      Boolean(this.loadActiveRun())
    );
  }

  resetAllProgress() {
    this.unlocked.clear();
    this.prologueSeen = false;
    try {
      localStorage.removeItem(CODEX_KEY);
      localStorage.removeItem(PROLOGUE_KEY);
      localStorage.removeItem(ACTIVE_RUN_KEY);
    } catch {
      // ignore
    }
  }
}
