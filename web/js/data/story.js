/**
 * Narrative Data: Prologue Lore, Always-Unlocked Codex Pages (6 paced pages across 30 floors),
 * Branching Recruit Forks (Floors 12, 17, 23 — note/lore ALWAYS unlocks regardless of choice!),
 * and Campfire Passive Upgrades every 10 Floors (10, 20, 30).
 */

export const PROLOGUE_SLIDES = [
  {
    eyebrow: 'ХРОНИКИ ПОДЗЕМЕЛЬЯ · 1/3',
    title: 'ВЕКА ПОД ЗЕМЛЁЙ',
    iconKey: 'icon_book',
    text: 'Последние несколько сотен лет люди живут глубоко под землёй. Никто уже не помнит, как это случилось, но в глубине обустроена целая деревня.',
  },
  {
    eyebrow: 'ХРОНИКИ ПОДЗЕМЕЛЬЯ · 2/3',
    title: 'БАШНЯ К ПОВЕРХНОСТИ',
    iconKey: 'icon_tower',
    text: 'Выход на поверхность — гигантская Башня, наполненная бесчисленными полчищами монстров. Смельчаки выбираются на первые этажи за доступным лутом и едой.',
  },
  {
    eyebrow: 'ХРОНИКИ ПОДЗЕМЕЛЬЯ · 3/3',
    title: 'МОЙ ПЕРВЫЙ ДЕНЬ',
    iconKey: 'icon_shield',
    text: 'В моих руках лишь массивный щит с древним буром-ядром. Сегодня — первый день, когда я сам отправлюсь в эту Башню.',
  },
];

/**
 * 6 Mysterious Surface World Pages — ALWAYS discovered on fixed milestone floors (3, 7, 15, 24, 28, 30)
 * plus the Archer's Distress Note on Floor 12 (also ALWAYS readable regardless of route choice!).
 */
export const CODEX_PAGES = {
  page_1: {
    id: 'page_1',
    num: 'СТР. 07',
    title: 'ОБРЫВОК О НЕБЕ',
    floorHint: 'Этаж 3',
    excerpt:
      '«...мы ещё помнили, как пахнет дождь без каменного потолка над головой. В тот вечер горизонт стал цвета меди, а птицы умолкли за час до гула...»',
  },
  page_2: {
    id: 'page_2',
    num: 'СТР. 14',
    title: 'ЗАПИСЬ О БИОСФЕРЕ',
    floorHint: 'Этаж 7',
    excerpt:
      '«...почему глубоко под землёй растут сосны и тянутся снежные вершины? Нижний ярус — не настоящий лес, а законсервированный купол-память о прежнем мире...»',
  },
  note_lira: {
    id: 'note_lira',
    num: 'ЗАПИСКА',
    title: 'ПИСЬМО ЛУЧНИЦЫ ЛИРЫ',
    floorHint: 'Этаж 12 (Развилка)',
    excerpt:
      '«Если кто-то это прочтёт — прошу, приди ко мне на помощь! Меня зажали в боковом гроте Цеха, стрелы почти на исходе... — Лира»',
  },
  page_3: {
    id: 'page_3',
    num: 'СТР. 23',
    title: 'ДЕНЬ РАЗЛОМА',
    floorHint: 'Этаж 15',
    excerpt:
      '«...катастрофа пришла не из недр — она упала сверху. Города на Поверхности обратились в стеклянную пыль за три рассвета. Приказ Совета: запечатать Колонну...»',
  },
  page_4: {
    id: 'page_4',
    num: 'СТР. 31',
    title: 'АРХИТЕКТОРЫ БАШНИ',
    floorHint: 'Этаж 24',
    excerpt:
      '«...монстры и големы не захватывали Башню — они её иммунитет. Стражи созданы, чтобы не пускать людей наружу, пока датчики Поверхности горят красным...»',
  },
  page_5: {
    id: 'page_5',
    num: 'СТР. 39',
    title: 'ЛОЖНОЕ СОЛНЦЕ',
    floorHint: 'Этаж 28',
    excerpt:
      '«...мы поднялись в Сады и поверили, что вышли наружу. Но солнце здесь — кристалл под куполом. Настоящий прорыв лежит выше 30-го этажа...»',
  },
  page_6: {
    id: 'page_6',
    num: 'СТР. 42',
    title: 'ПРОТОКОЛ ПОВЕРХНОСТИ',
    floorHint: 'Этаж 30 (Босс)',
    excerpt:
      '«...Архонт Потолка пал. Впервые за сотни лет створки верхнего люка дрогнули — сквозь трещину потянуло свежим ветром. Поверхность жива...»',
  },
};

