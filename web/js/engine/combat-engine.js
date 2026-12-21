/**
 * Headless Combat Engine for Aegis of the Spiral (30-Floor Campaign Edition).
 * - Dynamic branching forks (Floors 12, 17, 23) with difficulty scaling & solo perks
 * - Campfire Passive Upgrades every 10 floors (Shieldbearer 3rd skill Heal/Dmg,
 *   Archer Lira Bomb Wave Heal/Dmg, Ren & Elias passives)
 * - Full run serialization for mid-run autosave & resume between floors!
 */

import { ENEMY_TEMPLATES, FLOOR_ENCOUNTERS } from '../data/encounters.js';
import { COMPANIONS, COMPANION_BY_ID, HERO_FORMATION } from '../data/heroes.js';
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
  floorHealAmount: 24,
  campfireHealAmount: 55,

  // Campfire passive numbers
  overdriveHealActivation: 26,
  overdriveHealPerParry: 5,
  overdriveDmgPulseMult: 2.5,
  overdriveDmgCounterBonus: 1.4,
  liraMineHealBase: 15,
  liraMineHealSuper: 24,
  liraMineDmgBonus: 1.6,
  renStepHeal: 16,
  renStepDmgBonus: 1.45,
  eliasPrismBonusMs: 9000,
  eliasFrostHealBonus: 18,

  // Companion Charge (Tier 1 -> Tier 2 evolution)
  chargePerPerfectGuard: 35,
  chargePerBasicSkill: 30,
  chargePerNormalBlock: 12,
  chargePenaltyOnHit: 30,
  unisonChargeRefund: 50,

  // Skill numbers
  arrowBasicDamage: 20,
  armorBreakMs: 5500,
  armorBreakBonusMult: 1.4,
  mineFuseMs: 3000,
  mineBaseDamage: 34,
  mineDetonateMult: 1.85,
  mineDetonateStunMs: 1850,
  overheatDamageMult: 1.45,

  bleedSlashDamage: 18,
  bleedTickMs: 1500,
  bleedTickDamage: 3,
  bleedPassiveHitDamage: 8,
  maxBleedStacks: 10,
  shadowStepBaseDamage: 28,
  shadowStepPerStackDamage: 12,
  shadowStepInterruptBonus: 22,
  shadowStepInterruptStunMs: 2300,
  shadowStepUnisonMult: 1.8,

  prismDurationMs: 6000,
  frostSlowMs: 5500,
  frostTimeScale: 0.6,
  frostHealAmount: 10,
  ishtarHealAmount: 10,

  purpleReflectDamage: 30,
  purplePrismSplitDamage: 38,
  allyStunDurationMs: 5000,
});

export class CombatEngine {
  /**
   * @param {{ seed?: string | number, timing?: Partial<typeof DEFAULT_TIMING>, unlockAllCompanions?: boolean }} [opts]
   */
  constructor(opts = {}) {
    this.seed = opts.seed ?? 'AEGIS-TOWER30';
    this.rng = createRng(this.seed);
    this.timing = { ...DEFAULT_TIMING, ...(opts.timing || {}) };
    this.unlockAllCompanions = Boolean(opts.unlockAllCompanions);

    /** @type {Array<(ev: any) => void>} */
    this.listeners = [];

    this.floorIndex = 0;
    this.status = 'ready';
    this.simTimeMs = 0;

    /** @type {Set<string>} */
    this.recruitedIds = new Set(this.unlockAllCompanions ? COMPANIONS.map((c) => c.id) : []);
    /** @type {Set<string>} */
    this.ownedPassives = new Set();
    /** @type {Set<number>} */
    this.solvedCampfires = new Set();
    /** @type {any} */
    this.lastCampfireCheckpoint = null;

    this.runModifiers = {
      bonusMaxHp: 0,
      counterDmgMult: 1.0,
      spiralGainMult: 1.0,
    };
    this.currentDifficulty = { hpMult: 1.0, dmgMult: 1.0 };
    /** @type {Record<number, 'left' | 'right'>} */
    this.branchHistory = {};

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

    this.overheatCounter = 0;
    this.ishtarParryCounter = 0;
    this.prism = { active: false, remainingMs: 0, maxMs: BALANCE.prismDurationMs, gx: 2.25, gy: 1.9 };
    this.frostSlowMs = 0;
    /** @type {{ sourceId: string, partnerHeroId: string, name: string, remainingMs: number } | null} */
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
        charge: 0,
        cdMs: 0,
        maxCdMs: def.basicSkill.cooldownMs,
        chargeDropFlashMs: 0,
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
    for (const fn of this.listeners) fn(ev);
  }

