/**
 * Headless Combat Engine for Aegis of the Spiral (Stage 1).
 * Zero DOM / Canvas / Window dependencies — 100% deterministic & testable.
 */

import { ENEMY_TEMPLATES, FLOOR_ENCOUNTERS } from '../data/encounters.js';
import { createRng } from './rng.js';

export const DEFAULT_TIMING = Object.freeze({
  perfectGuardWindowMs: 200,
  lateGraceMs: 30,
  earlyGuardDurationMs: 520,
  blockMaxCdMs: 2200,
  overdriveBlockCdMs: 1100,
  overdriveDurationMs: 8000,
  perfectHitStopMs: 70,
  overdriveParryHitStopMs: 95,
});

export const BALANCE = Object.freeze({
  maxHp: 100,
  baseCounterDamage: 24,
  overdriveCounterMult: 1.85,
  redParryCounterMult: 2.2,
  splashRatio: 0.4,
  normalBlockMitigation: 0.7,
  perfectSpiralGain: 25,
  streakSpiralBonus: 3,
  normalBlockSpiralGain: 8,
  impulseCost: 50,
  impulseDamage: 42,
  impulseInterruptBonus: 26,
  impulseStunMs: 1600,
  impulseInterruptStunMs: 2400,
  overdriveCost: 100,
  overdrivePulseDamage: 18,
  overdrivePerfectExtendMs: 650,
  floorHealAmount: 25,
});

export class CombatEngine {
  /**
   * @param {{ seed?: string | number, timing?: Partial<typeof DEFAULT_TIMING> }} [opts]
   */
  constructor(opts = {}) {
    this.seed = opts.seed ?? 'AEGIS-STAGE1';
    this.rng = createRng(this.seed);
    this.timing = { ...DEFAULT_TIMING, ...(opts.timing || {}) };

    /** @type {Array<(ev: any) => void>} */
    this.listeners = [];

    this.floorIndex = 0;
    this.status = 'ready'; // 'ready' | 'fighting' | 'floor_clear' | 'victory' | 'defeat'
    this.simTimeMs = 0;

    this.hero = {
      gx: 1.15,
      gy: 2.35,
      hp: BALANCE.maxHp,
      maxHp: BALANCE.maxHp,
      spiral: 0,
      blockCdMs: 0,
      blockActiveMs: 0,
      overdriveMs: 0,
      animState: 'idle', // 'idle' | 'block' | 'perfect' | 'impulse' | 'hurt'
      animTimerMs: 0,
    };

    /** @type {any[]} */
    this.enemies = [];
    this.targetId = null;

    this.stats = this._createEmptyStats();
    this.loadFloor(0, { fullReset: true });
  }

  _createEmptyStats() {
    return {
      perfectGuards: 0,
      normalBlocks: 0,
      hitsTaken: 0,
      interrupts: 0,
      overdrivesUsed: 0,
      impulsesUsed: 0,
      damageDealt: 0,
      damageBlocked: 0,
      currentStreak: 0,
      bestStreak: 0,
      elapsedMs: 0,
    };
  }