export const CODEX_ORDER = ['page_1', 'page_2', 'note_lira', 'page_3', 'page_4', 'page_5', 'page_6'];

/**
 * Mandatory Campfire Seal Riddles (Floors 10, 20, 30).
 * Every answer is directly hidden in inscriptions (CODEX_PAGES) discovered BEFORE that campfire!
 */
export const CAMPFIRE_RIDDLES = {
  10: {
    floor: 10,
    eyebrow: 'ПЕЧАТЬ ПРИВАЛА I · ЭТАЖ 10',
    title: 'ЗАГАДКА ПЕРВОГО КОСТРА',
    sourcePageId: 'page_1',
    requiredPageIds: ['page_1', 'page_2'],
    question:
      'Чтобы печать пропустила тебя выше, вспомни письмена о Поверхности: какого цвета стал горизонт в тот вечер, когда умолкли птицы перед гулом?',
    hint: 'Ответ скрыт в свитке СТР. 07 («Обрывок о небе»). Открой Дневник и перечитай письмена!',
    solvedText:
      'Печать I яруса вспыхивает золотом — память о медном горизонте открыла путь выше!',
    options: [
      { id: 'ash', label: 'Цвета пепла', correct: false },
      { id: 'copper', label: 'Цвета меди', correct: true },
      { id: 'emerald', label: 'Цвета изумруда', correct: false },
      { id: 'indigo', label: 'Цвета индиго', correct: false },
    ],
  },
  20: {
    floor: 20,
    eyebrow: 'ПЕЧАТЬ ПРИВАЛА II · ЭТАЖ 20',
    title: 'ЗАГАДКА ВТОРОГО КОСТРА',
    sourcePageId: 'page_3',
    requiredPageIds: ['page_1', 'page_2', 'note_lira', 'page_3'],
    question:
      'Печать Цеха требует вспомнить День Разлома: катастрофа упала сверху, и за три рассвета города на Поверхности обратились в...',
    hint: 'Ответ скрыт в свитке СТР. 23 («День Разлома»). Загляни в Дневник с найденными письменами!',
    solvedText:
      'Печать II яруса разомкнулась — горькая правда о стеклянной пыли открыла дорогу в Сады!',
    options: [
      { id: 'slag', label: 'В железный шлак', correct: false },
      { id: 'salt', label: 'В каменную соль', correct: false },
      { id: 'glass_dust', label: 'В стеклянную пыль', correct: true },
      { id: 'black_ash', label: 'В чёрный пепел', correct: false },
    ],
  },
  30: {
    floor: 30,
    eyebrow: 'ПОСЛЕДНЯЯ ПЕЧАТЬ · ЭТАЖ 30',
    title: 'ЗАГАДКА ВЕРХНЕГО КОСТРА',
    sourcePageId: 'page_5',
    requiredPageIds: ['page_1', 'page_2', 'note_lira', 'page_3', 'page_4', 'page_5'],
    question:
      'Перед створками верхнего купола лежит последняя печать. Чем на самом деле оказалось солнце в Садах верхнего яруса?',
    hint: 'Ответ скрыт в свитке СТР. 39 («Ложное солнце»). Перечитай письмена в Дневнике!',
    solvedText:
      'Последняя печать снята! Механизмы верхнего купола дрогнули — путь к настоящему Небу открыт!',
    options: [
      { id: 'mirror', label: 'Зеркалом Совета', correct: false },
      { id: 'reactor', label: 'Пламенем реактора', correct: false },
      { id: 'beacon', label: 'Древним маяком', correct: false },
      { id: 'dome_crystal', label: 'Кристаллом под куполом', correct: true },
    ],
  },
};

