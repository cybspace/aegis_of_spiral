/**
 * Headless Combat Engine for Aegis of the Spiral (Stage 2: Full Party, Synergies, Unison & Tutorial).
 * Zero DOM / Canvas / Window dependencies — 100% deterministic & testable.
 */

import { ENEMY_TEMPLATES, FLOOR_ENCOUNTERS } from '../data/encounters.js';
import { COMPANIONS, HERO_FORMATION, SKILL_BY_ID } from '../data/heroes.js';
import { createRng } from './rng.js';

export const DEFAULT_TIMING = Object.freeze({
  perfectGuardWindowMs: 200,
  lateGraceMs: 30,
  earlyGuardDurationMs: 520,
  blockMaxCdMs: 2200,
  overdriveBlockCdMs: 1100,
  overdriveDurationMs: 8000,
  unisonWindowMs: 500,
  perfectHitStopMs: 70,
  overdriveParryHitStopMs: 95,
});

export const BALANCE = Object.freeze({
  maxHp: 110,
  baseCounterDamage: 24,
  overdriveCounterMult: 1.85,
  redParryCounterMult: 2.2,
  splashRatio: 0.4,
  normalBlockMitigation: 0.7,
  perfectSpiralGain: 24,
  streakSpiralBonus: 3,
  normalBlockSpiralGain: 8,
  impulseCost: 50,
  impulseDamage: 42,
  impulseInterruptBonus: 26,
  impulseStunMs: 1600,
  impulseInterruptStunMs: 2400,
  overdriveCost: 100,
  overdrivePulseDamage: 20,
  overdrivePerfectExtendMs: 650,
  floorHealAmount: 30,

  // Companion skill & synergy numbers
  mineFuseMs: 3000,
  mineBaseDamage: 28,
  mineDetonateMult: 1.85,
  mineDetonateStunMs: 1800,
  harpoonDamage: 30,
  armorBreakMs: 6000,
  armorBreakBonusMult: 1.4,
  overheatDamageMult: 1.45,
  overheatCdMult: 1.2,
  prismDurationMs: 6000,
  frostSlowMs: 5000,
  frostTimeScale: 0.6,
  shadowStepDamage: 26,
  shadowStepUnisonMult: 2.0,
  shadowStepInterruptBonus: 20,
  shadowStepInterruptStunMs: 2200,
  bleedTickMs: 1500,
  bleedTickDamage: 3,
  bleedPassiveHitDamage: 8,
  maxBleedStacks: 10,
  harvestBaseDamage: 18,
  harvestPerStackDamage: 14,
  harvestUnisonBonusMult: 1.35,
  ishtarHealAmount: 10,
  purpleReflectDamage: 30,
  purplePrismSplitDamage: 36,
  allyStunDurationMs: 5000,
});

export class CombatEngine {
  /**
   * @param {{ seed?: string | number, timing?: Partial<typeof DEFAULT_TIMING>, unlockAllCompanions?: boolean }} [opts]
   */
  constructor(opts = {}) {
    this.seed = opts.seed ?? 'AEGIS-STAGE2';
    this.rng = createRng(this.seed);
    this.timing = { ...DEFAULT_TIMING, ...(opts.timing || {}) };
    this.unlockAllCompanions = Boolean(opts.unlockAllCompanions);

    /** @type {Array<(ev: any) => void>} */
    this.listeners = [];

    this.floorIndex = 0;
    this.status = 'ready'; // 'ready' | 'fighting' | 'floor_clear' | 'victory' | 'defeat'
    this.simTimeMs = 0;

    this.hero = {
      gx: HERO_FORMATION.shieldbearer.gx,
      gy: HERO_FORMATION.shieldbearer.gy,
      hp: BALANCE.maxHp,
      maxHp: BALANCE.maxHp,
      spiral: 0,
      blockCdMs: 0,
      blockActiveMs: 0,
      overdriveMs: 0,
      animState: 'idle',
      animTimerMs: 0,
    };

    /** @type {Record<string, any>} */
    this.companions = {};
    this._initCompanions();

    // Shared passive counters & field objects
    this.overheatCounter = 0; // 0..2; on 3rd cast -> Overheat triggers!
    this.ishtarParryCounter = 0; // 0..2; every 3rd Perfect Guard heals
    this.prism = { active: false, remainingMs: 0, gx: 2.2, gy: 1.9 };
    this.frostSlowMs = 0;
    /** @type {{ sourceId: string, partnerId: string, name: string, remainingMs: number } | null} */
    this.unisonWindow = null;

    /** @type {any[]} */
    this.enemies = [];
    this.targetId = null;

    this.stats = this._createEmptyStats();
    this.loadFloor(0, { fullReset: true });
  }

