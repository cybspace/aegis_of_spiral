/**
 * Companion Roster with Evolving Single-Slot Skills (Tier 1 Basic -> Charge -> Tier 2 Evolved)
 * + Passives. Pure pixel-art pictograms (zero text labels on skill buttons!).
 */

export const HERO_FORMATION = Object.freeze({
  shieldbearer: { gx: 1.5, gy: 2.35 },
  kira: { gx: 0.55, gy: 1.5 },
  elias: { gx: 0.45, gy: 2.55 },
  ren: { gx: 0.95, gy: 3.45 },
});

/** @type {any[]} */
export const COMPANIONS = [
  {
    id: 'kira',
    name: 'Кира',
    role: 'Спиральный механик',
    accent: '#fb923c',
    keyHint: '1',
    unlockFloor: 2,
    spriteIdle: 'kira_idle',
    spriteCast: 'kira_cast',
    pos: HERO_FORMATION.kira,
    passive: {
      id: 'core_overheat',
      name: 'Перегрев ядра',
      summary: 'Каждый 3-й навык отряда наносит +45% урона.',
    },
    basicSkill: {
      id: 'harpoon_shot',
      name: 'Гарпун-выстрел (Базовый)',
      iconKey: 'icon_harpoon',
      cooldownMs: 4500,
      summary: 'Быстрый выстрел: пробивает броню (-40% на 5с) и копит +30% заряда. Через Призму бьёт всех!',
    },
    evolvedSkill: {
      id: 'spiral_mine',
      name: 'Спиральная мина (100% заряда)',
      iconKey: 'icon_mine',
      summary: 'Вешает мину на цель. Идеальный блок мгновенно детонирует её по ВСЕМ врагам с оглушением!',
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
      summary: 'Сбивает КРАСНЫЙ каст и взрывает все стаки дебаффов! После Идеального блока (0.5с) → UNISON ×1.8 и возврат 50% заряда!',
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
      summary: 'Ставит Призму на 6с: Гарпун Киры и отражённые фиолетовые лучи бьют ВСЕХ врагов (+30% заряда).',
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
