/**
 * Data-Driven Enemy Templates & 4-Floor Biome 1 Encounters.
 * Biome 1: Глубины Копателей (with progressive companion recruitment:
 * Floor 1 = Solo, Floor 2 = +Kira, Floor 3 = +Ren, Floor 4 = +Elias & Boss).
 */

export const BIOME_NAME = 'Глубины Копателей';

/**
 * @typedef {'amber' | 'red' | 'purple'} TelegraphType
 *
 * @typedef {Object} MoveDef
 * @property {string} id
 * @property {string} name
 * @property {TelegraphType} type
 * @property {number} damage
 * @property {number} windupMs
 * @property {number} hits
 * @property {number} [comboWindupMs]
 * @property {number} recoveryMs
 */

/** @type {Record<string, any>} */
export const ENEMY_TEMPLATES = {
  slime: {
    id: 'slime',
    name: 'Пещерный слизень',
    visual: 'slime',
    sprite: 'slime_idle',
    maxHp: 72,
    radius: 28,
    initialDelayMs: 1100,
    pattern: [
      {
        id: 'slime_lunge',
        name: 'Бросок слизи',
        type: 'amber',
        damage: 14,
        windupMs: 940,
        hits: 1,
        recoveryMs: 1250,
      },
      {
        id: 'slime_slam',
        name: 'Тяжёлый шлепок',
        type: 'amber',
        damage: 17,
        windupMs: 1080,
        hits: 1,
        recoveryMs: 1350,
      },
    ],
  },

  mole: {
    id: 'mole',
    name: 'Крот-бурильщик',
    visual: 'mole',
    sprite: 'mole_idle',
    maxHp: 115,
    radius: 30,
    initialDelayMs: 1450,
    pattern: [
      {
        id: 'mole_double_claw',
        name: 'Двойной проход',
        type: 'amber',
        damage: 13,
        windupMs: 900,
        hits: 2,
        comboWindupMs: 560,
        recoveryMs: 1650,
      },
      {
        id: 'mole_jab',
        name: 'Выпад когтем',
        type: 'amber',
        damage: 15,
        windupMs: 800,
        hits: 1,
        recoveryMs: 1250,
      },
    ],
  },

  automaton: {
    id: 'automaton',
    name: 'Ржавый автоматон',
    visual: 'automaton',
    sprite: 'automaton_idle',
    maxHp: 155,
    radius: 34,
    initialDelayMs: 1350,
    pattern: [
      {
        id: 'auto_hammer',
        name: 'Удар поршнем',
        type: 'amber',
        damage: 16,
        windupMs: 960,
        hits: 1,
        recoveryMs: 1300,
      },
      {
        id: 'auto_overcharge',
        name: 'Красный пробой',
        type: 'red',
        damage: 28,
        windupMs: 1580,
        hits: 1,
        recoveryMs: 1750,
      },
    ],
  },

  rune_mage: {
    id: 'rune_mage',
    name: 'Рунический страж',
    visual: 'rune_mage',
    sprite: 'rune_mage_idle',
    maxHp: 110,
    radius: 30,
    initialDelayMs: 1900,
    pattern: [
      {
        id: 'rune_bolt',
        name: 'Луч по тылу',
        type: 'purple',
        damage: 16,
        windupMs: 1280,
        hits: 1,
        recoveryMs: 2100,
      },
      {
        id: 'rune_pulse',
        name: 'Рунический разряд',
        type: 'amber',
        damage: 14,
        windupMs: 940,
        hits: 1,
        recoveryMs: 1450,
      },
    ],
  },

  boss_drill_warden: {
    id: 'boss_drill_warden',
    name: 'Буровой Страж-01',
    visual: 'boss',
    sprite: 'boss_p1',
    spriteP2: 'boss_p2',
    isBoss: true,
    maxHp: 340,
    radius: 44,
    initialDelayMs: 1250,
    pattern: [
      {
        id: 'warden_combo2',
        name: 'Двойной виток',
        type: 'amber',
        damage: 15,
        windupMs: 920,
        hits: 2,
        comboWindupMs: 540,
        recoveryMs: 1450,
      },
      {
        id: 'warden_red_drill',
        name: 'Пробой потолка',
        type: 'red',
        damage: 32,
        windupMs: 1540,
        hits: 1,
        recoveryMs: 1650,
      },
    ],
    phase2Pattern: [
      {
        id: 'warden_combo3',
        name: 'Спиральный шквал ×3',
        type: 'amber',
        damage: 14,
        windupMs: 860,
        hits: 3,
        comboWindupMs: 510,
        recoveryMs: 1650,
      },
      {
        id: 'warden_red_drill_p2',
        name: 'Критический бур',
        type: 'red',
        damage: 36,
        windupMs: 1420,
        hits: 1,
        recoveryMs: 1500,
      },
    ],
  },
};

export const FLOOR_ENCOUNTERS = [
  {
    floor: 1,
    title: 'Этаж 1 · Пробуждение щита',
    joinedCompanion: null,
    hint: 'Лови <b>золотую вспышку (0.2с)</b> — <b>Идеальный блок</b> сбросит КД и ударит в ответ!',
    enemies: [{ templateId: 'slime', gx: 3.2, gy: 1.75, delayOffsetMs: 0 }],
  },
  {
    floor: 2,
    title: 'Этаж 2 · Присоединилась Кира!',
    joinedCompanion: 'kira',
    hint: 'Вешай <b>Мину Киры</b> и взрывай её <b>Идеальным блоком</b> по всем! Удерживай кнопку навыка для описания.',
    enemies: [
      { templateId: 'mole', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
      { templateId: 'slime', gx: 3.7, gy: 2.35, delayOffsetMs: 1400 },
    ],
  },
  {
    floor: 3,
    title: 'Этаж 3 · Присоединился Рен!',
    joinedCompanion: 'ren',
    hint: '<b>Теневой шаг</b> сбивает <b>красный каст</b>! После Идеального блока лови золотой <b>UNISON</b> на Шаге!',
    enemies: [
      { templateId: 'automaton', gx: 2.95, gy: 1.35, delayOffsetMs: 0 },
      { templateId: 'rune_mage', gx: 3.75, gy: 2.4, delayOffsetMs: 1600 },
    ],
  },
  {
    floor: 4,
    title: 'Этаж 4 · Элиас и Страж Потолка',
    joinedCompanion: 'elias',
    hint: 'Ставь <b>Призму</b> под Гарпун/отражение фиолетовых лучей и замедляй <b>Льдом</b> серию ×3 босса!',
    enemies: [
      { templateId: 'boss_drill_warden', gx: 3.0, gy: 1.5, delayOffsetMs: 0 },
      { templateId: 'rune_mage', gx: 3.85, gy: 2.55, delayOffsetMs: 2100 },
    ],
  },
];