  _initCompanions() {
    for (const def of COMPANIONS) {
      this.companions[def.id] = {
        id: def.id,
        name: def.name,
        accent: def.accent,
        unlockFloor: def.unlockFloor,
        unlocked: this.unlockAllCompanions,
        gx: def.pos.gx,
        gy: def.pos.gy,
        stunMs: 0,
        castAnimMs: 0,
        skills: def.skills.map((s) => ({
          id: s.id,
          cdMs: 0,
          maxCdMs: s.cooldownMs,
        })),
      };
    }
  }

  _createEmptyStats() {
    return {
      perfectGuards: 0,
      normalBlocks: 0,
      hitsTaken: 0,
      interrupts: 0,
      synergies: 0,
      unisons: 0,
      overdrivesUsed: 0,
      impulsesUsed: 0,
      damageDealt: 0,
      damageBlocked: 0,
      currentStreak: 0,
      bestStreak: 0,
      elapsedMs: 0,
    };
  }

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
      this.overheatCounter = 0;
      this.ishtarParryCounter = 0;
    } else {
      this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + BALANCE.floorHealAmount);
    }

    this.hero.blockCdMs = 0;
    this.hero.blockActiveMs = 0;
    this.hero.animState = 'idle';
    this.hero.animTimerMs = 0;
    this.prism.active = false;
    this.prism.remainingMs = 0;
    this.frostSlowMs = 0;
    this.unisonWindow = null;

    for (const def of COMPANIONS) {
      const comp = this.companions[def.id];
      comp.unlocked = this.unlockAllCompanions || enc.floor >= def.unlockFloor;
      comp.stunMs = 0;
      comp.castAnimMs = 0;
      for (const sk of comp.skills) {
        sk.cdMs = 0;
        sk.maxCdMs = SKILL_BY_ID[sk.id].cooldownMs;
      }
    }

    this.enemies = enc.enemies.map((spawn, idx) => {
      const tpl = ENEMY_TEMPLATES[spawn.templateId];
      if (!tpl) throw new Error(`Unknown enemy template: ${spawn.templateId}`);
      return {
        id: `${tpl.id}_${clampedIdx}_${idx}`,
        templateId: tpl.id,
        name: tpl.name,
        visual: tpl.visual,
        sprite: tpl.sprite,
        spriteP2: tpl.spriteP2 || tpl.sprite,
        isBoss: Boolean(tpl.isBoss),
        radius: tpl.radius,
        gx: spawn.gx,
        gy: spawn.gy,
        hp: tpl.maxHp,
        maxHp: tpl.maxHp,
        phase: 1,
        patternIndex: 0,
        state: 'idle',
        actionTimerMs: tpl.initialDelayMs + (spawn.delayOffsetMs || 0),
        stunMs: 0,
        hitFlashMs: 0,
        telegraph: null,
        mine: null,
        armorBreakMs: 0,
        bleedStacks: 0,
        bleedTickMs: BALANCE.bleedTickMs,
        slowedMs: 0,
      };
    });

    this.targetId = this.enemies[0]?.id ?? null;
    this.status = 'ready';

    this._emit('FLOOR_LOADED', {
      floor: enc.floor,
      totalFloors: FLOOR_ENCOUNTERS.length,
      title: enc.title,
      hint: enc.hint,
      joinedCompanion: enc.joinedCompanion,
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

  getEnemyTimeScale() {
    return this.frostSlowMs > 0 ? BALANCE.frostTimeScale : 1.0;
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

  getSkillState(skillId) {
    const def = SKILL_BY_ID[skillId];
    if (!def) return null;
    const comp = this.companions[def.heroId];
    if (!comp) return null;
    const state = comp.skills.find((s) => s.id === skillId);
    return { def, comp, state };
  }

  isSkillReady(skillId) {
    if (this.status !== 'fighting') return false;
    const info = this.getSkillState(skillId);
    if (!info) return false;
    return info.comp.unlocked && info.comp.stunMs <= 0 && info.state.cdMs <= 0;
  }

  isSkillUnisonHighlighted(skillId) {
    return Boolean(
      this.unisonWindow &&
        this.unisonWindow.partnerId === skillId &&
        this.isSkillReady(skillId),
    );
  }

  isAnyAttackInPerfectWindow() {
    return this.enemies.some(
      (e) =>
        e.state === 'windup' &&
        e.telegraph &&
        e.telegraph.remainingMs <= this.timing.perfectGuardWindowMs &&
        e.telegraph.remainingMs >= -this.timing.lateGraceMs &&
        (e.telegraph.type !== 'red' || this.hero.overdriveMs > 0),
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

  getDebuffCount(enemy) {
    let count = enemy.bleedStacks;
    if (enemy.armorBreakMs > 0) count += 1;
    if (enemy.mine) count += 1;
    if (enemy.slowedMs > 0) count += 1;
    return count;
  }

  _consumeOverheatIfReady() {
    if (!this.companions.kira?.unlocked) {
      return { active: false, dmgMult: 1, cdMult: 1 };
    }
    this.overheatCounter++;
    if (this.overheatCounter >= 3) {
      this.overheatCounter = 0;
      return {
        active: true,
        dmgMult: BALANCE.overheatDamageMult,
        cdMult: BALANCE.overheatCdMult,
      };
    }
    return { active: false, dmgMult: 1, cdMult: 1 };
  }

  _triggerIshtarHeal(reason) {
    const elias = this.companions.elias;
    if (!elias || !elias.unlocked) return;
    const healed = Math.min(BALANCE.ishtarHealAmount, this.hero.maxHp - this.hero.hp);
    this.hero.hp += healed;
    let cleansed = null;
    for (const c of Object.values(this.companions)) {
      if (c.stunMs > 0) {
        c.stunMs = 0;
        cleansed = c.name;
      }
    }
    elias.castAnimMs = 300;
    this._emit('ISHTAR_LIGHT', { healed, cleansed, reason, gx: elias.gx, gy: elias.gy });
  }

  pressBlock() {
    if (this.status !== 'fighting') return { outcome: 'ignored' };

    if (this.hero.blockCdMs > 0) {
      this._emit('BLOCK_ON_CD', { remainingMs: this.hero.blockCdMs });
      return { outcome: 'cooldown' };
    }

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

      if (tel.type === 'red' && this.hero.overdriveMs <= 0) {
        this._enterEarlyBlock();
        this._emit('RED_UNBLOCKABLE_WARN', { enemyId: attacker.id });
        return { outcome: 'red_unblockable' };
      }

      return this._executePerfectGuard(attacker);
    }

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
    const isPurpleReflect = tel.type === 'purple';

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

    const shouldChain = !isRedParry && !isPurpleReflect && tel.hitIndex < tel.totalHits;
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

    let mainDamage = 0;
    let prismSplit = false;
    if (isPurpleReflect) {
      if (this.prism.active) {
        prismSplit = true;
        this.prism.active = false;
        this.prism.remainingMs = 0;
        this.stats.synergies++;
        mainDamage = BALANCE.purplePrismSplitDamage;
        for (const e of this.enemies) {
          if (e.state !== 'dead') {
            this._damageEnemy(e, mainDamage, { isCounter: true, isPrismSplit: true });
          }
        }
        this._emit('SYNERGY_PRISM_SPLIT', {
          source: 'purple_reflect',
          damage: mainDamage,
          gx: this.prism.gx,
          gy: this.prism.gy,
        });
      } else {
        mainDamage = BALANCE.purpleReflectDamage;
        this._damageEnemy(attacker, mainDamage, { isCounter: true });
      }
    } else {
      const mult = isRedParry
        ? BALANCE.redParryCounterMult
        : isOverdrive
          ? BALANCE.overdriveCounterMult
          : 1;
      mainDamage = Math.round(BALANCE.baseCounterDamage * mult);
      const splashDamage = Math.round(mainDamage * BALANCE.splashRatio);
      this._damageEnemy(attacker, mainDamage, { isCounter: true });
      for (const other of this.enemies) {
        if (other.id !== attacker.id && other.state !== 'dead') {
          this._damageEnemy(other, splashDamage, { isSplash: true });
        }
      }
    }

    // SYNERGY 1: Primer + Detonator — shockwave detonates any Kira Spiral Mines!
    let detonatedMines = 0;
    for (const enemy of this.enemies) {
      if (enemy.state !== 'dead' && enemy.mine) {
        this._detonateMine(enemy, true);
        detonatedMines++;
      }
    }

    // PASSIVE (Ren — Ragged Rhythm): bonus bleed strike on target!
    const ren = this.companions.ren;
    if (ren && ren.unlocked && ren.stunMs <= 0) {
      const target = this.getTarget();
      if (target) {
        ren.castAnimMs = 220;
        target.bleedStacks = Math.min(BALANCE.maxBleedStacks, target.bleedStacks + 1);
        this._damageEnemy(target, BALANCE.bleedPassiveHitDamage, { isPassive: true });
        this._emit('REN_PASSIVE_STRIKE', { enemyId: target.id, bleedStacks: target.bleedStacks });
      }
    }

    // PASSIVE (Elias — Ishtar Light): every 3 Perfect Guards heals & cleanses!
    if (this.companions.elias?.unlocked) {
      this.ishtarParryCounter++;
      if (this.ishtarParryCounter >= 3) {
        this.ishtarParryCounter = 0;
        this._triggerIshtarHeal('parry_3');
      }
    }

    // Open UNISON window (Block -> Shadow Step) if Ren is ready!
    if (this.isSkillReady('shadow_step')) {
      this.unisonWindow = {
        sourceId: 'block',
        partnerId: 'shadow_step',
        name: 'Спиральный трамплин',
        remainingMs: this.timing.unisonWindowMs,
      };
      this._emit('UNISON_WINDOW_OPEN', { ...this.unisonWindow });
    }

    const hitStopMs =
      isRedParry || detonatedMines > 0 || prismSplit
        ? this.timing.overdriveParryHitStopMs
        : this.timing.perfectHitStopMs;

    this._emit('PERFECT_GUARD', {
      enemyId: attacker.id,
      damage: mainDamage,
      streak: this.stats.currentStreak,
      isOverdrive,
      isRedParry,
      isPurpleReflect,
      prismSplit,
      detonatedMines,
      hitStopMs,
      gx: this.hero.gx,
      gy: this.hero.gy,
    });

    this._checkFloorClear();
    return {
      outcome: 'perfect_guard',
      damage: mainDamage,
      isRedParry,
      isPurpleReflect,
      prismSplit,
      detonatedMines,
    };
  }

  _detonateMine(hostEnemy, isSuperDetonation) {
    const mine = hostEnemy.mine;
    if (!mine) return;
    hostEnemy.mine = null;

    const dmg = Math.round(
      mine.damage * (isSuperDetonation ? BALANCE.mineDetonateMult : 1),
    );

    if (isSuperDetonation) {
      this.stats.synergies++;
      for (const e of this.enemies) {
        if (e.state === 'dead') continue;
        if (e.state === 'windup' && e.telegraph?.type === 'red') {
          this.stats.interrupts++;
        }
        e.telegraph = null;
        e.state = 'stunned';
        e.stunMs = Math.max(e.stunMs, BALANCE.mineDetonateStunMs);
        this._damageEnemy(e, dmg, { isSynergy: true });
      }
      this._emit('SYNERGY_MINE_DETONATE', {
        damage: dmg,
        gx: hostEnemy.gx,
        gy: hostEnemy.gy,
      });
    } else {
      this._damageEnemy(hostEnemy, dmg, { isMine: true });
      this._emit('MINE_EXPLODE', {
        enemyId: hostEnemy.id,
        damage: dmg,
        gx: hostEnemy.gx,
        gy: hostEnemy.gy,
      });
    }
  }

  castCompanionSkill(skillId) {
    if (!this.isSkillReady(skillId)) return { outcome: 'not_ready' };

    const info = this.getSkillState(skillId);
    const { def, comp, state } = info;
    const target = this.getTarget();
    if (!target) return { outcome: 'no_target' };

    const overheat = this._consumeOverheatIfReady();
    comp.castAnimMs = 340;
    state.maxCdMs = Math.round(def.cooldownMs * overheat.cdMult);
    state.cdMs = state.maxCdMs;

    const result = { outcome: 'cast', skillId, overheated: overheat.active, unison: false };

    if (skillId === 'spiral_mine') {
      target.mine = {
        remainingMs: BALANCE.mineFuseMs,
        damage: Math.round(BALANCE.mineBaseDamage * overheat.dmgMult),
        boosted: overheat.active,
      };
      this._emit('SKILL_CAST', {
        skillId,
        heroId: comp.id,
        enemyId: target.id,
        overheated: overheat.active,
        gx: target.gx,
        gy: target.gy,
      });
    } else if (skillId === 'harpoon_drill') {
      const dmg = Math.round(BALANCE.harpoonDamage * overheat.dmgMult);
      const prismSplit = this.prism.active;
      if (prismSplit) {
        this.prism.active = false;
        this.prism.remainingMs = 0;
        this.stats.synergies++;
        for (const e of this.enemies) {
          if (e.state === 'dead') continue;
          e.armorBreakMs = BALANCE.armorBreakMs;
          this._damageEnemy(e, dmg, { isSynergy: true });
        }
        this._emit('SYNERGY_PRISM_SPLIT', {
          source: 'harpoon_drill',
          damage: dmg,
          gx: this.prism.gx,
          gy: this.prism.gy,
        });
      } else {
        target.armorBreakMs = BALANCE.armorBreakMs;
        this._damageEnemy(target, dmg, { isSkill: true });
        this._emit('SKILL_CAST', {
          skillId,
          heroId: comp.id,
          enemyId: target.id,
          overheated: overheat.active,
          gx: target.gx,
          gy: target.gy,
        });
      }
      result.prismSplit = prismSplit;

      if (this.isSkillReady('harvest')) {
        this.unisonWindow = {
          sourceId: 'harpoon_drill',
          partnerId: 'harvest',
          name: 'Вскрытие брони',
          remainingMs: this.timing.unisonWindowMs,
        };
        this._emit('UNISON_WINDOW_OPEN', { ...this.unisonWindow });
      }
    } else if (skillId === 'shadow_step') {
      const isUnison =
        this.unisonWindow && this.unisonWindow.partnerId === 'shadow_step';
      if (isUnison) {
        this.unisonWindow = null;
        this.stats.unisons++;
        this.stats.synergies++;
        state.cdMs = Math.round(state.cdMs * 0.7);
      }

      const wasRed = target.state === 'windup' && target.telegraph?.type === 'red';
      if (wasRed) {
        target.telegraph = null;
        target.state = 'stunned';
        target.stunMs = BALANCE.shadowStepInterruptStunMs;
        this.stats.interrupts++;
      }

      const base = BALANCE.shadowStepDamage + (wasRed ? BALANCE.shadowStepInterruptBonus : 0);
      const dmg = Math.round(base * overheat.dmgMult * (isUnison ? BALANCE.shadowStepUnisonMult : 1));
      const addedBleed = isUnison ? 3 : 2;
      target.bleedStacks = Math.min(BALANCE.maxBleedStacks, target.bleedStacks + addedBleed);
      this._damageEnemy(target, dmg, { isSkill: true, isUnison });

      result.unison = Boolean(isUnison);
      result.interruptedRed = wasRed;
      result.damage = dmg;

      if (isUnison) {
        this._triggerIshtarHeal('unison');
        this._emit('UNISON_TRIGGERED', {
          name: 'Спиральный трамплин',
          damage: dmg,
          gx: target.gx,
          gy: target.gy,
          hitStopMs: 90,
        });
      } else {
        this._emit('SKILL_CAST', {
          skillId,
          heroId: comp.id,
          enemyId: target.id,
          interruptedRed: wasRed,
          overheated: overheat.active,
          gx: target.gx,
          gy: target.gy,
          hitStopMs: wasRed ? 80 : 0,
        });
      }
    } else if (skillId === 'harvest') {
      const isUnison = this.unisonWindow && this.unisonWindow.partnerId === 'harvest';
      if (isUnison) {
        this.unisonWindow = null;
        this.stats.unisons++;
        this.stats.synergies++;
      }

      const stacks = this.getDebuffCount(target);
      const rawDmg = BALANCE.harvestBaseDamage + stacks * BALANCE.harvestPerStackDamage;
      const dmg = Math.round(
        rawDmg * overheat.dmgMult * (isUnison ? BALANCE.harvestUnisonBonusMult : 1),
      );

      target.bleedStacks = 0;
      target.mine = null;
      target.slowedMs = 0;
      if (isUnison) {
        target.armorBreakMs = BALANCE.armorBreakMs;
      } else {
        target.armorBreakMs = 0;
      }

      this._damageEnemy(target, dmg, { isSkill: true, isUnison });
      result.unison = Boolean(isUnison);
      result.stacksConsumed = stacks;
      result.damage = dmg;

      if (isUnison) {
        this._triggerIshtarHeal('unison');
        this._emit('UNISON_TRIGGERED', {
          name: 'Вскрытие брони',
          damage: dmg,
          stacks,
          gx: target.gx,
          gy: target.gy,
          hitStopMs: 90,
        });
      } else {
        this._emit('SKILL_CAST', {
          skillId,
          heroId: comp.id,
          enemyId: target.id,
          stacks,
          damage: dmg,
          overheated: overheat.active,
          gx: target.gx,
          gy: target.gy,
        });
      }
    } else if (skillId === 'crystal_prism') {
      this.prism.active = true;
      this.prism.remainingMs = BALANCE.prismDurationMs;
      this._emit('PRISM_PLACED', {
        gx: this.prism.gx,
        gy: this.prism.gy,
        durationMs: BALANCE.prismDurationMs,
      });
    } else if (skillId === 'frost_chains') {
      this.frostSlowMs = BALANCE.frostSlowMs;
      for (const e of this.enemies) {
        if (e.state !== 'dead') {
          e.slowedMs = BALANCE.frostSlowMs;
        }
      }
      this._emit('FROST_CHAINS', { durationMs: BALANCE.frostSlowMs });
    }

    this._checkFloorClear();
    return result;
  }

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

  step(dtMs) {
    if (this.status !== 'fighting') return;

    this.simTimeMs += dtMs;
    this.stats.elapsedMs += dtMs;

    if (this.hero.blockCdMs > 0) this.hero.blockCdMs = Math.max(0, this.hero.blockCdMs - dtMs);
    if (this.hero.blockActiveMs > 0) {
      this.hero.blockActiveMs = Math.max(0, this.hero.blockActiveMs - dtMs);
    }
    if (this.hero.overdriveMs > 0) {
      this.hero.overdriveMs = Math.max(0, this.hero.overdriveMs - dtMs);
      if (this.hero.overdriveMs === 0) this._emit('OVERDRIVE_END', {});
    }
    if (this.hero.animTimerMs > 0) {
      this.hero.animTimerMs = Math.max(0, this.hero.animTimerMs - dtMs);
      if (this.hero.animTimerMs === 0) this.hero.animState = 'idle';
    }
    if (this.prism.active) {
      this.prism.remainingMs = Math.max(0, this.prism.remainingMs - dtMs);
      if (this.prism.remainingMs === 0) this.prism.active = false;
    }
    if (this.frostSlowMs > 0) {
      this.frostSlowMs = Math.max(0, this.frostSlowMs - dtMs);
    }
    if (this.unisonWindow) {
      this.unisonWindow.remainingMs -= dtMs;
      if (this.unisonWindow.remainingMs <= 0) {
        this.unisonWindow = null;
      }
    }

    for (const comp of Object.values(this.companions)) {
      if (!comp.unlocked) continue;
      if (comp.stunMs > 0) comp.stunMs = Math.max(0, comp.stunMs - dtMs);
      if (comp.castAnimMs > 0) comp.castAnimMs = Math.max(0, comp.castAnimMs - dtMs);
      for (const sk of comp.skills) {
        if (sk.cdMs > 0) sk.cdMs = Math.max(0, sk.cdMs - dtMs);
      }
    }

    const enemyDt = dtMs * this.getEnemyTimeScale();

    for (const enemy of this.enemies) {
      if (enemy.state === 'dead') continue;

      if (enemy.hitFlashMs > 0) enemy.hitFlashMs = Math.max(0, enemy.hitFlashMs - dtMs);
      if (enemy.armorBreakMs > 0) enemy.armorBreakMs = Math.max(0, enemy.armorBreakMs - dtMs);
      if (enemy.slowedMs > 0) enemy.slowedMs = Math.max(0, enemy.slowedMs - dtMs);

      if (enemy.mine) {
        enemy.mine.remainingMs -= dtMs;
        if (enemy.mine.remainingMs <= 0) {
          this._detonateMine(enemy, false);
          if (enemy.state === 'dead') continue;
        }
      }

      if (enemy.bleedStacks > 0) {
        enemy.bleedTickMs -= dtMs;
        if (enemy.bleedTickMs <= 0) {
          enemy.bleedTickMs = BALANCE.bleedTickMs;
          this._damageEnemy(enemy, enemy.bleedStacks * BALANCE.bleedTickDamage, { isBleed: true });
          if (enemy.state === 'dead') continue;
        }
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
        enemy.actionTimerMs -= enemyDt;
        if (enemy.actionTimerMs <= 0) {
          this._startNextEnemyMove(enemy);
        }
        continue;
      }

      if (enemy.state === 'windup' && enemy.telegraph) {
        const tel = enemy.telegraph;
        const prevRem = tel.remainingMs;
        tel.remainingMs -= enemyDt;

        if (
          !tel.flashed &&
          tel.remainingMs <= this.timing.perfectGuardWindowMs &&
          prevRem > this.timing.perfectGuardWindowMs
        ) {
          tel.flashed = true;
          this._emit('TELEGRAPH_FLASH', {
            enemyId: enemy.id,
            telegraphType: tel.type,
            hitIndex: tel.hitIndex,
            totalHits: tel.totalHits,
          });
        }

        if (tel.remainingMs <= -this.timing.lateGraceMs) {
          this._resolveEnemyHit(enemy);
        }
      }
    }

    this._checkFloorClear();
  }

  _pickPurpleTargetCompanion() {
    const active = Object.values(this.companions).filter((c) => c.unlocked && c.stunMs <= 0);
    if (active.length === 0) return null;
    const idx = Math.floor(this.rng() * active.length);
    return active[idx];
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
    const targetAlly = move.type === 'purple' ? this._pickPurpleTargetCompanion() : null;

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
      targetAllyId: targetAlly?.id ?? null,
    };

    this._emit('TELEGRAPH_START', {
      enemyId: enemy.id,
      telegraphType: move.type,
      moveName: move.name,
      windupMs,
      hitIndex,
      totalHits: move.hits,
      targetAllyId: targetAlly?.id ?? null,
    });
  }

  _resolveEnemyHit(enemy) {
    const tel = enemy.telegraph;
    if (!tel) return;

    const isGuardActive = this.hero.blockActiveMs > 0;
    const isRed = tel.type === 'red';
    const isPurple = tel.type === 'purple';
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
      outcome = isRed ? 'red_pierce' : isPurple ? 'purple_hit' : 'hit';
      this.hero.animState = 'hurt';
      this.hero.animTimerMs = 260;

      if (isPurple && tel.targetAllyId && this.companions[tel.targetAllyId]) {
        const ally = this.companions[tel.targetAllyId];
        ally.stunMs = BALANCE.allyStunDurationMs;
        this._emit('ALLY_STUNNED', {
          heroId: ally.id,
          name: ally.name,
          durationMs: BALANCE.allyStunDurationMs,
          gx: ally.gx,
          gy: ally.gy,
        });
      }
    }

    this.hero.hp = Math.max(0, this.hero.hp - finalDamage);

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
        isPurpleHit: outcome === 'purple_hit',
        gx: this.hero.gx,
        gy: this.hero.gy,
      });
    }

    if (this.hero.hp <= 0) {
      this.status = 'defeat';
      this._emit('DEFEAT', { stats: { ...this.stats }, floor: this.getEncounter().floor });
    }
  }

  _damageEnemy(enemy, rawAmount, meta = {}) {
    if (enemy.state === 'dead' || rawAmount <= 0) return;

    const amount =
      enemy.armorBreakMs > 0
        ? Math.round(rawAmount * BALANCE.armorBreakBonusMult)
        : rawAmount;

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

    if (enemy.isBoss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.55) {
      enemy.phase = 2;
      enemy.patternIndex = 0;
      this._emit('BOSS_PHASE_2', { enemyId: enemy.id, name: enemy.name });
    }

    if (enemy.hp <= 0) {
      enemy.state = 'dead';
      enemy.telegraph = null;
      enemy.mine = null;
      this._emit('ENEMY_DEFEATED', {
        enemyId: enemy.id,
        name: enemy.name,
        gx: enemy.gx,
        gy: enemy.gy,
      });
      this.getTarget();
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
