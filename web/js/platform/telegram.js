/**
 * Lazy Telegram Mini App Bridge.
 * - Zero external network requests outside Telegram WebView.
 * - Handles safeAreaInset + contentSafeAreaInset, vertical swipe lock,
 *   portrait orientation lock, BackButton, HapticFeedback, and deactivated lifecycle.
 */

const SDK_URL = 'https://telegram.org/js/telegram-web-app.js';
const SDK_LOAD_TIMEOUT_MS = 3500;

function detectTelegramEnvironment() {
  if (typeof window === 'undefined') return false;
  const tg = window.Telegram?.WebApp;
  if (tg && (tg.initData || (tg.platform && tg.platform !== 'unknown'))) {
    return true;
  }
  if (window.TelegramWebviewProxy || window.TelegramWebview) {
    return true;
  }
  return /(^|[#&])tgWebApp(Version|Platform|Data)=/.test(window.location.hash || '');
}

function loadTelegramScript() {
  return new Promise((resolve) => {
    if (window.Telegram?.WebApp) {
      resolve(window.Telegram.WebApp);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve(window.Telegram?.WebApp || null);
    };

    const timer = window.setTimeout(finish, SDK_LOAD_TIMEOUT_MS);
    const script = document.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      finish();
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      finish();
    };
    document.head.appendChild(script);
  });
}

class TelegramBridge {
  constructor() {
    /** @type {any} */
    this.tg = null;
    this.initialized = false;
    /** @type {(() => void) | null} */
    this._backHandler = null;
    /** @type {Array<() => void>} */
    this._deactivateListeners = [];
  }

  async init() {
    if (this.initialized) return this.isActive();
    this.initialized = true;

    if (!detectTelegramEnvironment()) {
      return false;
    }

    const tg = await loadTelegramScript();
    if (!tg) return false;

    this.tg = tg;
    document.documentElement.classList.add('is-tma');

    try {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') {
        tg.disableVerticalSwipes();
      }
      if (typeof tg.lockOrientation === 'function') {
        tg.lockOrientation();
      }
      if (typeof tg.setHeaderColor === 'function') {
        tg.setHeaderColor('#0b0e14');
      }
      if (typeof tg.setBackgroundColor === 'function') {
        tg.setBackgroundColor('#0b0e14');
      }
    } catch {
      // ignore unsupported SDK calls on older clients
    }

    this._syncSafeArea();
    this._syncViewport();

    if (typeof tg.onEvent === 'function') {
      tg.onEvent('safeAreaChanged', () => this._syncSafeArea());
      tg.onEvent('contentSafeAreaChanged', () => this._syncSafeArea());
      tg.onEvent('viewportChanged', () => this._syncViewport());
      tg.onEvent('deactivated', () => {
        for (const fn of this._deactivateListeners) fn();
      });
    }

    return true;
  }

  _syncSafeArea() {
    if (!this.tg) return;
    const safe = this.tg.safeAreaInset || {};
    const content = this.tg.contentSafeAreaInset || {};
    const top = (safe.top || 0) + (content.top || 0);
    const bottom = (safe.bottom || 0) + (content.bottom || 0);
    const root = document.documentElement.style;
    root.setProperty('--tg-safe-top', `${top}px`);
    root.setProperty('--tg-safe-bottom', `${bottom}px`);
  }

  _syncViewport() {
    if (!this.tg) return;
    const h = this.tg.viewportStableHeight || this.tg.viewportHeight;
    if (typeof h === 'number' && h > 0) {
      document.documentElement.style.setProperty('--tg-viewport-stable-height', `${h}px`);
    }
  }

  isActive() {
    return Boolean(this.tg);
  }

  hasAuth() {
    return Boolean(this.tg && typeof this.tg.initData === 'string' && this.tg.initData.length > 0);
  }

  getInitData() {
    return this.hasAuth() ? this.tg.initData : '';
  }

  getUser() {
    return this.tg?.initDataUnsafe?.user || null;
  }

  onDeactivate(fn) {
    this._deactivateListeners.push(fn);
  }

  setBackButton(handler) {
    const bb = this.tg?.BackButton;
    if (!bb) return;
    if (this._backHandler && typeof bb.offClick === 'function') {
      bb.offClick(this._backHandler);
    }
    this._backHandler = handler || null;
    if (this._backHandler) {
      bb.onClick(this._backHandler);
      bb.show();
    } else {
      bb.hide();
    }
  }

  /**
   * Unified haptic feedback mapping.
   * @param {'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'warning' | 'error'} kind
   */
  haptic(kind) {
    const hf = this.tg?.HapticFeedback;
    if (!hf) return;
    try {
      if (kind === 'selection') {
        hf.selectionChanged();
      } else if (kind === 'success' || kind === 'warning' || kind === 'error') {
        hf.notificationOccurred(kind);
      } else {
        hf.impactOccurred(kind);
      }
    } catch {
      // ignore haptic errors
    }
  }
}

export const telegram = new TelegramBridge();
