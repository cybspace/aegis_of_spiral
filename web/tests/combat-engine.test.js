/**
 * Automated unit tests for Aegis of the Spiral (30-Floor Campaign):
 * - 30 floors across 3 biomes, Solo Boss 1 on Floor 10, Campfire every 10 floors
 * - Always-unlocked lore & Archer's Distress Note (never gated behind choices!)
 * - Campfire Passives: Shieldbearer 3rd skill (Heal vs Extra Dmg) & Archer Lira Bomb Wave (Heal vs Extra Dmg)
 * - Mid-run save/restore, Evolving 1-slot skills, Charge penalty, Synergies & Unison
 */

import { FLOOR_ENCOUNTERS } from '../js/data/encounters.js';
import { getCampfireChoices, STORY_FORKS } from '../js/data/story.js';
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

  test('30-floor campaign structure: 3 biomes, Solo Boss 1 on Floor 10, Campfires at 10/20/30 & always-unlocked lore', () => {
    assert(FLOOR_ENCOUNTERS.length === 30, `Expected 30 floors, got ${FLOOR_ENCOUNTERS.length}`);
    assert(FLOOR_ENCOUNTERS[9].isBoss && FLOOR_ENCOUNTERS[9].isCampfireAfter, 'Floor 10 must be Boss 1 + Campfire');
    assert(FLOOR_ENCOUNTERS[19].isBoss && FLOOR_ENCOUNTERS[19].isCampfireAfter, 'Floor 20 must be Boss 2 + Campfire');
    assert(FLOOR_ENCOUNTERS[29].isBoss && FLOOR_ENCOUNTERS[29].isCampfireAfter, 'Floor 30 must be Boss 3 + Campfire');

    // No companion forks before Floor 10 -> Boss 1 is always fought SOLO!
    for (let i = 0; i < 10; i++) {
      assert(!FLOOR_ENCOUNTERS[i].forkId, `Floor ${i + 1} should not recruit allies before Boss 1`);
    }

    // Archer Lira fork has alwaysUnlockPageId so the distress note ALWAYS unlocks regardless of route!
    assert(STORY_FORKS.fork_lira.alwaysUnlockPageId === 'note_lira', 'Archer note must always unlock');
    for (const fork of Object.values(STORY_FORKS)) {
      for (const ch of fork.choices) {
        assert(!ch.pageOnClear, 'Fork choices must never gate lore behind skipping rescue');
      }
    }
  });

  test('Campfire Passives: Shieldbearer 3rd skill (Overdrive) Heal vs Extra Damage', () => {
    // Campfire 1 offers Shieldbearer Overdrive Heal vs Extra Damage
    const c1 = getCampfireChoices(10, new Set(), new Set());
    const ids = c1.map((c) => c.id);
    assert(ids.includes('shield_overdrive_heal') && ids.includes('shield_overdrive_dmg'), 'Floor 10 must offer both Shieldbearer passives');

    // Test Heal passive
    const eHeal = new CombatEngine({ seed: 'cf_h' });
    eHeal.loadFloor(10, { fullReset: true });
    eHeal.applyCampfirePassive('shield_overdrive_heal');
    eHeal.startCombat();
    eHeal.hero.hp = 60;
    eHeal.hero.spiral = 100;
    const odH = eHeal.pressOverdrive();
    assert(odH.healed === BALANCE.overdriveHealActivation, `Expected Overdrive heal=${BALANCE.overdriveHealActivation}, got ${odH.healed}`);
    assert(eHeal.hero.hp === 60 + BALANCE.overdriveHealActivation, 'Hero HP must increase on Overdrive Heal');

    // Test Extra Damage passive
    const eDmg = new CombatEngine({ seed: 'cf_d' });
    eDmg.loadFloor(10, { fullReset: true });
    eDmg.applyCampfirePassive('shield_overdrive_dmg');
    eDmg.startCombat();
    eDmg.hero.spiral = 100;
    const odD = eDmg.pressOverdrive();
    assert(
      odD.pulseDamage === Math.round(BALANCE.overdrivePulseDamage * BALANCE.overdriveDmgPulseMult),
      'Overdrive Damage passive must multiply pulse damage by 2.5x',
    );
  });

  test('Campfire Passives: Archer Lira Bomb Wave Heal vs Extra Damage', () => {
    const c2 = getCampfireChoices(20, new Set(['lira']), new Set(['shield_overdrive_heal']));
    const ids = c2.map((c) => c.id);
    assert(ids.includes('lira_mine_heal') && ids.includes('lira_mine_dmg'), 'Floor 20 must offer both Lira bomb passives');

    // Test Lira Healing Bomb Wave
    const eH = new CombatEngine({ seed: 'lm_h', unlockAllCompanions: true });
    eH.loadFloor(11, { fullReset: true });
    eH.applyCampfirePassive('lira_mine_heal');
    eH.startCombat();
    eH.hero.hp = 60;
    eH.companions.lira.charge = 100;
    eH.castCompanion('lira'); // plants mine on enemies[0]
    const attacker = eH.enemies[0];
    assert(advanceUntil(eH, () => attacker.state === 'windup' && attacker.telegraph?.remainingMs <= 120), 'Attacker windup');
    eH.pressBlock();
    assert(eH.hero.hp === 60 + BALANCE.liraMineHealSuper, `Expected HP=${60 + BALANCE.liraMineHealSuper}, got ${eH.hero.hp}`);

    // Test Lira Extra Damage Bomb Wave
    const eD = new CombatEngine({ seed: 'lm_d', unlockAllCompanions: true });
    eD.loadFloor(11, { fullReset: true });
    eD.applyCampfirePassive('lira_mine_dmg');
    eD.startCombat();
    const hpBefore = eD.enemies[1].hp;
    eD.companions.lira.charge = 100;
    eD.castCompanion('lira');
    const att2 = eD.enemies[0];
    assert(advanceUntil(eD, () => att2.state === 'windup' && att2.telegraph?.remainingMs <= 120), 'Attacker2 windup');
    eD.pressBlock();
    const expectedBlast = Math.round(BALANCE.mineBaseDamage * BALANCE.mineDetonateMult * BALANCE.liraMineDmgBonus);
    assert(hpBefore - eD.enemies[1].hp >= expectedBlast, 'Lira bomb damage passive must deal +60% blast damage');
  });

  test('Story Fork 12: Rescuing Archer Lira recruits her; skipping leads to harder enemies + solo perk', () => {
    const [rescueChoice, hardChoice] = STORY_FORKS.fork_lira.choices;

    const eRescue = new CombatEngine({ seed: 'f_a' });
    eRescue.applyForkChoice(11, rescueChoice);
    assert(eRescue.companions.lira.unlocked, 'Rescuing Lira unlocks her');
    const normalHp = eRescue.enemies[0].maxHp;

    const eHard = new CombatEngine({ seed: 'f_b' });
    eHard.applyForkChoice(11, hardChoice);
    assert(!eHard.companions.lira.unlocked, 'Skipping rescue leaves Lira locked');
    assert(eHard.enemies[0].maxHp > normalHp, 'Hard route increases enemy HP');
    assert(eHard.hero.maxHp === BALANCE.maxHp + 20, 'Hard route grants +20 max HP');
  });

  test('Mid-run exportRunState & importRunState preserves floor, recruited allies, passives & HP', () => {
    const e1 = new CombatEngine({ seed: 'save_1' });
    e1.applyCampfirePassive('shield_overdrive_dmg');
    e1.applyForkChoice(11, STORY_FORKS.fork_lira.choices[0]);
    e1.hero.hp = 77;
    e1.hero.spiral = 65;
    const snap = e1.exportRunState(12);

    const e2 = new CombatEngine({ seed: 'fresh' });
    assert(e2.importRunState(snap), 'Import must succeed');
    assert(e2.floorIndex === 12, 'Floor index restored');
    assert(e2.hero.hp === 77 && e2.hero.spiral === 65, 'HP & Spiral restored');
    assert(e2.companions.lira.unlocked, 'Recruited Lira restored');
    assert(e2.hasPassive('shield_overdrive_dmg'), 'Owned campfire passive restored');
  });

  test('Perfect Guard, Charge penalty on missed hit & 1-slot Tier 1 -> Tier 2 evolution', () => {
    const engine = new CombatEngine({ seed: 't_pen', unlockAllCompanions: true });
    engine.startCombat();
    const slime = engine.enemies[0];

    engine.companions.lira.charge = 60;
    assert(advanceUntil(engine, () => slime.state === 'windup'), 'Windup');
    assert(advanceUntil(engine, () => slime.state === 'idle'), 'Hit resolved');
    assert(engine.companions.lira.charge === 60 - BALANCE.chargePenaltyOnHit, 'Missed hit drops charge');

    engine.companions.lira.charge = 70;
    assert(advanceUntil(engine, () => slime.state === 'windup' && slime.telegraph?.remainingMs <= 120), 'Window');
    engine.pressBlock();
    assert(engine.getCompanionActiveSkill('lira').tier === 2, 'Perfect Guard evolves Lira to Tier 2');
  });

  test('Synergy Prism Split, Unison Shadow Step, Purple Reflect & Frost 0.6x slow', () => {
    const engine = new CombatEngine({ seed: 't_syn', unlockAllCompanions: true });
    engine.loadFloor(16, { fullReset: true }); // Automaton + Rune Mage
    engine.startCombat();
    const auto = engine.enemies[0];
    const mage = engine.enemies[1];

    // Prism + Lira arrow split
    engine.castCompanion('elias');
    const arrow = engine.castCompanion('lira');
    assert(arrow.prismSplit === true, 'Arrow splits through Prism');

    // Unison Block -> Ren Shadow Step
    engine.companions.ren.charge = 100;
    assert(advanceUntil(engine, () => auto.state === 'windup' && auto.telegraph?.remainingMs <= 120), 'Auto attack');
    engine.pressBlock();
    assert(engine.isCompanionUnisonReady('ren'), 'Unison window open');
    const step = engine.castCompanion('ren');
    assert(step.unison === true && engine.companions.ren.charge === BALANCE.unisonChargeRefund, 'Unison refunds 50%');

    // Frost slow
    engine.companions.elias.charge = 100;
    assert(engine.castCompanion('elias').skillId === 'frost_chains', 'Elias Frost Chains');
    assert(engine.getEnemyTimeScale() === BALANCE.frostTimeScale, 'Enemy slowed to 0.6x');

    // Purple reflect
    mage.actionTimerMs = 10;
    assert(advanceUntil(engine, () => mage.state === 'windup' && mage.telegraph?.type === 'purple' && mage.telegraph.remainingMs <= 100), 'Purple');
    assert(engine.pressBlock().isPurpleReflect === true, 'Purple reflected');
  });

  test('CodexStore & TutorialManager work cleanly', () => {
    const r1 = createRng('AEGIS-30');
    const r2 = createRng('AEGIS-30');
    assert(r1() === r2() && getDailySeed(new Date(Date.UTC(2026, 11, 21))) === 'AEGIS-2026-12-21', 'RNG/Daily ok');

    const store = new CodexStore();
    store.unlocked.clear();
    assert(store.unlockPage('note_lira') === true && store.hasPage('note_lira'), 'Codex stores note_lira');

    const tm = new TutorialManager();
    tm.resetForReplay();
    assert(tm.trigger('lira_basic')?.actionType === 'companion:lira', 'Tutorial step ok');
    assert(tm.completeIfMatches('companion:lira'), 'Tutorial completion ok');
  });

  return results;
}
