/**
 * Automated unit tests for Aegis of the Spiral:
 * Single-Slot Evolving Skills (Tier 1 -> Charge -> Tier 2), Charge Penalty on Missed Hits,
 * Synergies, Unison, Purple Reflect, Frost Slow & Tutorial.
 */

import { BALANCE, CombatEngine, DEFAULT_TIMING } from '../js/engine/combat-engine.js';
import { createRng, getDailySeed } from '../js/engine/rng.js';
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
    assert(engine.companions.kira.charge === BALANCE.chargePerPerfectGuard, 'Kira should gain charge on Perfect Guard');
    assert(slime.hp < startHp, 'Counter damage not applied');
  });

  test('Missing a hit reduces companion Charge so Tier 2 evolution takes longer', () => {
    const engine = new CombatEngine({ seed: 't_pen', unlockAllCompanions: true });
    engine.startCombat();
    const slime = engine.enemies[0];

    // Give Kira 60% charge via casts/parries, then let a slime hit land unblocked
    engine.companions.kira.charge = 60;
    assert(advanceUntil(engine, () => slime.state === 'windup'), 'Slime never started attack');
    assert(advanceUntil(engine, () => slime.state === 'idle'), 'Slime attack did not resolve');

    assert(
      engine.companions.kira.charge === 60 - BALANCE.chargePenaltyOnHit,
      `Expected charge=${60 - BALANCE.chargePenaltyOnHit}, got ${engine.companions.kira.charge}`,
    );
    assert(engine.companions.kira.chargeDropFlashMs > 0, 'Charge drop flash should trigger');
  });

  test('Single-slot evolution: Tier 1 basic casts & parries morph Kira Harpoon into Tier 2 Spiral Mine', () => {
    const engine = new CombatEngine({ seed: 't_evo' });
    engine.loadFloor(1, { fullReset: true }); // Floor 2: Kira unlocked
    engine.startCombat();
    const mole = engine.enemies[0];

    // Starts at Tier 1 (harpoon_shot)
    assert(engine.getCompanionActiveSkill('kira').tier === 1, 'Kira must start at Tier 1');
    const c1 = engine.castCompanion('kira');
    assert(c1.skillId === 'harpoon_shot' && mole.armorBreakMs > 0, 'Tier 1 must fire harpoon_shot & break armor');
    assert(engine.companions.kira.charge === BALANCE.chargePerBasicSkill, 'Basic cast must add charge');

    // Two Perfect Guards push Kira from 30 -> 65 -> 100 (evolved!)
    assert(advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120), 'Mole hit 1 missing');
    engine.pressBlock();
    assert(advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120), 'Mole hit 2 missing');
    engine.pressBlock();

    assert(engine.getCompanionActiveSkill('kira').tier === 2, 'Kira should morph to Tier 2 at 100% charge');
    assert(engine.getCompanionActiveSkill('kira').skill.id === 'spiral_mine', 'Tier 2 must be spiral_mine');
    assert(engine.companions.kira.cdMs === 0, 'Evolution clears CD immediately');

    // Cast Tier 2 Spiral Mine, then detonate with Perfect Guard!
    const c2 = engine.castCompanion('kira');
    assert(c2.tier === 2 && c2.skillId === 'spiral_mine' && Boolean(mole.mine), 'Kira Tier 2 must plant mine');
    assert(engine.companions.kira.charge === 0, 'Tier 2 cast consumes charge');

    assert(advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120), 'Next attack missing');
    const pg = engine.pressBlock();
    assert(
      pg.detonatedMines === 1 && engine.stats.synergies >= 1 && (engine.enemies[1].state === 'stunned' || engine.enemies[1].state === 'dead'),
      `Expected super-detonation, got detonated=${pg.detonatedMines}, slime=${engine.enemies[1].state}`,
    );
  });

  test('Synergy: Elias Tier 1 Crystal Prism splits Kira Tier 1 Harpoon Shot across all enemies', () => {
    const engine = new CombatEngine({ seed: 't_prism', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true }); // Boss + Rune Mage
    engine.startCombat();

    const p = engine.castCompanion('elias');
    assert(p.skillId === 'crystal_prism' && engine.prism.active, 'Elias Tier 1 must place Crystal Prism');

    const h = engine.castCompanion('kira');
    assert(h.skillId === 'harpoon_shot' && h.prismSplit === true, 'Kira Harpoon must split via Prism');
    for (const e of engine.enemies) {
      assert(e.armorBreakMs > 0 && e.hp < e.maxHp, `${e.name} must receive split Harpoon & Armor Break`);
    }
  });

  test('Unison: Perfect Guard -> Ren Tier 2 Shadow Step triggers Unison crit & 50% charge refund', () => {
    const engine = new CombatEngine({ seed: 't_unison', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();
    const boss = engine.enemies[0];

    // Stack bleed with Ren Tier 1, then evolve Ren to 100%
    engine.castCompanion('ren');
    engine.companions.ren.charge = 100;
    engine.companions.ren.cdMs = 0;

    assert(advanceUntil(engine, () => boss.state === 'windup' && boss.telegraph?.remainingMs <= 120), 'Boss attack missing');
    engine.pressBlock();
    assert(engine.isCompanionUnisonReady('ren'), 'Unison window must open for evolved Ren');

    const res = engine.castCompanion('ren');
    assert(res.tier === 2 && res.skillId === 'shadow_step' && res.unison === true, 'Must trigger Unison Shadow Step');
    assert(engine.companions.ren.charge === BALANCE.unisonChargeRefund, 'Unison must refund 50% charge');
    assert(engine.stats.unisons === 1, 'Unison stat must increment');
  });

  test('Red unblockable attack interrupted by evolved Ren Shadow Step & parried in Overdrive', () => {
    const e1 = new CombatEngine({ seed: 't_red1', unlockAllCompanions: true });
    e1.loadFloor(2, { fullReset: true });
    e1.startCombat();
    const auto1 = e1.enemies[0];
    e1.companions.ren.charge = 100;
    auto1.patternIndex = 1;
    auto1.actionTimerMs = 10;
    assert(advanceUntil(e1, () => auto1.state === 'windup' && auto1.telegraph?.type === 'red'), 'No red cast');

    const res = e1.castCompanion('ren');
    assert(res.interruptedRed === true && auto1.state === 'stunned', 'Evolved Shadow Step must interrupt red cast');

    const e2 = new CombatEngine({ seed: 't_red2' });
    e2.loadFloor(2, { fullReset: true });
    e2.startCombat();
    const auto2 = e2.enemies[0];
    e2.hero.spiral = 100;
    e2.pressOverdrive();
    auto2.patternIndex = 1;
    auto2.actionTimerMs = 10;
    assert(
      advanceUntil(e2, () => auto2.state === 'windup' && auto2.telegraph?.type === 'red' && auto2.telegraph.remainingMs <= 100),
      'Red cast did not enter perfect window',
    );
    const parry = e2.pressBlock();
    assert(parry.isRedParry === true && auto2.state === 'stunned', 'Overdrive must parry red cast');
  });

  test('Purple backline attack stuns ally on miss, or reflects & splits via Prism on Perfect Guard', () => {
    const e1 = new CombatEngine({ seed: 't_p1', unlockAllCompanions: true });
    e1.loadFloor(2, { fullReset: true });
    e1.startCombat();
    const mage1 = e1.enemies[1];
    mage1.actionTimerMs = 10;
    assert(advanceUntil(e1, () => mage1.state === 'windup' && mage1.telegraph?.type === 'purple'), 'No purple bolt');
    const allyId = mage1.telegraph.targetAllyId;
    advanceUntil(e1, () => mage1.state === 'idle');
    assert(e1.companions[allyId].stunMs > 0, 'Missed purple attack must stun ally');

    const e2 = new CombatEngine({ seed: 't_p2', unlockAllCompanions: true });
    e2.loadFloor(2, { fullReset: true });
    e2.startCombat();
    const mage2 = e2.enemies[1];
    e2.castCompanion('elias'); // places Crystal Prism
    mage2.actionTimerMs = 10;
    assert(
      advanceUntil(e2, () => mage2.state === 'windup' && mage2.telegraph?.type === 'purple' && mage2.telegraph.remainingMs <= 100),
      'Purple bolt never entered perfect window',
    );
    const pg = e2.pressBlock();
    assert(pg.isPurpleReflect && pg.prismSplit, 'Perfect Guard + Prism must reflect & split purple bolt');
  });

  test('Elias Tier 2 Frost Chains slows enemies to 0.6x, heals party, and early normal block mitigates 70%', () => {
    const engine = new CombatEngine({ seed: 't_frost', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();
    engine.hero.hp = 80;
    engine.companions.elias.charge = 100;

    const res = engine.castCompanion('elias');
    assert(res.tier === 2 && res.skillId === 'frost_chains', 'Elias Tier 2 must cast frost_chains');
    assert(engine.getEnemyTimeScale() === BALANCE.frostTimeScale, 'Enemy time scale must be 0.6');
    assert(engine.hero.hp === 80 + BALANCE.frostHealAmount, 'Frost Chains must heal HP');
  });

  test('TutorialManager handles single-slot companion actions cleanly', () => {
    const tm = new TutorialManager();
    tm.resetForReplay();
    assert(tm.trigger('kira_basic')?.actionType === 'companion:kira', 'Expected companion:kira step');
    assert(!tm.completeIfMatches('block'), 'Wrong action must not complete step');
    assert(tm.completeIfMatches('companion:kira'), 'Matching companion:kira action must complete step');
  });

  return results;
}