  /**
   * Subscribe to combat events (for renderer, SFX, haptics, tests).
   * @param {(ev: any) => void} fn
   * @returns {() => void}
   */
  onEvent(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  _emit(type, payload = {}) {
    const ev = { type, timeMs: this.simTimeMs, ...payload };
    for (const fn of this.listeners) {
      fn(ev);
    }
  }

  /**
   * Load a specific floor encounter.
   * @param {number} floorIdx
   * @param {{ fullReset?: boolean }} [opts]
   */
  loadFloor(floorIdx, opts = {}) {
    const clampedIdx = Math.max(0, Math.min(floorIdx, FLOOR_ENCOUNTERS.length - 1));
    this.floorIndex = clampedIdx;
    const enc = FLOOR_ENCOUNTERS[clampedIdx];

    if (opts.fullReset) {
      this.simTimeMs = 0;
      this.stats = this._createEmptyStats();
      this.hero.hp = BALANCE.maxHp;
      this.hero.spiral = 0;
      this.hero.overdriveMs = 0;
    } else {
      // Between floors: restore partial HP and keep Spiral momentum!
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + BALANCE.floorHealAmount);
    }

    this.hero.blockCdMs = 0;
    this.hero.blockActiveMs = 0;
    this.hero.animState = 'idle';
    this.hero.animTimerMs = 0;

    this.enemies = enc.enemies.map((spawn, idx) => {
      const tpl = ENEMY_TEMPLATES[spawn.templateId];
      if (!tpl) {
        throw new Error(`Unknown enemy template: ${spawn.templateId}`);
      }
      return {
        id: `${tpl.id}_${clampedIdx}_${idx}`,
        templateId: tpl.id,
        name: tpl.name,
        visual: tpl.visual,
        isBoss: Boolean(tpl.isBoss),
        radius: tpl.radius,
        gx: spawn.gx,
        gy: spawn.gy,
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        phase: 1,
        patternIndex: 0,
        state: 'idle', // 'idle' | 'windup' | 'stunned' | 'dead'
        actionTimerMs: tpl.initialDelayMs + (spawn.delayOffsetMs || 0),
        stunMs: 0,
        hitFlashMs: 0,
        telegraph: null,
      };
    });

    this.targetId = this.enemies[0]?.id ?? null;
    this.status = 'ready';

    this._emit('FLOOR_LOADED', {
      floor: enc.floor,
      totalFloors: FLOOR_ENCOUNTERS.length,
      title: enc.title,
      hint: enc.hint,
    });
  }

  startCombat() {
    if (this.status === 'ready') {
      this.status = 'fighting';
      this._emit('COMBAT_START', { floor: this.getEncounter().floor });
    }
  }

  nextFloor() {
    if (this.floorIndex + 1 < FLOOR_ENCOUNTERS.length) {
      this.loadFloor(this.floorIndex + 1, { fullReset: false });
      this.startCombat();
    }
  }

  restartRun() {
    this.rng = createRng(this.seed);
    this.loadFloor(0, { fullReset: true });
    this.startCombat();
  }

  getEncounter() {
    return FLOOR_ENCOUNTERS[this.floorIndex];
  }

  getTarget() {
    const alive = this.enemies.find((e) => e.id === this.targetId && e.state !== 'dead');
    if (alive) return alive;
    const fallback = this.enemies.find((e) => e.state !== 'dead') || null;
    this.targetId = fallback?.id ?? null;
    return fallback;
  }

  setTarget(enemyId) {
    const found = this.enemies.find((e) => e.id === enemyId && e.state !== 'dead');
    if (found && found.id !== this.targetId) {
      this.targetId = found.id;
      this._emit('TARGET_CHANGED', { enemyId: found.id, name: found.name });
      return true;
    }
    return false;
  }

  cycleTarget() {
    const alive = this.enemies.filter((e) => e.state !== 'dead');
    if (alive.length <= 1) return false;
    const curIdx = alive.findIndex((e) => e.id === this.targetId);
    const next = alive[(curIdx + 1) % alive.length];
    return this.setTarget(next.id);
  }

  /**
   * Returns true if any enemy is currently inside the Perfect Guard window.
   * Useful for subtle golden glow cues on the Block button.
   */
  isAnyAttackInPerfectWindow() {
    return this.enemies.some(
      (e) =>
        e.state === 'windup' &&
        e.telegraph &&
        e.telegraph.remainingMs <= this.timing.perfectGuardWindowMs &&
        e.telegraph.remainingMs >= -this.timing.lateGraceMs &&
        (e.telegraph.type === 'amber' || this.hero.overdriveMs > 0),
    );
  }

  hasIncomingRedAttack() {
    return this.enemies.some(
      (e) => e.state === 'windup' && e.telegraph && e.telegraph.type === 'red',
    );
  }

