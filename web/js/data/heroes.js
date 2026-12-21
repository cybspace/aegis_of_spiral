/**
 * Companion Roster, Active Skills (2 per hero), Passives, and Synergy Definitions.
 * Follows GDD rule: stationary isometric JRPG formation + 1-2 active skills + passive per hero.
 */

export const HERO_FORMATION = Object.freeze({
  shieldbearer: { gx: 1.45, gy: 2.35 },
  kira: { gx: 0.55, gy: 1.55 },
  elias: { gx: 0.45, gy: 2.55 },
  ren: { gx: 0.95, gy: 3.35 },
});

/**
 * @typedef {Object} SkillDef
 * @property {string} id
 * @property {string} heroId
 * @property {string} name
 * @property {string} shortName
 * @property {string} icon
 * @property {string} keyHint
 * @property {number} cooldownMs
 * @property {string} summary
 * @property {string} [unisonWith]
 */

/**
 * @typedef {Object} CompanionDef
 * @property {string} id
 * @property {string} name
 * @property {string} role
 * @property {string} accent
 * @property {number} unlockFloor
 * @property {string} spriteIdle
 * @property {string} spriteCast
 * @property {{ gx: number, gy: number }} pos
 * @property {{ id: string, name: string, icon: string, summary: string }} passive
 * @property {SkillDef[]} skills
 */

/** @type {CompanionDef[]} */
export const COMPANIONS = [
  {
    id: 'kira',
    name: 'Кира',
    role: 'Спиральный механик',
    accent: '#fb923c',
    unlockFloor: 2,
    spriteIdle: 'kira_idle',
    spriteCast: 'kira_cast',
    pos: HERO_FORMATION.kira,
    passive: {
      id: 'core_overheat',
      name: 'Перегрев ядра',
      icon: '⚡',
      summary: 'Каждый 3-й скилл отряда наносит +45% урона, но уходит в КД на 20% дольше.',
    },
    skills: [
      {
        id: 'spiral_mine',
        heroId: 'kira',
        name: 'Спиральный заряд',
        shortName: 'Мина',
        icon: '💣',
        keyHint: '1',
        cooldownMs: 7000,
        summary: 'Вешает мину на цель (взрыв через 3с). Идеальный блок мгновенно детонирует её по всем + оглушение!',
      },
      {
        id: 'harpoon_drill',
        heroId: 'kira',
        name: 'Гарпун-бур',
        shortName: 'Гарпун',
        icon: '🔩',
        keyHint: '2',
        cooldownMs: 11000,
        summary: 'Урон + пробитие брони (-40% на 6с). Через Призму бьёт всех врагов! Unison с Жатвой.',
        unisonWith: 'harvest',
      },
    ],
  },
  {
    id: 'ren',
    name: 'Рен',
    role: 'Зверолюд-ассасин',
    accent: '#f87171',
    unlockFloor: 3,
    spriteIdle: 'ren_idle',
    spriteCast: 'ren_cast',
    pos: HERO_FORMATION.ren,
    passive: {
      id: 'ragged_rhythm',
      name: 'Рваный ритм',
      icon: '🩸',
      summary: 'Каждый Идеальный блок Щитоносца вызывает бонусный выпад Рена (+1 стак Кровотечения).',
    },
    skills: [
      {
        id: 'shadow_step',
        heroId: 'ren',
        name: 'Теневой шаг',
        shortName: 'Шаг',
        icon: '🗡',
        keyHint: '3',
        cooldownMs: 8000,
        summary: 'Сбивает КРАСНЫЙ каст + 2 Кровотечения. Unison с Блоком (0.5с) → Трамплин ×2 крит!',
        unisonWith: 'block',
      },
      {
        id: 'harvest',
        heroId: 'ren',
        name: 'Жатва',
        shortName: 'Жатва',
        icon: '☠',
        keyHint: '4',
        cooldownMs: 14000,
        summary: 'Взрывает все дебаффы цели (экспоненциальный урон за стаки). Unison с Гарпуном!',
        unisonWith: 'harpoon_drill',
      },
    ],
  },
  {
    id: 'elias',
    name: 'Элиас',
    role: 'Маг Иштар',
    accent: '#38bdf8',
    unlockFloor: 4,
    spriteIdle: 'elias_idle',
    spriteCast: 'elias_cast',
    pos: HERO_FORMATION.elias,
    passive: {
      id: 'ishtar_light',
      name: 'Свет Иштар',
      icon: '✦',
      summary: 'Каждые 3 Идеальных блока (или при Unison) восстанавливает +10 HP Бастиона и снимает оглушение с союзника.',
    },
    skills: [
      {
        id: 'crystal_prism',
        heroId: 'elias',
        name: 'Кристальная призма',
        shortName: 'Призма',
        icon: '💎',
        keyHint: '5',
        cooldownMs: 10000,
        summary: 'Ставит призму на 6с: Гарпун-бур и отражённые фиолетовые лучи расщепляются по ВСЕМ врагам!',
      },
      {
        id: 'frost_chains',
        heroId: 'elias',
        name: 'Ледяные оковы',
        shortName: 'Лёд',
        icon: '❄',
        keyHint: '6',
        cooldownMs: 13000,
        summary: 'Замедляет врагов и их телеграфы на 40% на 5с — упрощает серии ×2/×3 и вешает дебафф для Жатвы.',
      },
    ],
  },
];

export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));

export const SKILL_BY_ID = Object.fromEntries(
  COMPANIONS.flatMap((c) => c.skills.map((s) => [s.id, s])),
);
