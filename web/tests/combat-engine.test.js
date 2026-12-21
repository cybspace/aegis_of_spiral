/**
 * Automated unit tests for Aegis of the Spiral:
 * Story Forks (Rescue Archer Lira vs Harder Solo Route), Codex Store,
 * Evolving 1-Slot Skills, Charge Penalty, Synergies, Unison & Tutorial.
 */

import { FLOOR_FORKS } from '../js/data/story.js';
import { BALANCE, CombatEngine } from '../js/engine/combat-engine.js';
import { createRng, getDailySeed } from '../js/engine/rng.js';
import { CodexStore } from '../js/storage/codex-store.js';
import { TutorialManager } from '../js/ui/tutorial.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function advanceUntil(engine, predicate, maxMs = 15000, stepMs = 10) {
  let elapsed = 0;
  while (elapsed < maxMs) {
    if (predicate()) return true;
    engine.step(stepMs);
    elapsed += stepMs;
  }
  return false;
}

export function runAllTests() {
  const results = [];

  function test(name, fn) {
    try {
      fn();
      results.push({ name, ok: true });
    } catch (err) {
      results.push({ name, ok: false, error: err?.message || String(err) });
    }
  }

  test('Seeded PRNG is deterministic & getDailySeed formats UTC date', () => {
    const r1 = createRng('AEGIS-TEST');
    const r2 = createRng('AEGIS-TEST');
    for (let i = 0; i < 10; i++) assert(r1() === r2(), 'RNG sequence mismatch');
    assert(getDailySeed(new Date(Date.UTC(2026, 11, 21))) === 'AEGIS-2026-12-21', 'Daily seed mismatch');
  });

  test('Story Fork 1: Rescuing Archer Lira recruits her; skipping leads to harder enemies + solo perk', () => {
    const fork1 = FLOOR_FORKS[1];
    const rescueChoice = fork1.choices[0];
    const hardChoice = fork1.choices[1];

    // Branch A: Rescue Lira
    const eRescue = new CombatEngine({ seed: 'f_a' });
    assert(!eRescue.companions.lira.unlocked, 'Lira starts locked on Floor 1');
    eRescue.applyForkChoice(rescueChoice);
    assert(eRescue.companions.lira.unlocked, 'Rescuing Lira must unlock her in the party');
    const normalMoleHp = eRescue.enemies[0].maxHp;

    // Branch B: Skip rescue -> harder enemies + solo perk (+20 maxHp, +25% counter)
    const eHard = new CombatEngine({ seed: 'f_b' });
    eHard.applyForkChoice(hardChoice);
    assert(!eHard.companions.lira.unlocked, 'Skipping rescue must leave Lira locked');
    assert(eHard.enemies[0].maxHp > normalMoleHp, 'Hard route enemies must have higher HP');
    assert(eHard.hero.maxHp === BALANCE.maxHp + 20, 'Solo route must grant +20 max HP perk');
    assert(eHard.runModifiers.counterDmgMult > 1.2, 'Solo route must boost counter damage');
  });

  test('CodexStore unlocks Surface World pages idempotently', () => {
    const store = new CodexStore();
    store.unlocked.clear();
    assert(store.unlockPage('page_1') === true, 'First unlock returns true');
    assert(store.unlockPage('page_1') === false, 'Duplicate unlock returns false');
    assert(store.hasPage('page_1') && store.getCount() === 1, 'Page should be recorded');
  });

  test('Perfect Guard inside 200ms deals counter damage, takes 0 HP, resets CD & charges companions', () => {
    const engine = new CombatEngine({ seed: 't1', unlockAllCompanions: true });
    engine.startCombat();
    const slime = engine.enemies[0];
    const startHp = slime.hp;

    assert(
      advanceUntil(engine, () => slime.state === 'windup' && slime.telegraph?.remainingMs <= 120),
      'Slime never entered Perfect Guard window',
    );
    const res = engine.pressBlock();
    assert(res.outcome === 'perfect_guard', `Expected perfect_guard, got ${res.outcome}`);
    assert(engine.hero.hp === BALANCE.maxHp, 'Hero should take 0 damage');
    assert(engine.hero.blockCdMs === 0, 'Block CD should reset');
    assert(engine.companions.lira.charge === BALANCE.chargePerPerfectGuard, 'Lira should gain charge');
    assert(slime.hp < startHp, 'Counter damage not applied');
  });

  test('Missing a hit reduces companion Charge so Tier 2 evolution takes longer', () => {
    const engine = new CombatEngine({ seed: 't_pen', unlockAllCompanions: true });
    engine.startCombat();
    const slime = engine.enemies[0];

    engine.companions.lira.charge = 60;
    assert(advanceUntil(engine, () => slime.state === 'windup'), 'Slime never started attack');
    assert(advanceUntil(engine, () => slime.state === 'idle'), 'Slime attack did not resolve');
    assert(
      engine.companions.lira.charge === 60 - BALANCE.chargePenaltyOnHit,
      `Expected charge=${60 - BALANCE.chargePenaltyOnHit}, got ${engine.companions.lira.charge}`,
    );
  });

  test('Single-slot evolution: Lira Pierce Arrow -> Charge -> Explosive Mine + Perfect Guard AoE', () => {
    const engine = new CombatEngine({ seed: 't_evo' });
    engine.applyForkChoice(FLOOR_FORKS[1].choices[0]); // Rescue Lira -> Floor 2
    const mole = engine.enemies[0];

    assert(engine.getCompanionActiveSkill('lira').tier === 1, 'Lira must start at Tier 1');
    const c1 = engine.castCompanion('lira');
    assert(c1.skillId === 'pierce_arrow' && mole.armorBreakMs > 0, 'Tier 1 must fire pierce_arrow');

    assert(advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120), 'Mole hit 1');
    engine.pressBlock();
    assert(advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120), 'Mole hit 2');
    engine.pressBlock();

    assert(engine.getCompanionActiveSkill('lira').tier === 2, 'Lira should morph to Tier 2 at 100%');
    const c2 = engine.castCompanion('lira');
    assert(c2.tier === 2 && c2.skillId === 'spiral_mine' && Boolean(mole.mine), 'Lira Tier 2 must plant mine');

    assert(advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120), 'Next attack');
    const pg = engine.pressBlock();
    assert(
      pg.detonatedMines === 1 && engine.stats.synergies >= 1 && (engine.enemies[1].state === 'stunned' || engine.enemies[1].state === 'dead'),
      'Perfect Guard must super-detonate Spiral Mine across enemies',
    );
  });

  test('Synergy: Elias Crystal Prism splits Lira Pierce Arrow across all enemies', () => {
    const engine = new CombatEngine({ seed: 't_prism', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();

    assert(engine.castCompanion('elias').skillId === 'crystal_prism', 'Elias must place Prism');
    const h = engine.castCompanion('lira');
    assert(h.skillId === 'pierce_arrow' && h.prismSplit === true, 'Lira arrow must split via Prism');
    for (const e of engine.enemies) {
      assert(e.armorBreakMs > 0 && e.hp < e.maxHp, `${e.name} must take split arrow & Armor Break`);
    }
  });

  test('Unison: Perfect Guard -> Ren Tier 2 Shadow Step triggers Unison crit & 50% charge refund', () => {
    const engine = new CombatEngine({ seed: 't_unison', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();
    const boss = engine.enemies[0];

    engine.castCompanion('ren');
    engine.companions.ren.charge = 100;
    engine.companions.ren.cdMs = 0;

    assert(advanceUntil(engine, () => boss.state === 'windup' && boss.telegraph?.remainingMs <= 120), 'Boss attack');
    engine.pressBlock();
    assert(engine.isCompanionUnisonReady('ren'), 'Unison window must open for evolved Ren');

    const res = engine.castCompanion('ren');
    assert(res.tier === 2 && res.skillId === 'shadow_step' && res.unison === true, 'Must trigger Unison Shadow Step');
    assert(engine.companions.ren.charge === BALANCE.unisonChargeRefund, 'Unison must refund 50% charge');
  });

  test('Purple reflect + Prism split, Red interrupt & Frost Chains 0.6x slow', () => {
    const engine = new CombatEngine({ seed: 't_all', unlockAllCompanions: true });
    engine.loadFloor(2, { fullReset: true });
    engine.startCombat();
    const auto = engine.enemies[0];
    const mage = engine.enemies[1];

    // Prism + Purple reflect
    engine.castCompanion('elias');
    mage.actionTimerMs = 10;
    assert(advanceUntil(engine, () => mage.state === 'windup' && mage.telegraph?.type === 'purple' && mage.telegraph.remainingMs <= 100), 'Purple');
    const pg = engine.pressBlock();
    assert(pg.isPurpleReflect && pg.prismSplit, 'Purple bolt must reflect & split');

    // Red interrupt by evolved Ren
    engine.setTarget(auto.id);
    engine.companions.ren.charge = 100;
    auto.patternIndex = 1;
    auto.actionTimerMs = 10;
    assert(advanceUntil(engine, () => auto.state === 'windup' && auto.telegraph?.type === 'red'), 'Red cast');
    assert(engine.castCompanion('ren').interruptedRed === true, 'Shadow Step interrupts red cast');

    // Frost Chains
    engine.companions.elias.charge = 100;
    assert(engine.castCompanion('elias').skillId === 'frost_chains', 'Elias casts Frost Chains');
    assert(engine.getEnemyTimeScale() === BALANCE.frostTimeScale, 'Enemy time scale must be 0.6');
  });

  test('TutorialManager handles Archer Lira step cleanly', () => {
    const tm = new TutorialManager();
    tm.resetForReplay();
    assert(tm.trigger('lira_basic')?.actionType === 'companion:lira', 'Expected companion:lira step');
    assert(!tm.completeIfMatches('block'), 'Wrong action must not complete step');
    assert(tm.completeIfMatches('companion:lira'), 'Matching companion:lira action must complete step');
  });

  return results;
}
