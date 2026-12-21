/**
 * 30-Floor Tower Campaign (3 Biomes x 10 Floors) with Paced Lore,
 * Solo Boss 1 (Floor 10), Branching Companion Recruits (Floors 12, 17, 23),
 * and Campfire Passive Upgrades every 10 Floors (10, 20, 30).
 */

export const BIOMES = {
  forest: {
    id: 'forest',
    name: 'Изумрудный Перевал',
    floors: [1, 10],
    themeKey: 'forest',
  },
  foundry: {
    id: 'foundry',
    name: 'Цех Спиральных Големов',
    floors: [11, 20],
    themeKey: 'foundry',
  },
  gardens: {
    id: 'gardens',
    name: 'Сады Ложного Неба',
    floors: [21, 30],
    themeKey: 'gardens',
  },
};

/** @type {Record<string, any>} */
export const ENEMY_TEMPLATES = {
  slime: {
    id: 'slime',
    name: 'Лесной слизень',
    visual: 'slime',
    sprite: 'slime_idle',
    maxHp: 68,
    radius: 30,
    initialDelayMs: 1100,
    pattern: [
      { id: 'slime_lunge', name: 'Бросок слизи', type: 'amber', damage: 13, windupMs: 960, hits: 1, recoveryMs: 1250 },
      { id: 'slime_slam', name: 'Тяжёлый шлепок', type: 'amber', damage: 16, windupMs: 1080, hits: 1, recoveryMs: 1350 },
    ],
  },
  mole: {
    id: 'mole',
    name: 'Горный крот-бур',
    visual: 'mole',
    sprite: 'mole_idle',
    maxHp: 102,
    radius: 32,
    initialDelayMs: 1350,
    pattern: [
      { id: 'mole_double', name: 'Двойной проход', type: 'amber', damage: 12, windupMs: 920, hits: 2, comboWindupMs: 560, recoveryMs: 1650 },
      { id: 'mole_jab', name: 'Выпад когтем', type: 'amber', damage: 14, windupMs: 840, hits: 1, recoveryMs: 1250 },
    ],
  },
  automaton: {
    id: 'automaton',
    name: 'Ржавый автоматон',
    visual: 'automaton',
    sprite: 'automaton_idle',
    maxHp: 138,
    radius: 36,
    initialDelayMs: 1350,
    pattern: [
      { id: 'auto_hammer', name: 'Удар поршнем', type: 'amber', damage: 15, windupMs: 960, hits: 1, recoveryMs: 1300 },
      { id: 'auto_red', name: 'Красный пробой', type: 'red', damage: 25, windupMs: 1620, hits: 1, recoveryMs: 1750 },
    ],
  },
  rune_mage: {
    id: 'rune_mage',
    name: 'Рунический страж',
    visual: 'rune_mage',
    sprite: 'rune_mage_idle',
    maxHp: 118,
    radius: 32,
    initialDelayMs: 1800,
    pattern: [
      { id: 'rune_bolt', name: 'Луч по тылу', type: 'purple', damage: 15, windupMs: 1300, hits: 1, recoveryMs: 2100 },
      { id: 'rune_pulse', name: 'Рунический разряд', type: 'amber', damage: 14, windupMs: 940, hits: 1, recoveryMs: 1450 },
    ],
  },
  sky_knight: {
    id: 'sky_knight',
    name: 'Рыцарь Иштар',
    visual: 'sky_knight',
    sprite: 'sky_knight_idle',
    maxHp: 175,
    radius: 36,
    initialDelayMs: 1250,
    pattern: [
      { id: 'knight_combo2', name: 'Двойной выпад', type: 'amber', damage: 15, windupMs: 880, hits: 2, comboWindupMs: 520, recoveryMs: 1500 },
      { id: 'knight_red', name: 'Копьё Солнца', type: 'red', damage: 30, windupMs: 1480, hits: 1, recoveryMs: 1650 },
    ],
  },
  // Boss 1 (Floor 10) — tuned specifically for SOLO Shieldbearer!
  boss_drill_warden: {
    id: 'boss_drill_warden',
    name: 'Буровой Страж-01',
    visual: 'boss',
    sprite: 'boss_p1',
    spriteP2: 'boss_p2',
    isBoss: true,
    maxHp: 245,
    radius: 48,
    initialDelayMs: 1300,
    pattern: [
      { id: 'warden_slam', name: 'Поршневой удар', type: 'amber', damage: 15, windupMs: 940, hits: 1, recoveryMs: 1250 },
      { id: 'warden_combo2', name: 'Двойной виток', type: 'amber', damage: 13, windupMs: 920, hits: 2, comboWindupMs: 560, recoveryMs: 1550 },
      { id: 'warden_red', name: 'Пробой потолка', type: 'red', damage: 26, windupMs: 1620, hits: 1, recoveryMs: 1700 },
    ],
    phase2Pattern: [
      { id: 'warden_combo3', name: 'Спиральный шквал ×3', type: 'amber', damage: 12, windupMs: 880, hits: 3, comboWindupMs: 530, recoveryMs: 1650 },
      { id: 'warden_red2', name: 'Критический бур', type: 'red', damage: 29, windupMs: 1500, hits: 1, recoveryMs: 1550 },
    ],
  },
  // Boss 2 (Floor 20) — Foundry Golem
  boss_synchro_golem: {
    id: 'boss_synchro_golem',
    name: 'Синхро-Голем II',
    visual: 'boss',
    sprite: 'boss_p1',
    spriteP2: 'boss_p2',
    isBoss: true,
    maxHp: 420,
    radius: 50,
    initialDelayMs: 1250,
    pattern: [
      { id: 'syn_combo2', name: 'Бронзовый пресс ×2', type: 'amber', damage: 17, windupMs: 880, hits: 2, comboWindupMs: 530, recoveryMs: 1450 },
      { id: 'syn_purple', name: 'Дуговой разряд', type: 'purple', damage: 18, windupMs: 1220, hits: 1, recoveryMs: 1600 },
      { id: 'syn_red', name: 'Паровой разлом', type: 'red', damage: 34, windupMs: 1480, hits: 1, recoveryMs: 1650 },
    ],
    phase2Pattern: [
      { id: 'syn_combo3', name: 'Шестерённый шквал ×3', type: 'amber', damage: 16, windupMs: 840, hits: 3, comboWindupMs: 490, recoveryMs: 1550 },
      { id: 'syn_red2', name: 'Перегрев котла', type: 'red', damage: 38, windupMs: 1380, hits: 1, recoveryMs: 1500 },
    ],
  },
  // Boss 3 (Floor 30) — Archon of the False Sky
  boss_archon_druaga: {
    id: 'boss_archon_druaga',
    name: 'Архонт Потолка',
    visual: 'boss',
    sprite: 'boss_p2',
    spriteP2: 'boss_p2',
    isBoss: true,
    maxHp: 580,
    radius: 52,
    initialDelayMs: 1200,
    pattern: [
      { id: 'arch_combo3', name: 'Приговор Неба ×3', type: 'amber', damage: 18, windupMs: 850, hits: 3, comboWindupMs: 490, recoveryMs: 1450 },
      { id: 'arch_purple', name: 'Затмение Иштар', type: 'purple', damage: 22, windupMs: 1180, hits: 1, recoveryMs: 1500 },
      { id: 'arch_red', name: 'Колонна Забвения', type: 'red', damage: 42, windupMs: 1400, hits: 1, recoveryMs: 1550 },
    ],
    phase2Pattern: [
      { id: 'arch_combo3_p2', name: 'Спиральный Шторм ×3', type: 'amber', damage: 20, windupMs: 800, hits: 3, comboWindupMs: 460, recoveryMs: 1400 },
      { id: 'arch_purple_p2', name: 'Разлом Купола', type: 'purple', damage: 24, windupMs: 1120, hits: 1, recoveryMs: 1400 },
      { id: 'arch_red_p2', name: 'Финальный Сброс', type: 'red', damage: 46, windupMs: 1320, hits: 1, recoveryMs: 1450 },
    ],
  },
};