export function getCampfireRiddle(floor) {
  return CAMPFIRE_RIDDLES[floor] || null;
}

/**
 * Branching Story Forks — NEVER gate lore behind skipping a rescue!
 * On Fork 12, Archer Lira's note ALWAYS opens first; the player simply chooses:
 *   Left branch = Rescue & recruit ally
 *   Right branch = Skip ally & take harder ascent (+solo combat perk)
 */
export const STORY_FORKS = {
  fork_lira: {
    id: 'fork_lira',
    triggerAfterFloor: 11,
    eyebrow: 'РАЗВИЛКА ПЕРЕД ЭТАЖОМ 12',
    title: 'ЗАПИСКА ЛУЧНИЦЫ',
    alwaysUnlockPageId: 'note_lira',
    story:
      'На развилке в балку вбита стрела с запиской от лучницы Лиры. Ты можешь свернуть в боковой грот на помощь — или продолжить подъём в одиночку.',
    choices: [
      {
        id: 'rescue_lira',
        branch: 'left',
        tag: 'СПАСТИ НАПАРНИЦУ',
        tagTone: 'good',
        title: 'ПОЙТИ НА ПОМОЩЬ ЛИРЕ',
        desc: 'Свернуть в боковой грот и прикрыть лучницу щитом. <b>Лира вступит в отряд!</b>',
        iconKey: 'icon_arrow',
        rewardText: '+ Лира (Лучница) · Обычный бой',
        recruitImmediate: 'lira',
        difficulty: { hpMult: 1.0, dmgMult: 1.0 },
        perk: null,
      },
      {
        id: 'skip_lira_hard',
        branch: 'right',
        tag: 'СЛОЖНЫЙ ПУТЬ',
        tagTone: 'danger',
        title: 'ИДТИ ДАЛЬШЕ ОДНОМУ',
        desc: 'Не сворачивать в грот и пойти сразу на усиленный ярус в одиночку.',
        iconKey: 'icon_shield',
        rewardText: 'Без Лиры · Враги +25% · +20 HP и +20% контратака',
        recruitImmediate: null,
        difficulty: { hpMult: 1.25, dmgMult: 1.15 },
        perk: { bonusMaxHp: 20, counterDmgMult: 1.2 },
      },
    ],
  },

  fork_ren: {
    id: 'fork_ren',
    triggerAfterFloor: 16,
    eyebrow: 'РАЗВИЛКА ПЕРЕД ЭТАЖОМ 17',
    title: 'ТЕНЕВОЙ КОРИДОР',
    alwaysUnlockPageId: null,
    story:
      'За стеной слышен звон парных кинжалов — беглый надзиратель-зверолюд Рен отбивается от автоматонов.',
    choices: [
      {
        id: 'recruit_ren',
        branch: 'left',
        tag: 'СПАСТИ НАПАРНИКА',
        tagTone: 'good',
        title: 'ПОМОЧЬ РЕНУ',
        desc: 'Прорваться в теневой проход: <b>Рен присоединится к отряду</b> (кровотечение, сбитие красных и UNISON).',
        iconKey: 'icon_shadow_step',
        rewardText: '+ Рен (Ассасин) · Обычный бой',
        recruitImmediate: 'ren',
        difficulty: { hpMult: 1.0, dmgMult: 1.0 },
        perk: null,
      },
      {
        id: 'skip_ren_hard',
        branch: 'right',
        tag: 'СЛОЖНЫЙ ПУТЬ',
        tagTone: 'danger',
        title: 'ИДТИ ЧЕРЕЗ ГЛАВНЫЙ ЦЕХ',
        desc: 'Пробиться напрямую через усиленную охрану без Рена, забрав резонатор Спирали.',
        iconKey: 'icon_overdrive',
        rewardText: 'Без Рена · Враги +25% · Спираль +30%',
        recruitImmediate: null,
        difficulty: { hpMult: 1.25, dmgMult: 1.15 },
        perk: { spiralGainMult: 1.3 },
      },
    ],
  },

  fork_elias: {
    id: 'fork_elias',
    triggerAfterFloor: 22,
    eyebrow: 'РАЗВИЛКА ПЕРЕД ЭТАЖОМ 23',
    title: 'СВЯТИЛИЩЕ ИШТАР',
    alwaysUnlockPageId: null,
    story:
      'В тени хрустальных деревьев стоит жрец Элиас, выживший из прошлой экспедиции. Он готов идти на штурм купола вместе с тобой.',
    choices: [
      {
        id: 'recruit_elias',
        branch: 'left',
        tag: 'ПРИНЯТЬ В ОТРЯД',
        tagTone: 'good',
        title: 'ВЗЯТЬ ЭЛИАСА В ОТРЯД',
        desc: '<b>Элиас присоединится к отряду</b> (Кристальная призма и Ледяные оковы) и вылечит +30 HP.',
        iconKey: 'icon_prism',
        rewardText: '+ Элиас (Маг Иштар) · +30 HP',
        recruitImmediate: 'elias',
        difficulty: { hpMult: 1.0, dmgMult: 1.0 },
        perk: { healNow: 30 },
      },
      {
        id: 'skip_elias_hard',
        branch: 'right',
        tag: 'СЛОЖНЫЙ ПУТЬ',
        tagTone: 'danger',
        title: 'ИДТИ НАПРЯМИК',
        desc: 'Отказаться от помощи мага и ускорить подъём через усиленных рыцарей.',
        iconKey: 'icon_impulse',
        rewardText: 'Без Элиаса · Враги +20% · +25% урон щита',
        recruitImmediate: null,
        difficulty: { hpMult: 1.2, dmgMult: 1.12 },
        perk: { counterDmgMult: 1.25 },
      },
    ],
  },
};

