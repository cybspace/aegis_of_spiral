/**
 * Local Codex & Prologue persistence (stored cleanly outside 60 FPS loop).
 */

import { CODEX_ORDER, CODEX_PAGES } from '../data/story.js';

const CODEX_KEY = 'aegis_codex_pages_v1';
const PROLOGUE_KEY = 'aegis_prologue_seen_v1';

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

  /**
   * Unlock a Codex page by ID. Returns true if it was newly discovered!
   * @param {string} pageId
   */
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
}