/**
 * Helper to generate one of the 30 floors with progressive scaling & distinct biome atmosphere.
 */
function makeFloor(floor, biomeId, title, enemies, opts = {}) {
  const tierScale = 1 + (floor - 1) * 0.045;
  return {
    floor,
    biomeId,
    biomeName: BIOMES[biomeId].name,
    title,
    isBoss: Boolean(opts.isBoss),
    isCampfireAfter: floor === 10 || floor === 20 || floor === 30,
    lorePageId: opts.lorePageId || null,
    forkId: opts.forkId || null,
    hpScale: opts.hpScale ?? Number(tierScale.toFixed(2)),
    dmgScale: opts.dmgScale ?? Number((1 + (floor - 1) * 0.025).toFixed(2)),
    hint: opts.hint || 'Лови <b>золотой ромб (0.2с)</b> — Идеальный блок сбрасывает КД и заряжает напарников!',
    enemies,
  };
}

/**
 * Complete 30-Floor Campaign!
 * - Floors 1-10: Solo Shieldbearer! Boss 1 on Floor 10 is fought ALONE, followed by Campfire I.
 * - Floors 11-20: Foundry Biome. Fork at Floor 12 (Archer Lira's note!), Fork at Floor 17 (Ren). Boss 2 + Campfire II at Floor 20.
 * - Floors 21-30: False Sky Gardens. Fork at Floor 23 (Elias). Final Boss 3 + Campfire III / Victory at Floor 30.
 */