  getCurrentBlockMaxCdMs() {
    return this.hero.overdriveMs > 0
      ? this.timing.overdriveBlockCdMs
      : this.timing.blockMaxCdMs;
  }

  /**
   * Player action: press BLOCK.
   */
  pressBlock() {
    if (this.status !== 'fighting') return { outcome: 'ignored' };

    if (this.hero.blockCdMs > 0) {
      this._emit('BLOCK_ON_CD', { remainingMs: this.hero.blockCdMs });
      return { outcome: 'cooldown' };
    }

    // Find the most imminent attack within Perfect Guard window (+ late grace)
    const imminent = this.enemies
      .filter(
        (e) =>
          e.state === 'windup' &&
          e.telegraph &&
          e.telegraph.remainingMs <= this.timing.perfectGuardWindowMs &&
          e.telegraph.remainingMs >= -this.timing.lateGraceMs,
      )
      .sort((a, b) => a.telegraph.remainingMs - b.telegraph.remainingMs);

    if (imminent.length > 0) {
      const attacker = imminent[0];
      const tel = attacker.telegraph;

      // Red attacks require Overdrive to parry!
      if (tel.type === 'red' && this.hero.overdriveMs <= 0) {
        this._enterEarlyBlock();
        this._emit('RED_UNBLOCKABLE_WARN', { enemyId: attacker.id });
        return { outcome: 'red_unblockable' };
      }

      return this._executePerfectGuard(attacker);
    }

    // Pressed before perfect window -> regular guard stance + enters cooldown
    this._enterEarlyBlock();
    return { outcome: 'guard_stance' };
  }

  _enterEarlyBlock() {
    this.hero.blockActiveMs = this.timing.earlyGuardDurationMs;
    this.hero.blockCdMs = this.getCurrentBlockMaxCdMs();
    this.hero.animState = 'block';
    this.hero.animTimerMs = this.timing.earlyGuardDurationMs;
    this._emit('GUARD_STANCE', { durationMs: this.timing.earlyGuardDurationMs });
  }

  _executePerfectGuard(attacker) {
    const tel = attacker.telegraph;
    const isOverdrive = this.hero.overdriveMs > 0;
    const isRedParry = tel.type === 'red' && isOverdrive;

    // Reset Block CD immediately for serial combo chains!
    this.hero.blockCdMs = 0;
    this.hero.blockActiveMs = 0;
    this.hero.animState = 'perfect';
    this.hero.animTimerMs = 340;

    this.stats.perfectGuards++;
    this.stats.currentStreak++;
    if (this.stats.currentStreak > this.stats.bestStreak) {
      this.stats.bestStreak = this.stats.currentStreak;
    }
    this.stats.damageBlocked += tel.damage;

    // Gain Spiral or extend Overdrive slightly
    if (isOverdrive) {
      this.hero.overdriveMs = Math.min(
        this.timing.overdriveDurationMs,
        this.hero.overdriveMs + BALANCE.overdrivePerfectExtendMs,
      );
    } else {
      const gain =
        BALANCE.perfectSpiralGain +
        Math.min(12, (this.stats.currentStreak - 1) * BALANCE.streakSpiralBonus);
      this.hero.spiral = Math.min(100, this.hero.spiral + gain);
    }

    // Counter shockwave damage
    const mult = isRedParry
      ? BALANCE.redParryCounterMult
      : isOverdrive
        ? BALANCE.overdriveCounterMult
        : 1;
    const mainDamage = Math.round(BALANCE.baseCounterDamage * mult);
    const splashDamage = Math.round(mainDamage * BALANCE.splashRatio);

    // Advance or finish attacker's move BEFORE applying damage (in case counter kills them)
    const shouldChain = !isRedParry && tel.hitIndex < tel.totalHits;
    const moveRef = tel.move;
    const nextHitIndex = tel.hitIndex + 1;

    attacker.telegraph = null;
    if (isRedParry) {
      attacker.state = 'stunned';
      attacker.stunMs = 2000;
    } else if (shouldChain) {
      this._startTelegraphHit(attacker, moveRef, nextHitIndex);
    } else {
      attacker.state = 'idle';
      attacker.actionTimerMs = moveRef.recoveryMs;
    }

    this._damageEnemy(attacker, mainDamage, { isCounter: true });
    for (const other of this.enemies) {
      if (other.id !== attacker.id && other.state !== 'dead') {
        this._damageEnemy(other, splashDamage, { isSplash: true });
      }
    }

    const hitStopMs = isRedParry
      ? this.timing.overdriveParryHitStopMs
      : this.timing.perfectHitStopMs;

    this._emit('PERFECT_GUARD', {
      enemyId: attacker.id,
      damage: mainDamage,
      splashDamage,
      streak: this.stats.currentStreak,
      isOverdrive,
      isRedParry,
      hitStopMs,
      gx: this.hero.gx,
      gy: this.hero.gy,
    });

    this._checkFloorClear();
    return { outcome: 'perfect_guard', damage: mainDamage, isRedParry };
  }