/**
 * Campfire Passive Skills offered every 10 floors (after Boss 10, Boss 20, Boss 30).
 * Matches user spec:
 * - Shieldbearer's 3rd skill (Overdrive) can gain Healing OR Extra Damage!
 * - Archer Lira's bomb shockwave can Heal party slightly OR Deal Extra Damage!
 * - Extra options for Ren / Elias if recruited!
 */
export const CAMPFIRE_PASSIVES = {
  shield_overdrive_heal: {
    id: 'shield_overdrive_heal',
    heroId: 'hero',
    heroName: 'Щитоносец',
    iconKey: 'icon_overdrive',
    tone: 'good',
    title: 'СВЕТ ОВЕРДРАЙВА (ХИЛ)',
    desc: '3-й скилл (Овердрайв) лечит отряд на <b>+26 HP</b> при активации и <b>+5 HP</b> за каждый Идеальный блок в Овердрайве.',
  },
  shield_overdrive_dmg: {
    id: 'shield_overdrive_dmg',
    heroId: 'hero',
    heroName: 'Щитоносец',
    iconKey: 'icon_impulse',
    tone: 'danger',
    title: 'БУРОВОЙ ВИХРЬ (УРОН)',
    desc: '3-й скилл (Овердрайв) бьёт волной <b>×2.5 урона</b> по всем врагам и усиливает контратаки в Овердрайве на <b>+40%</b>.',
  },
  lira_mine_heal: {
    id: 'lira_mine_heal',
    heroId: 'lira',
    heroName: 'Лира (Лучница)',
    iconKey: 'icon_mine',
    tone: 'good',
    title: 'ЦЕЛЕБНАЯ ВОЛНА БОМБЫ',
    desc: 'Взрывная волна бомбы-мины Лиры лечит отряд на <b>+15 HP</b> (и <b>+24 HP</b> при супер-детонации Идеальным блоком!).',
  },
  lira_mine_dmg: {
    id: 'lira_mine_dmg',
    heroId: 'lira',
    heroName: 'Лира (Лучница)',
    iconKey: 'icon_arrow',
    tone: 'danger',
    title: 'ОСКОЛОЧНЫЙ ЗАРЯД БОМБЫ',
    desc: 'Взрывная волна бомбы-мины Лиры наносит на <b>+60% больше урона</b> всем врагам.',
  },
  ren_step_heal: {
    id: 'ren_step_heal',
    heroId: 'ren',
    heroName: 'Рен (Ассасин)',
    iconKey: 'icon_shadow_step',
    tone: 'good',
    title: 'ТЕНЕВОЙ ПОКРОВ',
    desc: 'Теневой шаг Рена восстанавливает <b>+16 HP</b> отряду при каждом применении.',
  },
  ren_step_dmg: {
    id: 'ren_step_dmg',
    heroId: 'ren',
    heroName: 'Рен (Ассасин)',
    iconKey: 'icon_slash',
    tone: 'danger',
    title: 'КРОВАВАЯ ЖАТВА',
    desc: 'Теневой шаг Рена наносит на <b>+45% больше урона</b> за все накопленные стаки кровотечения.',
  },
  elias_prism_power: {
    id: 'elias_prism_power',
    heroId: 'elias',
    heroName: 'Элиас (Маг)',
    iconKey: 'icon_prism',
    tone: 'good',
    title: 'РЕЗОНАНС ИШТАР',
    desc: 'Кристальная призма держится 9с, а Ледяные оковы дополнительно лечат <b>+18 HP</b> отряду.',
  },
};

