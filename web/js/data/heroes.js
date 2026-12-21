/**
 * Companion Roster with Evolving Single-Slot Skills (Tier 1 Basic -> Charge -> Tier 2 Evolved).
 * Slot 1: Лира (Лучница — спасается в сюжетной развилке после Этажа 1!)
 * Slot 2: Рен (Беглый ассасин — развилка после Этажа 2)
 * Slot 3: Элиас (Маг Иштар — развилка перед Боссом)
 */

export const HERO_FORMATION = Object.freeze({
  shieldbearer: { gx: 1.72, gy: 2.35 },
  lira: { gx: 0.92, gy: 1.45 },
  elias: { gx: 0.34, gy: 1.75 },
  ren: { gx: 1.2, gy: 3.35 },
});

/** @type {any[]} */
export const COMPANIONS = [
  {
    id: 'lira',
    name: 'Лира',
    role: 'Лучница-следопыт',
    accent: '#4ade80',
    keyHint: '1',
    unlockFloor: 2,
    spriteIdle: 'lira_idle',
    spriteCast: 'lira_cast',
    pos: HERO_FORMATION.lira,
    passive: {
      id: 'keen_focus',
      name: 'Меткий ритм',
      summary: 'Каждый 3-й навык отряда наносит +45% урона.',
    },
    basicSkill: {
      id: 'pierce_arrow',
      name: 'Пронзающая стрела (Базовый)',
      iconKey: 'icon_arrow',
      cooldownMs: 4500,
      summary: 'Быстрый выстрел: пробивает броню (-40% на 5.5с) и копит +30% заряда. Через Призму бьёт всех!',
    },
    evolvedSkill: {
      id: 'spiral_mine',
      name: 'Взрывная стрела-мина (100% заряда)',
      iconKey: 'icon_mine',
      summary: 'Вешает заряд на цель. Идеальный блок мгновенно детонирует его по ВСЕМ врагам с оглушением!',
    },
  },
  {
    id: 'ren',
    name: 'Рен',
    role: 'Зверолюд-ассасин',
    accent: '#f87171',
    keyHint: '2',
    unlockFloor: 3,
    spriteIdle: 'ren_idle',
    spriteCast: 'ren_cast',
    pos: HERO_FORMATION.ren,
    passive: {
      id: 'ragged_rhythm',
      name: 'Рваный ритм',
      summary: 'Каждый Идеальный блок вызывает бонусный выпад Рена (+1 стак Кровотечения).',
    },
    basicSkill: {
      id: 'bleed_slash',
      name: 'Рваный выпад (Базовый)',
      iconKey: 'icon_slash',
      cooldownMs: 4000,
      summary: 'Быстрый порез: накладывает +2 стака Кровотечения и копит +30% заряда.',
    },
    evolvedSkill: {
      id: 'shadow_step',
      name: 'Теневой шаг (100% заряда)',
      iconKey: 'icon_shadow_step',
      summary: 'Сбивает КРАСНЫЙ каст и взрывает стаки дебаффов! После Идеального блока (0.5с) → UNISON ×1.8 и возврат 50% заряда!',
    },
  },
  {
    id: 'elias',
    name: 'Элиас',
    role: 'Маг Иштар',
    accent: '#38bdf8',
    keyHint: '3',
    unlockFloor: 4,
    spriteIdle: 'elias_idle',
    spriteCast: 'elias_cast',
    pos: HERO_FORMATION.elias,
    passive: {
      id: 'ishtar_light',
      name: 'Свет Иштар',
      summary: 'Каждые 3 Идеальных блока (или Unison) лечат +10 HP Бастиона и снимают оглушение с союзника.',
    },
    basicSkill: {
      id: 'crystal_prism',
      name: 'Кристальная призма (Базовый)',
      iconKey: 'icon_prism',
      cooldownMs: 5000,
      summary: 'Ставит Призму на 6с: стрелы Лиры и отражённые фиолетовые лучи бьют ВСЕХ врагов (+30% заряда).',
    },
    evolvedSkill: {
      id: 'frost_chains',
      name: 'Ледяные оковы (100% заряда)',
      iconKey: 'icon_frost',
      summary: 'Замедляет врагов и их телеграфы на 40% на 5.5с (спасает от серии ×3) и лечит +10 HP!',
    },
  },
];

export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));
