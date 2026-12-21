/**
 * Stage 1 Data-Driven Enemy Templates & Floor Encounters.
 * Biome 1: Глубины Копателей (Floors 1–4 vertical slice).
 */

export const BIOME_NAME = 'Глубины Копателей';

/**
 * @typedef {'amber' | 'red'} TelegraphType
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

/**
 * @typedef {Object} EnemyTemplate
 * @property {string} id
 * @property {string} name
 * @property {'slime' | 'mole' | 'automaton' | 'boss'} visual
 * @property {number} maxHp
 * @property {boolean} [isBoss]
 * @property {number} radius
 * @property {number} initialDelayMs
 * @property {MoveDef[]} pattern
 * @property {MoveDef[]} [phase2Pattern]
 */

/** @type {Record<string, EnemyTemplate>} */
export const ENEMY_TEMPLATES = {
  slime: {
    id: 'slime',
    name: 'Пещерный слизень',
    visual: 'slime',
    maxHp: 75,
    radius: 30,
    initialDelayMs: 1100,
    pattern: [
      {
        id: 'slime_lunge',
        name: 'Бросок слизи',
        type: 'amber',
        damage: 14,
        windupMs: 920,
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
    maxHp: 95,
    radius: 32,
    initialDelayMs: 1400,
    pattern: [
      {
        id: 'mole_double_claw',
        name: 'Двойной проход',
        type: 'amber',
        damage: 13,
        windupMs: 880,
        hits: 2,
        comboWindupMs: 560,
        recoveryMs: 1650,
      },
      {
        id: 'mole_jab',
        name: 'Выпад когтем',
        type: 'amber',
        damage: 15,
        windupMs: 780,
        hits: 1,
        recoveryMs: 1250,
      },
    ],
  },

  automaton: {
    id: 'automaton',
    name: 'Ржавый автоматон',
    visual: 'automaton',
    maxHp: 130,
    radius: 36,
    initialDelayMs: 1300,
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
        windupMs: 1550,
        hits: 1,
        recoveryMs: 1750,
      },
    ],
  },

  boss_drill_warden: {
    id: 'boss_drill_warden',
    name: 'Буровой Страж-01',
    visual: 'boss',
    isBoss: true,
    maxHp: 260,
    radius: 48,
    initialDelayMs: 1200,
    pattern: [
      {
        id: 'warden_combo2',
        name: 'Двойной виток',
        type: 'amber',
        damage: 15,
        windupMs: 900,
        hits: 2,
        comboWindupMs: 540,
        recoveryMs: 1450,
      },
      {
        id: 'warden_red_drill',
        name: 'Пробой потолка',
        type: 'red',
        damage: 32,
        windupMs: 1500,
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
        windupMs: 840,
        hits: 3,
        comboWindupMs: 500,
        recoveryMs: 1600,
      },
      {
        id: 'warden_red_drill_p2',
        name: 'Критический бур',
        type: 'red',
        damage: 36,
        windupMs: 1380,
        hits: 1,
        recoveryMs: 1500,
      },
    ],
  },
};

/**
 * Isometric slots for enemies (right-top side of the arena).
 * Shieldbearer stands at vanguard (gx: 1.15, gy: 2.35).
 */
export const FLOOR_ENCOUNTERS = [
  {
    floor: 1,
    title: 'Этаж 1 · Пробуждение щита',
    hint: 'Жми <b>БЛОК</b> в золотой вспышке (0.2с) — идеальный блок сбросит КД и ударит в ответ!',
    enemies: [{ templateId: 'slime', gx: 3.15, gy: 1.55, delayOffsetMs: 0 }],
  },
  {
    floor: 2,
    title: 'Этаж 2 · Серийный ритм',
    hint: '<b>Крот-бурильщик</b> бьёт серией <b>×2</b>! Парируй 1-й удар, чтобы мгновенно отбить 2-й.',
    enemies: [
      { templateId: 'mole', gx: 2.95, gy: 1.25, delayOffsetMs: 0 },
      { templateId: 'slime', gx: 3.65, gy: 2.25, delayOffsetMs: 1350 },
    ],
  },
  {
    floor: 3,
    title: 'Этаж 3 · Пробивная угроза',
    hint: '<b>Красный удар</b> пробивает обычный щит! Сбей <b>Импульсом бура (50%)</b> или парируй в <b>Овердрайве</b>.',
    enemies: [
      { templateId: 'automaton', gx: 3.05, gy: 1.35, delayOffsetMs: 0 },
      { templateId: 'slime', gx: 3.65, gy: 2.35, delayOffsetMs: 1500 },
    ],
  },
  {
    floor: 4,
    title: 'Этаж 4 · Страж Потолка',
    hint: 'На 55% HP <b>Буровой Страж</b> перейдёт во 2-ю фазу с серией <b>×3</b>. Лови ритм!',
    enemies: [{ templateId: 'boss_drill_warden', gx: 3.2, gy: 1.65, delayOffsetMs: 0 }],
  },
];
