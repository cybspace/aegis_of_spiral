/**
 * Automated unit tests for Aegis of the Spiral (Stage 1 + Stage 2:
 * CombatEngine, Companions, Passives, Synergies, Unison, Purple Reflect & Tutorial).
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
    for (let i = 0; i < 10; i++) {
      assert(r1() === r2(), 'RNG sequence mismatch');
    }
    const daily = getDailySeed(new Date(Date.UTC(2026, 11, 21)));
    assert(daily === 'AEGIS-2026-12-21', `Unexpected daily seed: ${daily}`);
  });

  test('Perfect Guard inside 200ms window deals counter damage, takes 0 HP, resets Block CD & gains Spiral', () => {
    const engine = new CombatEngine({ seed: 't1' });
    engine.startCombat();
    const slime = engine.enemies[0];
    const startHp = slime.hp;

    assert(
      advanceUntil(engine, () => slime.state === 'windup' && slime.telegraph?.remainingMs <= 120),
      'Slime never entered Perfect Guard window',
    );

    const res = engine.pressBlock();
    assert(res.outcome === 'perfect_guard', `Expected perfect_guard, got ${res.outcome}`);
    assert(engine.hero.hp === BALANCE.maxHp, 'Hero should take 0 damage on Perfect Guard');
    assert(engine.hero.blockCdMs === 0, 'Block CD should reset immediately');
    assert(engine.hero.spiral === BALANCE.perfectSpiralGain, 'Spiral gain mismatch');
    assert(slime.hp === startHp - BALANCE.baseCounterDamage, 'Counter damage not applied');
  });

  test('Late grace window (<= 30ms past 0) still counts as Perfect Guard', () => {
    const engine = new CombatEngine({ seed: 't2' });
    engine.startCombat();
    const slime = engine.enemies[0];

    assert(
      advanceUntil(engine, () => slime.state === 'windup' && slime.telegraph?.remainingMs <= -10),
      'Slime did not enter late grace window',
    );
    const res = engine.pressBlock();
    assert(res.outcome === 'perfect_guard', `Expected late grace perfect_guard, got ${res.outcome}`);
  });

  test('Early normal Block mitigates 70% damage and starts Block cooldown', () => {
    const engine = new CombatEngine({ seed: 't3' });
    engine.startCombat();
    const slime = engine.enemies[0];

    assert(
      advanceUntil(
        engine,
        () => slime.state === 'windup' && slime.telegraph?.remainingMs <= 420 && slime.telegraph.remainingMs > 250,
      ),
      'Slime did not reach early guard timing',
    );

    const dmg = slime.telegraph.damage;
    const res = engine.pressBlock();
    assert(res.outcome === 'guard_stance', `Expected guard_stance, got ${res.outcome}`);
    assert(engine.hero.blockCdMs === DEFAULT_TIMING.blockMaxCdMs, 'Block CD should be active');

    advanceUntil(engine, () => slime.state === 'idle');
    const expectedTaken = Math.max(1, Math.round(dmg * (1 - BALANCE.normalBlockMitigation)));
    assert(engine.hero.hp === BALANCE.maxHp - expectedTaken, 'Normal block mitigation mismatch');
  });

  test('Serial x2 combo on Floor 2 can be double-parried via instant CD reset', () => {
    const engine = new CombatEngine({ seed: 't4' });
    engine.loadFloor(1, { fullReset: true });
    engine.startCombat();
    const mole = engine.enemies[0];

    assert(
      advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.hitIndex === 1 && mole.telegraph.remainingMs <= 100),
      'Mole hit 1 never reached perfect window',
    );
    assert(engine.pressBlock().outcome === 'perfect_guard', 'Hit 1 should be perfect guarded');
    assert(engine.hero.blockCdMs === 0, 'Block CD must reset after hit 1');
    assert(mole.telegraph?.hitIndex === 2, 'Mole should chain into hit 2/2');

    assert(
      advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.hitIndex === 2 && mole.telegraph.remainingMs <= 100),
      'Mole hit 2 never reached perfect window',
    );
    assert(engine.pressBlock().outcome === 'perfect_guard', 'Hit 2 should be perfect guarded');
    assert(engine.stats.currentStreak === 2, 'Streak should be 2');
  });

  test('Synergy 1: Kira Spiral Mine + Perfect Guard triggers AoE super-detonation & stun', () => {
    const engine = new CombatEngine({ seed: 't_mine' });
    engine.loadFloor(1, { fullReset: true }); // Floor 2: Kira unlocked, Mole + Slime
    engine.startCombat();
    const mole = engine.enemies[0];
    const slime = engine.enemies[1];

    const cast = engine.castCompanionSkill('spiral_mine');
    assert(cast.outcome === 'cast', 'Kira should cast spiral_mine');
    assert(Boolean(mole.mine), 'Mole should have Spiral Mine attached');

    assert(
      advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.remainingMs <= 120),
      'Mole did not reach Perfect Guard window',
    );
    const pg = engine.pressBlock();
    assert(pg.outcome === 'perfect_guard' && pg.detonatedMines === 1, 'Perfect Guard must detonate Spiral Mine');
    assert(mole.state === 'stunned' && slime.state === 'stunned', 'Both enemies must be stunned by super-detonation');
    assert(engine.stats.synergies >= 1, 'Synergy counter must increment');
  });

  test('Synergy 2: Elias Crystal Prism splits Kira Harpoon Drill to hit & Armor-Break all enemies', () => {
    const engine = new CombatEngine({ seed: 't_prism', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true }); // Floor 4: Boss + Rune Mage
    engine.startCombat();

    const pCast = engine.castCompanionSkill('crystal_prism');
    assert(pCast.outcome === 'cast' && engine.prism.active, 'Crystal Prism must be active');

    const hCast = engine.castCompanionSkill('harpoon_drill');
    assert(hCast.outcome === 'cast' && hCast.prismSplit === true, 'Harpoon must split through Crystal Prism');
    assert(!engine.prism.active, 'Prism should be consumed on split');
    for (const e of engine.enemies) {
      assert(e.armorBreakMs > 0 && e.hp < e.maxHp, `${e.name} must take split damage & Armor Break`);
    }
  });

  test('Unison 1 (Block -> Shadow Step) & Unison 2 (Harpoon -> Harvest) fire within 500ms window', () => {
    const engine = new CombatEngine({ seed: 't_unison', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();
    const boss = engine.enemies[0];

    // Unison 1: Perfect Guard -> Shadow Step
    assert(
      advanceUntil(engine, () => boss.state === 'windup' && boss.telegraph?.remainingMs <= 120),
      'Boss did not reach Perfect Guard window',
    );
    engine.pressBlock();
    assert(engine.unisonWindow?.partnerId === 'shadow_step', 'Unison window must open for shadow_step');

    const stepRes = engine.castCompanionSkill('shadow_step');
    assert(stepRes.unison === true, 'Shadow Step inside 500ms must trigger Unison');
    assert(boss.bleedStacks >= 4, 'Ren passive + Unison Shadow Step should stack bleed');

    // Unison 2: Harpoon -> Harvest preserves Armor Break
    const harpoonRes = engine.castCompanionSkill('harpoon_drill');
    assert(harpoonRes.outcome === 'cast', 'Harpoon should cast');
    assert(engine.unisonWindow?.partnerId === 'harvest', 'Unison window must open for harvest');

    const harvestRes = engine.castCompanionSkill('harvest');
    assert(harvestRes.unison === true, 'Harvest inside 500ms must trigger Unison');
    assert(boss.armorBreakMs > 0, 'Unison Harvest must preserve Armor Break');
    assert(engine.stats.unisons === 2, `Expected 2 unisons, got ${engine.stats.unisons}`);
  });

  test('Purple backline attack stuns ally on miss, or reflects & splits via Prism on Perfect Guard', () => {
    // Part A: Missed purple attack stuns ally
    const e1 = new CombatEngine({ seed: 't_p1', unlockAllCompanions: true });
    e1.loadFloor(2, { fullReset: true }); // Automaton + Rune Mage
    e1.startCombat();
    const mage1 = e1.enemies[1];
    mage1.actionTimerMs = 10;
    assert(
      advanceUntil(e1, () => mage1.state === 'windup' && mage1.telegraph?.type === 'purple'),
      'Rune Mage should cast purple bolt',
    );
    const targetedAllyId = mage1.telegraph.targetAllyId;
    assert(Boolean(targetedAllyId), 'Purple bolt must target an unlocked companion');

    advanceUntil(e1, () => mage1.state === 'idle');
    assert(e1.companions[targetedAllyId].stunMs > 0, 'Targeted companion should be stunned on unblocked purple hit');

    // Part B: Perfect Guard + Prism reflects & splits purple bolt
    const e2 = new CombatEngine({ seed: 't_p2', unlockAllCompanions: true });
    e2.loadFloor(2, { fullReset: true });
    e2.startCombat();
    const mage2 = e2.enemies[1];
    e2.castCompanionSkill('crystal_prism');
    mage2.actionTimerMs = 10;
    assert(
      advanceUntil(e2, () => mage2.state === 'windup' && mage2.telegraph?.type === 'purple' && mage2.telegraph.remainingMs <= 100),
      'Rune Mage purple bolt did not enter perfect window',
    );
    const pg = e2.pressBlock();
    assert(pg.outcome === 'perfect_guard' && pg.isPurpleReflect && pg.prismSplit, 'Purple bolt must reflect & split through Prism');
  });

  test('Red unblockable attack interrupted by Ren Shadow Step, Spiral Impulse, or parried in Overdrive', () => {
    const e1 = new CombatEngine({ seed: 't5a', unlockAllCompanions: true });
    e1.loadFloor(2, { fullReset: true });
    e1.startCombat();
    const auto1 = e1.enemies[0];
    auto1.patternIndex = 1;
    auto1.actionTimerMs = 10;
    assert(advanceUntil(e1, () => auto1.state === 'windup' && auto1.telegraph?.type === 'red'), 'No red cast');

    const ss = e1.castCompanionSkill('shadow_step');
    assert(ss.interruptedRed === true && auto1.state === 'stunned', 'Shadow Step must interrupt red cast');

    const e2 = new CombatEngine({ seed: 't5b' });
    e2.loadFloor(2, { fullReset: true });
    e2.startCombat();
    const auto2 = e2.enemies[0];
    e2.hero.spiral = 100;
    assert(e2.pressOverdrive().outcome === 'overdrive', 'Overdrive should activate');
    auto2.patternIndex = 1;
    auto2.actionTimerMs = 10;
    assert(
      advanceUntil(e2, () => auto2.state === 'windup' && auto2.telegraph?.type === 'red' && auto2.telegraph.remainingMs <= 100),
      'Red cast did not reach perfect window',
    );
    const parry = e2.pressBlock();
    assert(parry.outcome === 'perfect_guard' && parry.isRedParry === true, 'Overdrive should parry red attacks');
  });

  test('Elias Frost Chains slows enemy time scale to 0.6x and Boss enters Phase 2 <= 55% HP', () => {
    const engine = new CombatEngine({ seed: 't6', unlockAllCompanions: true });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();
    const boss = engine.enemies[0];

    engine.castCompanionSkill('frost_chains');
    assert(engine.getEnemyTimeScale() === BALANCE.frostTimeScale, 'Enemy time scale must drop to 0.6');
    assert(boss.slowedMs > 0, 'Boss should receive slowed status');

    // Bring boss below 55% HP
    for (let i = 0; i < 4; i++) {
      engine.hero.spiral = 100;
      engine.pressSpiralImpulse();
    }
    assert(boss.phase === 2, `Boss should enter phase 2 when HP=${boss.hp}/${boss.maxHp}`);
  });

  test('TutorialManager triggers and completes interactive steps cleanly', () => {
    const tm = new TutorialManager();
    tm.resetForReplay();
    assert(tm.canTrigger('perfect_guard'), 'Should allow triggering perfect_guard');
    const step = tm.trigger('perfect_guard');
    assert(step && step.actionType === 'block', 'Step should require block action');
    assert(!tm.completeIfMatches('skill:spiral_mine'), 'Wrong action must not complete step');
    assert(tm.completeIfMatches('block'), 'Matching block action must complete step');
    assert(!tm.canTrigger('perfect_guard'), 'Completed step must not re-trigger');
  });

  return results;
}