  /**
   * Player action: press SPIRAL IMPULSE (50% Spiral).
   * High-impact drill strike that interrupts RED unblockable casts & resets Block CD.
   */
  pressSpiralImpulse() {
    if (this.status !== 'fighting') return { outcome: 'ignored' };
    if (this.hero.spiral < BALANCE.impulseCost) return { outcome: 'insufficient_spiral' };

    const target = this.getTarget();
    if (!target) return { outcome: 'no_target' };

    this.hero.spiral = Math.max(0, this.hero.spiral - BALANCE.impulseCost);
    this.hero.blockCdMs = 0;
    this.hero.animState = 'impulse';
    this.hero.animTimerMs = 360;
    this.stats.impulsesUsed++;

    const wasRedCast =
      target.state === 'windup' && target.telegraph && target.telegraph.type === 'red';
    const wasAnyCast = target.state === 'windup' && Boolean(target.telegraph);

    const dmg = BALANCE.impulseDamage + (wasRedCast ? BALANCE.impulseInterruptBonus : 0);
    if (wasAnyCast) {
      target.telegraph = null;
    }
    target.state = 'stunned';
    target.stunMs = wasRedCast ? BALANCE.impulseInterruptStunMs : BALANCE.impulseStunMs;

    if (wasRedCast) {
      this.stats.interrupts++;
    }

    this._damageEnemy(target, dmg, { isImpulse: true });

    this._emit('SPIRAL_IMPULSE', {
      enemyId: target.id,
      damage: dmg,
      interruptedRed: wasRedCast,
      hitStopMs: wasRedCast ? 95 : 55,
      gx: target.gx,
      gy: target.gy,
    });

    this._checkFloorClear();
    return { outcome: 'impulse', damage: dmg, interruptedRed: wasRedCast };
  }

  /**
   * Player action: press OVERDRIVE (100% Spiral).
   */
  pressOverdrive() {
    if (this.status !== 'fighting') return { outcome: 'ignored' };
    if (this.hero.spiral < BALANCE.overdriveCost || this.hero.overdriveMs > 0) {
      return { outcome: 'not_ready' };
    }

    this.hero.spiral = 0;
    this.hero.overdriveMs = this.timing.overdriveDurationMs;
    this.hero.blockCdMs = 0;
    this.hero.animState = 'perfect';
    this.hero.animTimerMs = 450;
    this.stats.overdrivesUsed++;

    for (const enemy of this.enemies) {
      if (enemy.state !== 'dead') {
        this._damageEnemy(enemy, BALANCE.overdrivePulseDamage, { isOverdrivePulse: true });
      }
    }

    this._emit('OVERDRIVE_START', {
      durationMs: this.timing.overdriveDurationMs,
      pulseDamage: BALANCE.overdrivePulseDamage,
      hitStopMs: 80,
    });

    this._checkFloorClear();
    return { outcome: 'overdrive' };
  }

