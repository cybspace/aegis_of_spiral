/**
 * Data-Driven Enemy Templates & 4-Floor Biome 1 Encounters.
 * Biome 1: Изумрудный Перевал (highland forest & mountain ridge clearing).
 */

export const BIOME_NAME = 'Изумрудный Перевал';

/** @type {Record<string, any>} */
export const ENEMY_TEMPLATES = {
  slime: {
    id: 'slime',
    name: 'Лесной слизень',
    visual: 'slime',
    sprite: 'slime_idle',
    maxHp: 74,
    radius: 30,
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
    name: 'Горный крот-бур',
    visual: 'mole',
    sprite: 'mole_idle',
    maxHp: 118,
    radius: 32,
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
    maxHp: 160,
    radius: 36,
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
    maxHp: 115,
    radius: 32,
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
    maxHp: 350,
    radius: 48,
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
    title: 'Этаж 1 · Лесная поляна',
    joinedCompanion: null,
    hint: 'Лови <b>золотую вспышку (0.2с)</b> — <b>Идеальный блок</b> сбросит КД и ударит в ответ!',
    enemies: [{ templateId: 'slime', gx: 3.25, gy: 1.75, delayOffsetMs: 0 }],
  },
  {
    floor: 2,
    title: 'Этаж 2 · Боковой грот / Подъём',
    joinedCompanion: 'lira',
    hint: 'Бей <b>стрелами Лиры</b> и парируй, чтобы зарядить <b>Взрывную мину</b>! Пропуск удара сбрасывает заряд.',
    enemies: [
      { templateId: 'mole', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
      { templateId: 'slime', gx: 3.75, gy: 2.35, delayOffsetMs: 1400 },
    ],
  },
  {
    floor: 3,
    title: 'Этаж 3 · Рен в строю',
    joinedCompanion: 'ren',
    hint: 'Накопи заряд Рена до <b>Теневого шага</b>, чтобы сбивать <b>красный каст</b> и ловить <b>UNISON</b>!',
    enemies: [
      { templateId: 'automaton', gx: 2.95, gy: 1.35, delayOffsetMs: 0 },
      { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1600 },
    ],
  },
  {
    floor: 4,
    title: 'Этаж 4 · Элиас и Страж',
    joinedCompanion: 'elias',
    hint: '<b>Призма Элиаса</b> расщепляет Гарпун и отражённые лучи, а на 100% заряда меняется на <b>Заморозку</b>!',
    enemies: [
      { templateId: 'boss_drill_warden', gx: 3.05, gy: 1.5, delayOffsetMs: 0 },
      { templateId: 'rune_mage', gx: 3.85, gy: 2.55, delayOffsetMs: 2100 },
    ],
  },
];
