/**
 * Procedural Web Audio API SFX Engine (Stage 2: Parry, Skills, Synergies, Unison & Reflect).
 * Zero external audio assets needed; auto-unlocks on first user gesture.
 */

const MUTE_STORAGE_KEY = 'aegis_sfx_muted_v1';

export class SoundEngine {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    this.muted = this._loadMutePref();
  }

  _loadMutePref() {
    try {
      return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (!this.muted) {
      this.unlock();
      this.playUiClick();
    }
    return this.muted;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  _tone(freq, endFreq, durationSec, type = 'sine', gainPeak = 0.16, delaySec = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playUiClick() {
    this._tone(620, 740, 0.055, 'triangle', 0.08);
  }

  playTelegraphFlash(type) {
    if (type === 'red') {
      this._tone(240, 180, 0.14, 'sawtooth', 0.11);
      this._tone(480, 360, 0.12, 'square', 0.06, 0.04);
    } else if (type === 'purple') {
      this._tone(920, 1380, 0.1, 'sine', 0.09);
      this._tone(680, 1020, 0.09, 'triangle', 0.07, 0.03);
    } else {
      this._tone(1180, 1480, 0.055, 'sine', 0.08);
    }
  }

  playPerfectGuard(streak = 1, isRedParry = false) {
    const pitchBoost = Math.min(1.45, 1 + (streak - 1) * 0.08);
    this._tone(880 * pitchBoost, 1320 * pitchBoost, 0.24, 'triangle', 0.22);
    this._tone(1760 * pitchBoost, 2240 * pitchBoost, 0.18, 'sine', 0.14, 0.01);
    this._tone(150, 52, 0.16, 'sine', 0.24);
    if (isRedParry) {
      this._tone(523, 1046, 0.32, 'sawtooth', 0.14, 0.03);
    }
  }

  playNormalBlock() {
    this._tone(190, 90, 0.14, 'triangle', 0.2);
    this._tone(340, 220, 0.09, 'square', 0.07);
  }

  playGuardStance() {
    this._tone(300, 380, 0.07, 'triangle', 0.07);
  }

  playHitTaken(isRedPierce = false) {
    this._tone(130, 42, 0.24, 'sawtooth', isRedPierce ? 0.25 : 0.18);
    if (isRedPierce) {
      this._tone(220, 75, 0.22, 'square', 0.14, 0.03);
    }
  }

  playSkillCast(skillId) {
    if (skillId === 'spiral_mine') {
      this._tone(440, 310, 0.09, 'square', 0.09);
      this._tone(780, 960, 0.08, 'sine', 0.09, 0.05);
    } else if (skillId === 'harpoon_drill') {
      this._tone(220, 620, 0.16, 'sawtooth', 0.14);
    } else if (skillId === 'shadow_step') {
      this._tone(960, 320, 0.11, 'triangle', 0.14);
      this._tone(520, 1180, 0.12, 'sawtooth', 0.11, 0.04);
    } else if (skillId === 'harvest') {
      this._tone(680, 180, 0.24, 'sawtooth', 0.16);
      this._tone(180, 60, 0.22, 'sine', 0.2, 0.06);
    } else if (skillId === 'crystal_prism') {
      this._tone(880, 1760, 0.18, 'sine', 0.12);
      this._tone(1320, 2093, 0.18, 'triangle', 0.1, 0.05);
    } else if (skillId === 'frost_chains') {
      this._tone(1400, 520, 0.28, 'sine', 0.13);
      this._tone(980, 380, 0.24, 'triangle', 0.1, 0.04);
    } else {
      this.playUiClick();
    }
  }

  playSynergyBurst() {
    this._tone(523.25, 1046.5, 0.24, 'triangle', 0.18);
    this._tone(783.99, 1567.98, 0.22, 'sine', 0.15, 0.04);
    this._tone(140, 48, 0.22, 'sawtooth', 0.18);
  }

  playUnison() {
    const notes = [587.33, 880, 1174.66, 1760];
    notes.forEach((n, i) => this._tone(n, n * 1.05, 0.22, 'triangle', 0.15, i * 0.035));
  }

  playHeal() {
    this._tone(523.25, 659.25, 0.16, 'sine', 0.11);
    this._tone(659.25, 1046.5, 0.22, 'sine', 0.12, 0.08);
  }

  playSpiralImpulse(interruptedRed = false) {
    this._tone(180, 680, 0.18, 'sawtooth', 0.15);
    this._tone(120, 45, 0.22, 'sine', 0.24, 0.08);
    if (interruptedRed) {
      this._tone(740, 1480, 0.26, 'triangle', 0.18, 0.06);
    }
  }

  playOverdrive() {
    this._tone(261.6, 523.2, 0.35, 'sawtooth', 0.14);
    this._tone(329.6, 659.2, 0.35, 'triangle', 0.14, 0.04);
    this._tone(392.0, 784.0, 0.42, 'sine', 0.16, 0.08);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, n, 0.22, 'triangle', 0.15, i * 0.09));
  }

  playDefeat() {
    const notes = [330, 277, 220, 165];
    notes.forEach((n, i) => this._tone(n, n * 0.96, 0.25, 'sawtooth', 0.12, i * 0.11));
  }
}