export const FLOOR_ENCOUNTERS = [
  // ==================== BIOME 1: ИЗУМРУДНЫЙ ПЕРЕВАЛ (SOLO 1–10) ====================
  makeFloor(1, 'forest', 'Порог Башни', [
    { templateId: 'slime', gx: 3.25, gy: 1.75, delayOffsetMs: 0 },
  ], { hpScale: 0.9, dmgScale: 0.95, hint: 'Лови <b>золотую вспышку (0.2с)</b> — <b>Идеальный блок</b> сбросит КД и ударит в ответ!' }),

  makeFloor(2, 'forest', 'Заросшая тропа', [
    { templateId: 'slime', gx: 3.0, gy: 1.4, delayOffsetMs: 0 },
    { templateId: 'slime', gx: 3.7, gy: 2.35, delayOffsetMs: 1300 },
  ], { hpScale: 0.92, hint: 'Тапай по врагу на арене, чтобы переключать цель. Ударная волна бьёт сплешом!' }),

  makeFloor(3, 'forest', 'Сосновый склон', [
    { templateId: 'mole', gx: 3.2, gy: 1.65, delayOffsetMs: 0 },
  ], { lorePageId: 'page_1', hint: '<b>Горный крот</b> бьёт серией <b>×2</b>! Парируй 1-й удар, чтобы мгновенно отбить 2-й.' }),

  makeFloor(4, 'forest', 'Каменный брод', [
    { templateId: 'mole', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
    { templateId: 'slime', gx: 3.75, gy: 2.35, delayOffsetMs: 1500 },
  ]),

  makeFloor(5, 'forest', 'Старая застава', [
    { templateId: 'automaton', gx: 3.2, gy: 1.65, delayOffsetMs: 0 },
  ], { hint: '<b>Красный удар</b> пробивает щит! Сбивай <b>Импульсом (50%)</b> или парируй в <b>Овердрайве (100%)</b>.' }),

  makeFloor(6, 'forest', 'Мшистая поляна', [
    { templateId: 'mole', gx: 2.95, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'mole', gx: 3.75, gy: 2.35, delayOffsetMs: 1650 },
  ]),

  makeFloor(7, 'forest', 'Утёс Биосферы', [
    { templateId: 'automaton', gx: 2.95, gy: 1.35, delayOffsetMs: 0 },
    { templateId: 'slime', gx: 3.75, gy: 2.4, delayOffsetMs: 1450 },
  ], { lorePageId: 'page_2' }),

  makeFloor(8, 'forest', 'Корни Колонны', [
    { templateId: 'automaton', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
    { templateId: 'mole', gx: 3.75, gy: 2.35, delayOffsetMs: 1700 },
  ]),

  makeFloor(9, 'forest', 'Врата Стража', [
    { templateId: 'automaton', gx: 2.9, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'automaton', gx: 3.8, gy: 2.4, delayOffsetMs: 1850 },
  ], { hint: 'Последний рубеж перед первым Стражем Потолка — копи Спираль!' }),

  makeFloor(10, 'forest', 'Страж Потолка I', [
    { templateId: 'boss_drill_warden', gx: 3.15, gy: 1.65, delayOffsetMs: 0 },
  ], { isBoss: true, hpScale: 1.0, dmgScale: 1.0, hint: 'Первый босс <b>1 на 1</b>! На 55% HP он ускорится до серии ×3. После победы — <b>Привал</b>!' }),

  // ==================== BIOME 2: ЦЕХ СПИРАЛЬНЫХ ГОЛЕМОВ (11–20) ====================
  makeFloor(11, 'foundry', 'Нижние шестерни', [
    { templateId: 'automaton', gx: 3.0, gy: 1.4, delayOffsetMs: 0 },
    { templateId: 'mole', gx: 3.75, gy: 2.35, delayOffsetMs: 1400 },
  ], { forkId: 'fork_lira', hint: 'Впереди новый ярус — Цех Големов. Будь начеку: после этого боя дорога разойдётся!' }),

  makeFloor(12, 'foundry', 'Боковой грот / Подъём', [
    { templateId: 'mole', gx: 2.9, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'automaton', gx: 3.75, gy: 2.35, delayOffsetMs: 1550 },
  ], { hint: 'Если спас <b>Лиру</b> — заряжай её пиктограмму до <b>Взрывной мины</b> и подрывай Идеальным блоком!' }),

  makeFloor(13, 'foundry', 'Паровая галерея', [
    { templateId: 'automaton', gx: 2.95, gy: 1.35, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1650 },
  ], { hint: '<b>Фиолетовый луч</b> бьёт в напарника (оглушит на 5с) — перехватывай его Идеальным блоком!' }),

  makeFloor(14, 'foundry', 'Кузнечный мост', [
    { templateId: 'mole', gx: 2.85, gy: 1.2, delayOffsetMs: 0 },
    { templateId: 'mole', gx: 3.55, gy: 2.05, delayOffsetMs: 1450 },
    { templateId: 'slime', gx: 4.05, gy: 2.85, delayOffsetMs: 2500 },
  ]),

  makeFloor(15, 'foundry', 'Архив Разлома', [
    { templateId: 'automaton', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1600 },
  ], { lorePageId: 'page_3' }),

  makeFloor(16, 'foundry', 'Линия сборки', [
    { templateId: 'automaton', gx: 2.9, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'automaton', gx: 3.8, gy: 2.4, delayOffsetMs: 1800 },
  ], { forkId: 'fork_ren' }),

  makeFloor(17, 'foundry', 'Теневой проход / Цех', [
    { templateId: 'automaton', gx: 2.95, gy: 1.35, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1500 },
  ], { hint: '<b>Теневой шаг Рена</b> сбивает красные касты и даёт <b>UNISON</b> после Идеального блока!' }),

  makeFloor(18, 'foundry', 'Башня поршней', [
    { templateId: 'sky_knight', gx: 3.0, gy: 1.4, delayOffsetMs: 0 },
    { templateId: 'mole', gx: 3.8, gy: 2.45, delayOffsetMs: 1550 },
  ]),

  makeFloor(19, 'foundry', 'Печь Синхронизации', [
    { templateId: 'automaton', gx: 2.85, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.7, gy: 2.35, delayOffsetMs: 1400 },
    { templateId: 'mole', gx: 4.1, gy: 3.0, delayOffsetMs: 2450 },
  ]),

  makeFloor(20, 'foundry', 'Синхро-Голем II', [
    { templateId: 'boss_synchro_golem', gx: 3.05, gy: 1.5, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.9, gy: 2.55, delayOffsetMs: 2100 },
  ], { isBoss: true, hpScale: 1.0, dmgScale: 1.0, hint: 'Босс Цеха! После победы — <b>Привал II</b> с новой пассивкой для героя!' }),

  // ==================== BIOME 3: САДЫ ЛОЖНОГО НЕБА (21–30) ====================
  makeFloor(21, 'gardens', 'Терраса Иллюзий', [
    { templateId: 'sky_knight', gx: 3.0, gy: 1.4, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.45, delayOffsetMs: 1550 },
  ]),

  makeFloor(22, 'gardens', 'Зеркальный пруд', [
    { templateId: 'sky_knight', gx: 2.9, gy: 1.3, delayOffsetMs: 0 },
    { templateId: 'sky_knight', gx: 3.8, gy: 2.4, delayOffsetMs: 1750 },
  ], { forkId: 'fork_elias' }),

  makeFloor(23, 'gardens', 'Святилище Иштар / Штурм', [
    { templateId: 'sky_knight', gx: 2.95, gy: 1.35, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1450 },
  ], { hint: '<b>Призма Элиаса</b> расщепляет стрелы Лиры и отражённые лучи, а на 100% заряда — <b>Заморозка</b>!' }),

  makeFloor(24, 'gardens', 'Аллея Архитекторов', [
    { templateId: 'automaton', gx: 2.85, gy: 1.2, delayOffsetMs: 0 },
    { templateId: 'sky_knight', gx: 3.65, gy: 2.2, delayOffsetMs: 1500 },
    { templateId: 'rune_mage', gx: 4.1, gy: 2.95, delayOffsetMs: 2400 },
  ], { lorePageId: 'page_4' }),

  makeFloor(25, 'gardens', 'Хрустальный мост', [
    { templateId: 'rune_mage', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1350 },
  ]),

  makeFloor(26, 'gardens', 'Зал Эха', [
    { templateId: 'sky_knight', gx: 2.9, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'automaton', gx: 3.8, gy: 2.4, delayOffsetMs: 1600 },
  ]),

  makeFloor(27, 'gardens', 'Ступени Купола', [
    { templateId: 'sky_knight', gx: 2.85, gy: 1.2, delayOffsetMs: 0 },
    { templateId: 'sky_knight', gx: 3.65, gy: 2.2, delayOffsetMs: 1550 },
    { templateId: 'rune_mage', gx: 4.1, gy: 2.95, delayOffsetMs: 2500 },
  ]),

  makeFloor(28, 'gardens', 'Обсерватория Неба', [
    { templateId: 'sky_knight', gx: 2.95, gy: 1.3, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.8, gy: 2.4, delayOffsetMs: 1400 },
  ], { lorePageId: 'page_5' }),

  makeFloor(29, 'gardens', 'Преддверие Потолка', [
    { templateId: 'sky_knight', gx: 2.85, gy: 1.25, delayOffsetMs: 0 },
    { templateId: 'automaton', gx: 3.65, gy: 2.25, delayOffsetMs: 1450 },
    { templateId: 'rune_mage', gx: 4.1, gy: 2.95, delayOffsetMs: 2300 },
  ], { hint: 'Последний этаж перед Архонтом Потолка — береги HP и Спираль!' }),

  makeFloor(30, 'gardens', 'Архонт Потолка', [
    { templateId: 'boss_archon_druaga', gx: 3.0, gy: 1.5, delayOffsetMs: 0 },
    { templateId: 'rune_mage', gx: 3.9, gy: 2.6, delayOffsetMs: 2200 },
  ], { isBoss: true, lorePageId: 'page_6', hpScale: 1.0, dmgScale: 1.0, hint: 'Финальный Страж 30-го этажа! Прорви потолок к настоящему небу!' }),
];
