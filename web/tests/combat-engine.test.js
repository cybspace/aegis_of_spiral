/**
 * Automated unit tests for Aegis of the Spiral headless CombatEngine & RNG.
 */

import { BALANCE, CombatEngine, DEFAULT_TIMING } from '../js/engine/combat-engine.js';
import { createRng, getDailySeed } from '../js/engine/rng.js';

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

    const reached = advanceUntil(
      engine,
      () => slime.state === 'windup' && slime.telegraph && slime.telegraph.remainingMs <= 120,
    );
    assert(reached, 'Slime never entered Perfect Guard window');

    const res = engine.pressBlock();
    assert(res.outcome === 'perfect_guard', `Expected perfect_guard, got ${res.outcome}`);
    assert(engine.hero.hp === BALANCE.maxHp, 'Hero should take 0 damage on Perfect Guard');
    assert(engine.hero.blockCdMs === 0, 'Block CD should reset immediately on Perfect Guard');
    assert(engine.hero.spiral === BALANCE.perfectSpiralGain, `Expected spiral=${BALANCE.perfectSpiralGain}, got ${engine.hero.spiral}`);
    assert(slime.hp === startHp - BALANCE.baseCounterDamage, 'Counter damage not applied');
  });

  test('Late grace window (<= 30ms past 0) still counts as Perfect Guard', () => {
    const engine = new CombatEngine({ seed: 't2' });
    engine.startCombat();
    const slime = engine.enemies[0];

    const reached = advanceUntil(
      engine,
      () => slime.state === 'windup' && slime.telegraph && slime.telegraph.remainingMs <= -10,
    );
    assert(reached, 'Slime did not enter late grace window');

    const res = engine.pressBlock();
    assert(res.outcome === 'perfect_guard', `Expected late grace perfect_guard, got ${res.outcome}`);
    assert(engine.hero.hp === BALANCE.maxHp, 'Hero should take 0 damage during late grace');
  });

  test('Early normal Block mitigates 70% damage and starts Block cooldown', () => {
    const engine = new CombatEngine({ seed: 't3' });
    engine.startCombat();
    const slime = engine.enemies[0];

    const reached = advanceUntil(
      engine,
      () => slime.state === 'windup' && slime.telegraph && slime.telegraph.remainingMs <= 420 && slime.telegraph.remainingMs > 250,
    );
    assert(reached, 'Slime did not reach early guard timing');

    const dmg = slime.telegraph.damage;
    const res = engine.pressBlock();
    assert(res.outcome === 'guard_stance', `Expected guard_stance, got ${res.outcome}`);
    assert(engine.hero.blockCdMs === DEFAULT_TIMING.blockMaxCdMs, 'Block CD should be active');

    advanceUntil(engine, () => slime.state === 'idle');
    const expectedTaken = Math.max(1, Math.round(dmg * (1 - BALANCE.normalBlockMitigation)));
    assert(
      engine.hero.hp === BALANCE.maxHp - expectedTaken,
      `Expected hp=${BALANCE.maxHp - expectedTaken}, got ${engine.hero.hp}`,
    );
  });

  test('Serial x2 combo on Floor 2 can be double-parried via instant CD reset', () => {
    const engine = new CombatEngine({ seed: 't4' });
    engine.loadFloor(1, { fullReset: true });
    engine.startCombat();
    const mole = engine.enemies[0];

    // Parry hit 1/2
    assert(
      advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.hitIndex === 1 && mole.telegraph.remainingMs <= 100),
      'Mole hit 1 never reached perfect window',
    );
    const r1 = engine.pressBlock();
    assert(r1.outcome === 'perfect_guard', 'Hit 1 should be perfect guarded');
    assert(engine.hero.blockCdMs === 0, 'Block CD must reset after hit 1');
    assert(mole.telegraph?.hitIndex === 2, 'Mole should immediately chain into hit 2/2');

    // Parry hit 2/2
    assert(
      advanceUntil(engine, () => mole.state === 'windup' && mole.telegraph?.hitIndex === 2 && mole.telegraph.remainingMs <= 100),
      'Mole hit 2 never reached perfect window',
    );
    const r2 = engine.pressBlock();
    assert(r2.outcome === 'perfect_guard', 'Hit 2 should be perfect guarded');
    assert(engine.stats.currentStreak === 2, `Expected streak 2, got ${engine.stats.currentStreak}`);
  });

  test('Red unblockable attack pierces normal Block, gets interrupted by Spiral Impulse, and gets parried in Overdrive', () => {
    // Part A: Interrupted by Spiral Impulse
    const e1 = new CombatEngine({ seed: 't5a' });
    e1.loadFloor(2, { fullReset: true });
    e1.startCombat();
    const auto1 = e1.enemies[0];
    e1.hero.spiral = 50;

    // Wait for red move (2nd move in automaton pattern)
    auto1.patternIndex = 1;
    auto1.actionTimerMs = 10;
    assert(
      advanceUntil(e1, () => auto1.state === 'windup' && auto1.telegraph?.type === 'red'),
      'Automaton did not start red cast',
    );

    const imp = e1.pressSpiralImpulse();
    assert(imp.outcome === 'impulse' && imp.interruptedRed === true, 'Spiral Impulse must interrupt red cast');
    assert(auto1.state === 'stunned', 'Automaton must be stunned after red interrupt');
    assert(e1.stats.interrupts === 1, 'Interrupt stat must increment');

    // Part B: Overdrive parries Red attack
    const e2 = new CombatEngine({ seed: 't5b' });
    e2.loadFloor(2, { fullReset: true });
    e2.startCombat();
    const auto2 = e2.enemies[0];
    e2.hero.spiral = 100;
    const od = e2.pressOverdrive();
    assert(od.outcome === 'overdrive', 'Overdrive should activate at 100 Spiral');

    auto2.patternIndex = 1;
    auto2.actionTimerMs = 10;
    assert(
      advanceUntil(e2, () => auto2.state === 'windup' && auto2.telegraph?.type === 'red' && auto2.telegraph.remainingMs <= 100),
      'Automaton red cast did not reach perfect window',
    );
    const parry = e2.pressBlock();
    assert(parry.outcome === 'perfect_guard' && parry.isRedParry === true, 'Overdrive should parry red attacks');
    assert(auto2.state === 'stunned', 'Red parry should stun attacker');
  });

  test('Boss transitions to Phase 2 at <= 55% HP', () => {
    const engine = new CombatEngine({ seed: 't6' });
    engine.loadFloor(3, { fullReset: true });
    engine.startCombat();
    const boss = engine.enemies[0];
    assert(boss.isBoss && boss.phase === 1, 'Boss should start in phase 1');

    engine.hero.spiral = 100;
    // Bring boss below 55% HP using impulses
    engine.pressSpiralImpulse();
    engine.hero.spiral = 100;
    engine.pressSpiralImpulse();
    engine.hero.spiral = 100;
    engine.pressSpiralImpulse();

    assert(boss.phase === 2, `Boss should enter phase 2 when HP=${boss.hp}/${boss.maxHp}`);
  });

  return results;
}