  recruitCompanion(heroId) {
    if (!this.companions[heroId]) return false;
    this.recruitedIds.add(heroId);
    this.companions[heroId].unlocked = true;
    return true;
  }

  hasPassive(passiveId) {
    return this.ownedPassives.has(passiveId);
  }

  markCampfireSolved(floor) {
    if (typeof floor === 'number') {
      this.solvedCampfires.add(floor);
    }
  }

  isCampfireSolved(floor) {
    return this.solvedCampfires.has(floor);
  }

  saveCampfireCheckpoint(campfireFloor, nextFloorIndex) {
    this.lastCampfireCheckpoint = {
      campfireFloor,
      nextFloorIndex,
      recruitedIds: [...this.recruitedIds],
      ownedPassives: [...this.ownedPassives],
      solvedCampfires: [...this.solvedCampfires],
      runModifiers: { ...this.runModifiers },
      branchHistory: { ...this.branchHistory },
      stats: { ...this.stats },
    };
    return this.lastCampfireCheckpoint;
  }

  getLastCampfireFloor() {
    return this.lastCampfireCheckpoint?.campfireFloor ?? null;
  }

  /**
   * Restore state after death to the last reached campfire checkpoint (e.g. Floor 10 or 20),
   * or back to Floor 1 if no campfire has been reached yet.
   */
  restoreLastCampfireCheckpoint() {
    const cp = this.lastCampfireCheckpoint;
    if (!cp) {
      this.loadFloor(0, { fullReset: true });
      return {
        restoredToCampfire: false,
        campfireFloor: null,
        nextFloorIndex: 0,
        nextFloor: 1,
      };
    }

    this.recruitedIds = new Set(cp.recruitedIds);
    this.ownedPassives = new Set(cp.ownedPassives);
    this.solvedCampfires = new Set(cp.solvedCampfires);
    this.runModifiers = { ...cp.runModifiers };
    this.branchHistory = { ...cp.branchHistory };
    this.stats = { ...this._createEmptyStats(), ...(cp.stats || {}) };

    this.loadFloor(cp.nextFloorIndex, { fullReset: false, skipHeal: true });
    this.hero.maxHp = BALANCE.maxHp + this.runModifiers.bonusMaxHp;
    this.hero.hp = this.hero.maxHp;
    this.hero.spiral = 0;
    this.hero.overdriveMs = 0;
    for (const comp of Object.values(this.companions)) {
      comp.charge = 0;
    }

    return {
      restoredToCampfire: true,
      campfireFloor: cp.campfireFloor,
      nextFloorIndex: cp.nextFloorIndex,
      nextFloor: FLOOR_ENCOUNTERS[cp.nextFloorIndex]?.floor || cp.nextFloorIndex + 1,
    };
  }