/**
 * Pick 2-3 relevant Campfire Passive choices for a given campfire milestone (floor 10, 20, or 30),
 * filtering out already owned passives and unavailable companions.
 * @param {number} floor
 * @param {Set<string>} recruitedIds
 * @param {Set<string>} ownedPassives
 */
export function getCampfireChoices(floor, recruitedIds, ownedPassives) {
  const pool = [];

  if (floor === 10) {
    // Campfire 1 (after Solo Boss 1): choose Shieldbearer's 3rd skill passive (Heal vs Extra Damage)!
    pool.push('shield_overdrive_heal', 'shield_overdrive_dmg');
  } else if (floor === 20) {
    // Campfire 2: Archer Lira's Bomb Wave passive (Heal vs Extra Damage) if recruited, plus Shieldbearer/Ren fallback!
    if (recruitedIds.has('lira')) {
      pool.push('lira_mine_heal', 'lira_mine_dmg');
    }
    if (recruitedIds.has('ren')) {
      pool.push('ren_step_dmg');
    }
    pool.push('shield_overdrive_heal', 'shield_overdrive_dmg');
  } else {
    // Campfire 3 (Floor 30): remaining strong passives across active party!
    if (recruitedIds.has('lira')) pool.push('lira_mine_heal', 'lira_mine_dmg');
    if (recruitedIds.has('ren')) pool.push('ren_step_heal', 'ren_step_dmg');
    if (recruitedIds.has('elias')) pool.push('elias_prism_power');
    pool.push('shield_overdrive_heal', 'shield_overdrive_dmg');
  }

  const unique = [...new Set(pool)]
    .filter((id) => !ownedPassives.has(id))
    .map((id) => CAMPFIRE_PASSIVES[id])
    .filter(Boolean);

  return unique.slice(0, 3);
}