  /**
   * Advance combat simulation by fixed dtMs.
   * @param {number} dtMs
   */
  step(dtMs) {
    if (this.status !== 'fighting') return;

    this.simTimeMs += dtMs;
    this.stats.elapsedMs += dtMs;

    // Hero timers
    if (this.hero.blockCdMs > 0) {
      this.hero.blockCdMs = Math.max(0, this.hero.blockCdMs - dtMs);
    }
    if (this.hero.blockActiveMs > 0) {
      this.hero.blockActiveMs = Math.max(0, this.hero.blockActiveMs - dtMs);
    }
    if (this.hero.overdriveMs > 0) {
      this.hero.overdriveMs = Math.max(0, this.hero.overdriveMs - dtMs);
      if (this.hero.overdriveMs === 0) {
        this._emit('OVERDRIVE_END', {});
      }
    }
    if (this.hero.animTimerMs > 0) {
      this.hero.animTimerMs = Math.max(0, this.hero.animTimerMs - dtMs);
      if (this.hero.animTimerMs === 0) {
        this.hero.animState = 'idle';
      }
    }

    // Update enemies
    for (const enemy of this.enemies) {
      if (enemy.state === 'dead') continue;

      if (enemy.hitFlashMs > 0) {
        enemy.hitFlashMs = Math.max(0, enemy.hitFlashMs - dtMs);
      }

      if (enemy.state === 'stunned') {
        enemy.stunMs -= dtMs;
        if (enemy.stunMs <= 0) {
          enemy.stunMs = 0;
          enemy.state = 'idle';
          enemy.actionTimerMs = 550;
        }
        continue;
      }

      if (enemy.state === 'idle') {
        enemy.actionTimerMs -= dtMs;
        if (enemy.actionTimerMs <= 0) {
          this._startNextEnemyMove(enemy);
        }
        continue;
      }

      if (enemy.state === 'windup' && enemy.telegraph) {
        const tel = enemy.telegraph;
        const prevRem = tel.remainingMs;
        tel.remainingMs -= dtMs;

        // Emit one-shot flash when entering the 200ms Perfect Guard window
        if (!tel.flashed && tel.remainingMs <= this.timing.perfectGuardWindowMs && prevRem > this.timing.perfectGuardWindowMs) {
          tel.flashed = true;
          this._emit('TELEGRAPH_FLASH', {
            enemyId: enemy.id,
            telegraphType: tel.type,
            hitIndex: tel.hitIndex,
            totalHits: tel.totalHits,
          });
        }

        // Resolve impact once the late grace window expires
        if (tel.remainingMs <= -this.timing.lateGraceMs) {
          this._resolveEnemyHit(enemy);
        }
      }
    }
  }

  _startNextEnemyMove(enemy) {
    const tpl = ENEMY_TEMPLATES[enemy.templateId];
    const activePattern =
      enemy.phase === 2 && tpl.phase2Pattern ? tpl.phase2Pattern : tpl.pattern;
    const move = activePattern[enemy.patternIndex % activePattern.length];
    enemy.patternIndex++;
    this._startTelegraphHit(enemy, move, 1);
  }

  _startTelegraphHit(enemy, move, hitIndex) {
    const windupMs = hitIndex === 1 ? move.windupMs : (move.comboWindupMs || 540);
    enemy.state = 'windup';
    enemy.telegraph = {
      move,
      type: move.type,
      name: move.name,
      damage: move.damage,
      totalWindupMs: windupMs,
      remainingMs: windupMs,
      hitIndex,
      totalHits: move.hits,
      flashed: false,
    };

    this._emit('TELEGRAPH_START', {
      enemyId: enemy.id,
      telegraphType: move.type,
      moveName: move.name,
      windupMs,
      hitIndex,
      totalHits: move.hits,
    });
  }