  applyCampfirePassive(passiveId) {
    if (passiveId) {
      this.ownedPassives.add(passiveId);
    }
    this.hero.maxHp = BALANCE.maxHp + this.runModifiers.bonusMaxHp;
    this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + BALANCE.campfireHealAmount);
    this._emit('PASSIVE_LEARNED', { passiveId, hp: this.hero.hp, maxHp: this.hero.maxHp });
  }

  /**
   * Apply a branching story fork choice before entering the next floor.
   * @param {number} nextFloorIndex
   * @param {any} choice
   */
  applyForkChoice(nextFloorIndex, choice) {
    const floorNum = FLOOR_ENCOUNTERS[nextFloorIndex]?.floor || nextFloorIndex + 1;
    if (choice.branch) {
      this.branchHistory[floorNum] = choice.branch;
    }

    if (choice.recruitImmediate) {
      this.recruitCompanion(choice.recruitImmediate);
    }

    if (choice.perk) {
      if (choice.perk.bonusMaxHp) {
        this.runModifiers.bonusMaxHp += choice.perk.bonusMaxHp;
        this.hero.maxHp = BALANCE.maxHp + this.runModifiers.bonusMaxHp;
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + choice.perk.bonusMaxHp);
      }
      if (choice.perk.counterDmgMult) {
        this.runModifiers.counterDmgMult *= choice.perk.counterDmgMult;
      }
      if (choice.perk.spiralGainMult) {
        this.runModifiers.spiralGainMult *= choice.perk.spiralGainMult;
      }
      if (choice.perk.healNow) {
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + choice.perk.healNow);
      }
      if (typeof choice.perk.startSpiral === 'number') {
        this.hero.spiral = Math.max(this.hero.spiral, choice.perk.startSpiral);
      }
    }

    this.loadFloor(nextFloorIndex, {
      fullReset: false,
      difficulty: choice.difficulty || { hpMult: 1.0, dmgMult: 1.0 },
    });
  }

  /**
   * Export compact mid-run snapshot for localStorage persistence between floors.
   * @param {number} [nextFloorIdx]
   * @param {{ pendingCampfireFloor?: number | null, isCampfireRespawn?: boolean }} [extra]
   */
  exportRunState(nextFloorIdx = this.floorIndex, extra = {}) {
    return {
      seed: this.seed,
      floorIndex: nextFloorIdx,
      hp: this.hero.hp,
      maxHp: this.hero.maxHp,
      spiral: this.hero.spiral,
      recruitedIds: [...this.recruitedIds],
      ownedPassives: [...this.ownedPassives],
      solvedCampfires: [...this.solvedCampfires],
      lastCampfireCheckpoint: this.lastCampfireCheckpoint
        ? {
            ...this.lastCampfireCheckpoint,
            recruitedIds: [...this.lastCampfireCheckpoint.recruitedIds],
            ownedPassives: [...this.lastCampfireCheckpoint.ownedPassives],
            solvedCampfires: [...this.lastCampfireCheckpoint.solvedCampfires],
            runModifiers: { ...this.lastCampfireCheckpoint.runModifiers },
            branchHistory: { ...this.lastCampfireCheckpoint.branchHistory },
            stats: { ...this.lastCampfireCheckpoint.stats },
          }
        : null,
      pendingCampfireFloor: extra.pendingCampfireFloor ?? null,
      isCampfireRespawn: Boolean(extra.isCampfireRespawn),
      runModifiers: { ...this.runModifiers },
      branchHistory: { ...this.branchHistory },
      stats: { ...this.stats },
    };
  }

  /**
   * Restore a saved mid-run state at the start of its saved floor.
   */
  importRunState(saved) {
    if (!saved || typeof saved.floorIndex !== 'number') return false;
    this.seed = saved.seed || this.seed;
    this.rng = createRng(this.seed);
    this.recruitedIds = new Set(Array.isArray(saved.recruitedIds) ? saved.recruitedIds : []);
    this.ownedPassives = new Set(Array.isArray(saved.ownedPassives) ? saved.ownedPassives : []);
    this.solvedCampfires = new Set(
      Array.isArray(saved.solvedCampfires) ? saved.solvedCampfires : [],
    );
    this.lastCampfireCheckpoint = saved.lastCampfireCheckpoint
      ? {
          ...saved.lastCampfireCheckpoint,
          recruitedIds: [...(saved.lastCampfireCheckpoint.recruitedIds || [])],
          ownedPassives: [...(saved.lastCampfireCheckpoint.ownedPassives || [])],
          solvedCampfires: [...(saved.lastCampfireCheckpoint.solvedCampfires || [])],
          runModifiers: {
            bonusMaxHp: saved.lastCampfireCheckpoint.runModifiers?.bonusMaxHp || 0,
            counterDmgMult: saved.lastCampfireCheckpoint.runModifiers?.counterDmgMult || 1.0,
            spiralGainMult: saved.lastCampfireCheckpoint.runModifiers?.spiralGainMult || 1.0,
          },
          branchHistory: { ...(saved.lastCampfireCheckpoint.branchHistory || {}) },
          stats: { ...this._createEmptyStats(), ...(saved.lastCampfireCheckpoint.stats || {}) },
        }
      : saved.lastCampfireCheckpoint === undefined && saved.floorIndex >= 10
        ? {
            campfireFloor: saved.floorIndex >= 20 ? 20 : 10,
            nextFloorIndex: saved.floorIndex >= 20 ? 20 : 10,
            recruitedIds: [...this.recruitedIds],
            ownedPassives: [...this.ownedPassives],
            solvedCampfires: saved.floorIndex >= 20 ? [10, 20] : [10],
            runModifiers: {
              bonusMaxHp: saved.runModifiers?.bonusMaxHp || 0,
              counterDmgMult: saved.runModifiers?.counterDmgMult || 1.0,
              spiralGainMult: saved.runModifiers?.spiralGainMult || 1.0,
            },
            branchHistory: { ...(saved.branchHistory || {}) },
            stats: { ...this._createEmptyStats(), ...(saved.stats || {}) },
          }
        : null;
    this.runModifiers = {
      bonusMaxHp: saved.runModifiers?.bonusMaxHp || 0,
      counterDmgMult: saved.runModifiers?.counterDmgMult || 1.0,
      spiralGainMult: saved.runModifiers?.spiralGainMult || 1.0,
    };
    this.branchHistory = { ...(saved.branchHistory || {}) };
    this.stats = { ...this._createEmptyStats(), ...(saved.stats || {}) };

    this.loadFloor(saved.floorIndex, { fullReset: false, skipHeal: true });
    this.hero.maxHp = BALANCE.maxHp + this.runModifiers.bonusMaxHp;
    this.hero.hp = Math.max(1, Math.min(this.hero.maxHp, saved.hp ?? this.hero.maxHp));
    this.hero.spiral = Math.max(0, Math.min(100, saved.spiral ?? 0));
    return true;
  }

  loadFloor(floorIdx, opts = {}) {
    const clampedIdx = Math.max(0, Math.min(floorIdx, FLOOR_ENCOUNTERS.length - 1));
    this.floorIndex = clampedIdx;
    const enc = FLOOR_ENCOUNTERS[clampedIdx];
    this.currentDifficulty = opts.difficulty || { hpMult: 1.0, dmgMult: 1.0 };

    if (opts.fullReset) {
      this.simTimeMs = 0;
      this.stats = this._createEmptyStats();
      this.runModifiers = { bonusMaxHp: 0, counterDmgMult: 1.0, spiralGainMult: 1.0 };
      this.branchHistory = {};
      this.ownedPassives = new Set();
      this.solvedCampfires = new Set();
      this.lastCampfireCheckpoint = null;
      this.recruitedIds = new Set(this.unlockAllCompanions ? COMPANIONS.map((c) => c.id) : []);
      this.hero.maxHp = BALANCE.maxHp;
      this.hero.hp = BALANCE.maxHp;
      this.hero.spiral = 0;
      this.hero.overdriveMs = 0;
      this.overheatCounter = 0;
      this.ishtarParryCounter = 0;
    } else {
      this.hero.maxHp = BALANCE.maxHp + this.runModifiers.bonusMaxHp;
      if (!opts.skipHeal) {
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + BALANCE.floorHealAmount);
      }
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
      const wasUnlocked = comp.unlocked;
      comp.unlocked = this.unlockAllCompanions || this.recruitedIds.has(def.id);
      comp.stunMs = 0;
      comp.castAnimMs = 0;
      comp.cdMs = 0;
      comp.maxCdMs = def.basicSkill.cooldownMs;
      comp.chargeDropFlashMs = 0;
      if (opts.fullReset || !wasUnlocked) {
        comp.charge = 0;
      }
    }

    const totalHpMult = (enc.hpScale || 1.0) * (this.currentDifficulty.hpMult || 1.0);
    const totalDmgMult = (enc.dmgScale || 1.0) * (this.currentDifficulty.dmgMult || 1.0);
    const isHard = (this.currentDifficulty.hpMult || 1.0) > 1.05;

    this.enemies = enc.enemies.map((spawn, idx) => {
      const tpl = ENEMY_TEMPLATES[spawn.templateId];
      if (!tpl) throw new Error(`Unknown enemy template: ${spawn.templateId}`);
      const scaledHp = Math.round(tpl.maxHp * totalHpMult);
      return {
        id: `${tpl.id}_${clampedIdx}_${idx}`,
        templateId: tpl.id,
        name: isHard ? `${tpl.name} +` : tpl.name,
        visual: tpl.visual,
        sprite: tpl.sprite,
        spriteP2: tpl.spriteP2 || tpl.sprite,
        isBoss: Boolean(tpl.isBoss),
        radius: tpl.radius,
        gx: spawn.gx,
        gy: spawn.gy,
        hp: scaledHp,
        maxHp: scaledHp,
        dmgMult: totalDmgMult,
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
      biomeId: enc.biomeId,
      biomeName: enc.biomeName,
      title: enc.title,
      hint: enc.hint,
      hardRoute: isHard,
    });
  }

  startCombat() {
    if (this.status === 'ready') {
      this.status = 'fighting';
      this._emit('COMBAT_START', { floor: this.getEncounter().floor });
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
    return this.setTarget(alive[(curIdx + 1) % alive.length].id);
  }

  getCompanionActiveSkill(heroId) {
    const def = COMPANION_BY_ID[heroId];
    const comp = this.companions[heroId];
    if (!def || !comp) return null;
    const isEvolved = comp.charge >= 100;
    return {
      tier: isEvolved ? 2 : 1,
      skill: isEvolved ? def.evolvedSkill : def.basicSkill,
      comp,
      def,
    };
  }

  isCompanionReady(heroId) {
    if (this.status !== 'fighting') return false;
    const comp = this.companions[heroId];
    if (!comp || !comp.unlocked || comp.stunMs > 0) return false;
    return comp.charge >= 100 || comp.cdMs <= 0;
  }

  isCompanionUnisonReady(heroId) {
    return Boolean(
      this.unisonWindow &&
        this.unisonWindow.partnerHeroId === heroId &&
        this.companions[heroId]?.charge >= 100 &&
        this.isCompanionReady(heroId),
    );
  }

  _healParty(amount, source) {
    if (amount <= 0) return 0;
    const healed = Math.min(amount, this.hero.maxHp - this.hero.hp);
    this.hero.hp += healed;
    if (healed > 0) {
      this._emit('PARTY_HEALED', {
        amount: healed,
        source,
        gx: this.hero.gx,
        gy: this.hero.gy,
      });
    }
    return healed;
  }

  _addCompanionCharge(heroId, amount) {
    const comp = this.companions[heroId];
    if (!comp || !comp.unlocked || comp.stunMs > 0) return;
    const wasEvolved = comp.charge >= 100;
    comp.charge = Math.max(0, Math.min(100, comp.charge + amount));
    if (!wasEvolved && comp.charge >= 100) {
      comp.cdMs = 0;
      const def = COMPANION_BY_ID[heroId];
      this._emit('COMPANION_EVOLVED', {
        heroId,
        skillId: def.evolvedSkill.id,
        skillName: def.evolvedSkill.name,
        gx: comp.gx,
        gy: comp.gy,
      });
    }
  }

  _addPartyCharge(amount) {
    for (const def of COMPANIONS) this._addCompanionCharge(def.id, amount);
  }

  _penalizePartyCharge(amount) {
    let anyDropped = false;
    for (const comp of Object.values(this.companions)) {
      if (!comp.unlocked) continue;
      if (comp.charge > 0 && comp.charge < 100) {
        comp.charge = Math.max(0, comp.charge - amount);
        comp.chargeDropFlashMs = 380;
        anyDropped = true;
      }
    }
    if (anyDropped) this._emit('CHARGE_PENALTY', { amount });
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
    if (!this.companions.lira?.unlocked) return { active: false, dmgMult: 1 };
    this.overheatCounter++;
    if (this.overheatCounter >= 3) {
      this.overheatCounter = 0;
      return { active: true, dmgMult: BALANCE.overheatDamageMult };
    }
    return { active: false, dmgMult: 1 };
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
      if (attacker.telegraph.type === 'red' && this.hero.overdriveMs <= 0) {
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
      if (this.hasPassive('shield_overdrive_heal')) {
        this._healParty(BALANCE.overdriveHealPerParry, 'overdrive_parry');
      }
    } else {
      const baseGain =
        BALANCE.perfectSpiralGain +
        Math.min(12, (this.stats.currentStreak - 1) * BALANCE.streakSpiralBonus);
      const gain = Math.round(baseGain * this.runModifiers.spiralGainMult);
      this.hero.spiral = Math.min(100, this.hero.spiral + gain);
    }

    this._addPartyCharge(BALANCE.chargePerPerfectGuard);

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

    // SYNERGY: Detonate Lira's explosive mines BEFORE counter damage can kill host!
    let detonatedMines = 0;
    for (const enemy of this.enemies) {
      if (enemy.state !== 'dead' && enemy.mine) {
        this._detonateMine(enemy, true);
        detonatedMines++;
      }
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
      const odCounterBonus =
        isOverdrive && this.hasPassive('shield_overdrive_dmg')
          ? BALANCE.overdriveDmgCounterBonus
          : 1;
      const mult =
        (isRedParry
          ? BALANCE.redParryCounterMult
          : isOverdrive
            ? BALANCE.overdriveCounterMult
            : 1) *
        this.runModifiers.counterDmgMult *
        odCounterBonus;
      mainDamage = Math.round(BALANCE.baseCounterDamage * mult);
      const splashDamage = Math.round(mainDamage * BALANCE.splashRatio);
      this._damageEnemy(attacker, mainDamage, { isCounter: true });
      for (const other of this.enemies) {
        if (other.id !== attacker.id && other.state !== 'dead') {
          this._damageEnemy(other, splashDamage, { isSplash: true });
        }
      }
    }

    const ren = this.companions.ren;
    if (ren && ren.unlocked && ren.stunMs <= 0) {
      const target = this.getTarget();
      if (target) {
        ren.castAnimMs = 220;
        target.bleedStacks = Math.min(BALANCE.maxBleedStacks, target.bleedStacks + 1);
        this._damageEnemy(target, BALANCE.bleedPassiveHitDamage, { isPassive: true });
      }
    }

    if (this.companions.elias?.unlocked) {
      this.ishtarParryCounter++;
      if (this.ishtarParryCounter >= 3) {
        this.ishtarParryCounter = 0;
        this._triggerIshtarHeal('parry_3');
      }
    }

    if (ren && ren.unlocked && ren.stunMs <= 0 && ren.charge >= 100) {
      this.unisonWindow = {
        sourceId: 'block',
        partnerHeroId: 'ren',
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

    // Campfire Passive (Lira — Extra Bomb Wave Damage)
    const passiveDmgMult = this.hasPassive('lira_mine_dmg') ? BALANCE.liraMineDmgBonus : 1;
    const dmg = Math.round(
      mine.damage * (isSuperDetonation ? BALANCE.mineDetonateMult : 1) * passiveDmgMult,
    );

    // Campfire Passive (Lira — Healing Bomb Wave)
    if (this.hasPassive('lira_mine_heal')) {
      this._healParty(
        isSuperDetonation ? BALANCE.liraMineHealSuper : BALANCE.liraMineHealBase,
        'lira_mine_heal',
      );
    }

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
      this._emit('SYNERGY_MINE_DETONATE', { damage: dmg, gx: hostEnemy.gx, gy: hostEnemy.gy });
    } else {
      this._damageEnemy(hostEnemy, dmg, { isMine: true });
      this._emit('MINE_EXPLODE', { enemyId: hostEnemy.id, damage: dmg, gx: hostEnemy.gx, gy: hostEnemy.gy });
    }
  }

  castCompanion(heroId) {
    if (!this.isCompanionReady(heroId)) return { outcome: 'not_ready' };
    const target = this.getTarget();
    if (!target) return { outcome: 'no_target' };

    const info = this.getCompanionActiveSkill(heroId);
    const { tier, skill, comp, def } = info;
    const overheat = this._consumeOverheatIfReady();
    comp.castAnimMs = 340;

    const result = {
      outcome: 'cast',
      heroId,
      tier,
      skillId: skill.id,
      overheated: overheat.active,
      unison: false,
    };

    if (tier === 1) {
      comp.maxCdMs = def.basicSkill.cooldownMs;
      comp.cdMs = comp.maxCdMs;

      if (skill.id === 'pierce_arrow') {
        const dmg = Math.round(BALANCE.arrowBasicDamage * overheat.dmgMult);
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
            source: 'pierce_arrow',
            damage: dmg,
            gx: this.prism.gx,
            gy: this.prism.gy,
          });
        } else {
          target.armorBreakMs = BALANCE.armorBreakMs;
          this._damageEnemy(target, dmg, { isSkill: true });
          this._emit('SKILL_CAST', {
            skillId: skill.id,
            heroId,
            enemyId: target.id,
            overheated: overheat.active,
            gx: target.gx,
            gy: target.gy,
          });
        }
        result.prismSplit = prismSplit;
      } else if (skill.id === 'bleed_slash') {
        const dmg = Math.round(BALANCE.bleedSlashDamage * overheat.dmgMult);
        target.bleedStacks = Math.min(BALANCE.maxBleedStacks, target.bleedStacks + 2);
        this._damageEnemy(target, dmg, { isSkill: true });
        this._emit('SKILL_CAST', {
          skillId: skill.id,
          heroId,
          enemyId: target.id,
          overheated: overheat.active,
          gx: target.gx,
          gy: target.gy,
        });
      } else if (skill.id === 'crystal_prism') {
        const dur = this.hasPassive('elias_prism_power')
          ? BALANCE.eliasPrismBonusMs
          : BALANCE.prismDurationMs;
        this.prism.active = true;
        this.prism.maxMs = dur;
        this.prism.remainingMs = dur;
        this._emit('PRISM_PLACED', { gx: this.prism.gx, gy: this.prism.gy, durationMs: dur });
      }

      this._addCompanionCharge(heroId, BALANCE.chargePerBasicSkill);
    } else {
      comp.charge = 0;
      comp.maxCdMs = def.basicSkill.cooldownMs;
      comp.cdMs = Math.round(def.basicSkill.cooldownMs * 0.6);

      if (skill.id === 'spiral_mine') {
        target.mine = {
          remainingMs: BALANCE.mineFuseMs,
          damage: Math.round(BALANCE.mineBaseDamage * overheat.dmgMult),
          boosted: overheat.active,
        };
        this._emit('SKILL_CAST', {
          skillId: skill.id,
          heroId,
          enemyId: target.id,
          overheated: overheat.active,
          gx: target.gx,
          gy: target.gy,
        });
      } else if (skill.id === 'shadow_step') {
        const isUnison = Boolean(this.unisonWindow && this.unisonWindow.partnerHeroId === 'ren');
        if (isUnison) {
          this.unisonWindow = null;
          this.stats.unisons++;
          this.stats.synergies++;
          comp.charge = BALANCE.unisonChargeRefund;
        }

        const wasRed = target.state === 'windup' && target.telegraph?.type === 'red';
        if (wasRed) {
          target.telegraph = null;
          target.state = 'stunned';
          target.stunMs = BALANCE.shadowStepInterruptStunMs;
          this.stats.interrupts++;
        }

        const stacks = this.getDebuffCount(target);
        const raw =
          BALANCE.shadowStepBaseDamage +
          stacks * BALANCE.shadowStepPerStackDamage +
          (wasRed ? BALANCE.shadowStepInterruptBonus : 0);
        const passiveBonus = this.hasPassive('ren_step_dmg') ? BALANCE.renStepDmgBonus : 1;
        const dmg = Math.round(
          raw * overheat.dmgMult * passiveBonus * (isUnison ? BALANCE.shadowStepUnisonMult : 1),
        );

        if (this.hasPassive('ren_step_heal')) {
          this._healParty(BALANCE.renStepHeal, 'ren_step_heal');
        }

        target.bleedStacks = 0;
        this._damageEnemy(target, dmg, { isSkill: true, isUnison });

        result.unison = isUnison;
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
            skillId: skill.id,
            heroId,
            enemyId: target.id,
            interruptedRed: wasRed,
            overheated: overheat.active,
            gx: target.gx,
            gy: target.gy,
            hitStopMs: wasRed ? 85 : 0,
          });
        }
      } else if (skill.id === 'frost_chains') {
        this.frostSlowMs = BALANCE.frostSlowMs;
        for (const e of this.enemies) {
          if (e.state !== 'dead') e.slowedMs = BALANCE.frostSlowMs;
        }
        const healAmt =
          BALANCE.frostHealAmount +
          (this.hasPassive('elias_prism_power') ? BALANCE.eliasFrostHealBonus : 0);
        const healed = this._healParty(healAmt, 'frost_chains');
        this._emit('FROST_CHAINS', { durationMs: BALANCE.frostSlowMs, healed });
      }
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
    if (wasAnyCast) target.telegraph = null;
    target.state = 'stunned';
    target.stunMs = wasRedCast ? BALANCE.impulseInterruptStunMs : BALANCE.impulseStunMs;
    if (wasRedCast) this.stats.interrupts++;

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
   * Shieldbearer's 3rd skill (Overdrive, 100% Spiral).
   * Enhanced by Campfire Passives:
   * - shield_overdrive_heal -> heals party on activation + on every Overdrive Perfect Guard!
   * - shield_overdrive_dmg -> massive 2.5x AoE drill burst + 40% stronger Overdrive counters!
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

    const pulseMult = this.hasPassive('shield_overdrive_dmg') ? BALANCE.overdriveDmgPulseMult : 1;
    const pulseDmg = Math.round(BALANCE.overdrivePulseDamage * pulseMult);

    let healed = 0;
    if (this.hasPassive('shield_overdrive_heal')) {
      healed = this._healParty(BALANCE.overdriveHealActivation, 'overdrive_heal');
    }

    for (const enemy of this.enemies) {
      if (enemy.state !== 'dead') {
        this._damageEnemy(enemy, pulseDmg, { isOverdrivePulse: true });
      }
    }

    this._emit('OVERDRIVE_START', {
      durationMs: this.timing.overdriveDurationMs,
      pulseDamage: pulseDmg,
      healed,
      hitStopMs: 80,
    });

    this._checkFloorClear();
    return { outcome: 'overdrive', pulseDamage: pulseDmg, healed };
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
    if (this.frostSlowMs > 0) this.frostSlowMs = Math.max(0, this.frostSlowMs - dtMs);
    if (this.unisonWindow) {
      this.unisonWindow.remainingMs -= dtMs;
      if (this.unisonWindow.remainingMs <= 0) this.unisonWindow = null;
    }

    for (const comp of Object.values(this.companions)) {
      if (!comp.unlocked) continue;
      if (comp.stunMs > 0) comp.stunMs = Math.max(0, comp.stunMs - dtMs);
      if (comp.castAnimMs > 0) comp.castAnimMs = Math.max(0, comp.castAnimMs - dtMs);
      if (comp.cdMs > 0) comp.cdMs = Math.max(0, comp.cdMs - dtMs);
      if (comp.chargeDropFlashMs > 0) {
        comp.chargeDropFlashMs = Math.max(0, comp.chargeDropFlashMs - dtMs);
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
        if (enemy.actionTimerMs <= 0) this._startNextEnemyMove(enemy);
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
    return active[Math.floor(this.rng() * active.length)];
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
    const scaledDmg = Math.round(move.damage * (enemy.dmgMult || 1.0));

    enemy.state = 'windup';
    enemy.telegraph = {
      move,
      type: move.type,
      name: move.name,
      damage: scaledDmg,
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
        const gain = Math.round(BALANCE.normalBlockSpiralGain * this.runModifiers.spiralGainMult);
        this.hero.spiral = Math.min(100, this.hero.spiral + gain);
      }
      this._addPartyCharge(BALANCE.chargePerNormalBlock);
      outcome = 'normal_block';
    } else {
      this.stats.hitsTaken++;
      this.stats.currentStreak = 0;
      outcome = isRed ? 'red_pierce' : isPurple ? 'purple_hit' : 'hit';
      this.hero.animState = 'hurt';
      this.hero.animTimerMs = 260;

      this._penalizePartyCharge(BALANCE.chargePenaltyOnHit);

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

    const enc = this.getEncounter();
    const isLastFloor = this.floorIndex >= FLOOR_ENCOUNTERS.length - 1;
    if (isLastFloor) {
      this.status = 'victory';
      this._emit('VICTORY', {
        floor: enc.floor,
        lorePageId: enc.lorePageId,
        stats: { ...this.stats },
      });
    } else {
      this.status = 'floor_clear';
      this._emit('FLOOR_CLEAR', {
        floor: enc.floor,
        nextFloorIndex: this.floorIndex + 1,
        nextFloor: FLOOR_ENCOUNTERS[this.floorIndex + 1].floor,
        lorePageId: enc.lorePageId,
        forkId: enc.forkId,
        isCampfireAfter: enc.isCampfireAfter,
        stats: { ...this.stats },
      });
    }
  }
}