  _resolveEnemyHit(enemy) {
    const tel = enemy.telegraph;
    if (!tel) return;

    const isGuardActive = this.hero.blockActiveMs > 0;
    const isRed = tel.type === 'red';
    const isOverdrive = this.hero.overdriveMs > 0;

    let finalDamage = tel.damage;
    let outcome = 'hit';

    if (isGuardActive && (!isRed || isOverdrive)) {
      finalDamage = Math.max(1, Math.round(tel.damage * (1 - BALANCE.normalBlockMitigation)));
      this.stats.normalBlocks++;
      this.stats.damageBlocked += tel.damage - finalDamage;
      this.stats.currentStreak = 0;
      if (!isOverdrive) {
        this.hero.spiral = Math.min(100, this.hero.spiral + BALANCE.normalBlockSpiralGain);
      }
      outcome = 'normal_block';
    } else {
      this.stats.hitsTaken++;
      this.stats.currentStreak = 0;
      outcome = isRed ? 'red_pierce' : 'hit';
      this.hero.animState = 'hurt';
      this.hero.animTimerMs = 260;
    }

    this.hero.hp = Math.max(0, this.hero.hp - finalDamage);

    // Advance combo or enter recovery
    const moveRef = tel.move;
    const nextHit = tel.hitIndex + 1;
    enemy.telegraph = null;

    if (nextHit <= tel.totalHits && this.hero.hp > 0) {
      this._startTelegraphHit(enemy, moveRef, nextHit);
    } else {
      enemy.state = 'idle';
      enemy.actionTimerMs = moveRef.recoveryMs;
    }

    if (outcome === 'normal_block') {
      this._emit('NORMAL_BLOCK', {
        enemyId: enemy.id,
        damageTaken: finalDamage,
        blocked: tel.damage - finalDamage,
        gx: this.hero.gx,
        gy: this.hero.gy,
      });
    } else {
      this._emit('HERO_HIT', {
        enemyId: enemy.id,
        damage: finalDamage,
        isRedPierce: outcome === 'red_pierce',
        gx: this.hero.gx,
        gy: this.hero.gy,
      });
    }

    if (this.hero.hp <= 0) {
      this.status = 'defeat';
      this._emit('DEFEAT', { stats: { ...this.stats }, floor: this.getEncounter().floor });
    }
  }

  _damageEnemy(enemy, amount, meta = {}) {
    if (enemy.state === 'dead' || amount <= 0) return;

    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlashMs = 140;
    this.stats.damageDealt += amount;

    this._emit('ENEMY_DAMAGED', {
      enemyId: enemy.id,
      amount,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      gx: enemy.gx,
      gy: enemy.gy,
      ...meta,
    });

    // Boss phase 2 transition at 55% HP
    if (enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.55) {
      enemy.phase = 2;
      enemy.patternIndex = 0;
      this._emit('BOSS_PHASE_2', { enemyId: enemy.id, name: enemy.name });
    }

    if (enemy.hp <= 0) {
      enemy.state = 'dead';
      enemy.telegraph = null;
      this._emit('ENEMY_DEFEATED', {
        enemyId: enemy.id,
        name: enemy.name,
        gx: enemy.gx,
        gy: enemy.gy,
      });
      this.getTarget(); // auto-retarget
    }
  }

  _checkFloorClear() {
    if (this.status !== 'fighting') return;
    const anyAlive = this.enemies.some((e) => e.state !== 'dead');
    if (anyAlive) return;

    const isLastFloor = this.floorIndex >= FLOOR_ENCOUNTERS.length - 1;
    if (isLastFloor) {
      this.status = 'victory';
      this._emit('VICTORY', { stats: { ...this.stats } });
    } else {
      this.status = 'floor_clear';
      this._emit('FLOOR_CLEAR', {
        floor: this.getEncounter().floor,
        nextFloor: FLOOR_ENCOUNTERS[this.floorIndex + 1].floor,
        stats: { ...this.stats },
      });
    }
  }
}
