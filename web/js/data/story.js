/**
 * Narrative Data: Prologue Lore, Branching Floor Forks, Archer Rescue Choice,
 * and Mysterious Codex Pages about the destroyed Surface World.
 */

export const PROLOGUE_SLIDES = [
  {
    eyebrow: 'ХРОНИКИ ПОДЗЕМЕЛЬЯ · 1/3',
    title: 'ВЕКА ПОД ЗЕМЛЁЙ',
    iconKey: 'icon_book',
    text: 'Последние несколько сотен лет люди живут глубоко под землёй. Никто уже не помнит, как и почему мы оказались здесь — старые хроники истлели, а в глубине выросла целая деревня.',
  },
  {
    eyebrow: 'ХРОНИКИ ПОДЗЕМЕЛЬЯ · 2/3',
    title: 'БАШНЯ К ПОВЕРХНОСТИ',
    iconKey: 'icon_tower',
    text: 'Единственный выход наверх — исполинская Башня, уходящая в неизвестность. Её этажи кишат бесчисленными полчищами монстров, но смельчаки выходят на нижние ярусы за едой и древним лутом.',
  },
  {
    eyebrow: 'ХРОНИКИ ПОДЗЕМЕЛЬЯ · 3/3',
    title: 'МОЙ ПЕРВЫЙ ДЕНЬ',
    iconKey: 'icon_shield',
    text: 'В руках у меня лишь тяжёлый щит со старым буром-ядром. Сегодня — первый день, когда я сам переступлю порог Башни. Пора узнать, что скрывается наверху.',
  },
];

/** @type {Record<string, { id: string, num: string, title: string, excerpt: string, floorHint: string }>} */
export const CODEX_PAGES = {
  page_1: {
    id: 'page_1',
    num: 'СТР. 07',
    title: 'ОБРЫВОК О НЕБЕ',
    floorHint: 'Этаж 1',
    excerpt:
      '«...мы ещё помнили, как пахнет дождь без потолка над головой. В тот вечер горизонт стал цвета расплавленной меди, а птицы перестали петь за час до первого гула...»',
  },
  page_2: {
    id: 'page_2',
    num: 'СТР. 14',
    title: 'ЗАПИСЬ О БИОСФЕРЕ',
    floorHint: 'Развилка 1 (Спасение)',
    excerpt:
      '«...почему глубоко под камнем растут сосны и тянутся снежные вершины? Этот ярус не настоящий лес — кто-то законсервировал кусок прежнего мира внутри стен Башни, как музей...»',
  },
  page_3: {
    id: 'page_3',
    num: 'СТР. 23',
    title: 'ДЕНЬ РАЗЛОМА',
    floorHint: 'Развилка 1 (Опасный путь)',
    excerpt:
      '«...катастрофа не пришла из недр — она упала сверху. Города на Поверхности обратились в стеклянную пыль за три рассвета. Приказ Совета: запечатать Колонну и стереть память у второго поколения...»',
  },
  page_4: {
    id: 'page_4',
    num: 'СТР. 31',
    title: 'АРХИТЕКТОРЫ БАШНИ',
    floorHint: 'Развилка 2',
    excerpt:
      '«...чудовища и автоматоны не захватывали Башню. Они — её иммунитет. Стражи запрограммированы не пускать никого наружу, пока датчики Поверхности показывают красный код...»',
  },
  page_5: {
    id: 'page_5',
    num: 'СТР. 42',
    title: 'ПРОТОКОЛ ПРОРЫВА',
    floorHint: 'Победа над Стражем',
    excerpt:
      '«...если кто-то со Щитом-буром дойдёт до Стража Потолка — значит, внизу снова родились те, кто хочет увидеть небо. Потолок первого купола пробит. Выше — Цех Големов и ответ, жива ли Поверхность...»',
  },
};

export const CODEX_ORDER = ['page_1', 'page_2', 'page_3', 'page_4', 'page_5'];

/**
 * Branching story forks shown AFTER clearing floors 1, 2, and 3.
 * Each fork presents 2 concrete choices with distinct story, party recruits,
 * enemy difficulty, run perks, and Codex pages!
 */
export const FLOOR_FORKS = {
  // After Floor 1 -> Leading into Floor 2 (THE ARCHER RESCUE CHOICE!)
  1: {
    eyebrow: 'РАЗВИЛКА ПОСЛЕ ЭТАЖА 1',
    title: 'ЗАПИСКА НА КАМЕННОМ СТОЛБЕ',
    story:
      'Тропа расходится надвое. В кору старой сосны вбита стрела с примятым листком: <b>«Если кто-то это прочтёт — я зажата в боковом гроте, стрелы на исходе. Помогите... — Лира»</b>.',
    foundPageId: 'page_1',
    choices: [
      {
        id: 'rescue_lira',
        tag: 'СПАСЕНИЕ',
        tagTone: 'good',
        title: 'ПОЙТИ НА ПОМОЩЬ ЛИРЕ',
        desc: 'Свернуть в боковой грот: ты прикрываешь лучницу щитом, и <b>Лира сразу вступает в отряд</b> (стрелы + взрывная мина).',
        iconKey: 'icon_arrow',
        rewardText: '+ Напарница Лира · Обычная сложность',
        nextFloorIndex: 1,
        recruitImmediate: 'lira',
        pageOnClear: 'page_2',
        difficulty: { hpMult: 1.0, dmgMult: 1.0 },
        perk: null,
      },
      {
        id: 'skip_lira_hard',
        tag: 'РИСК · СЛОЖНЕЕ',
        tagTone: 'danger',
        title: 'ИДТИ ДАЛЬШЕ НАВЕРХ',
        desc: 'Не сворачивать в грот и подняться напрямик на опасный ярус в одиночку. Враги злее, но ты закалишь щит и найдёшь тайную страницу.',
        iconKey: 'icon_shield',
        rewardText: 'Без Лиры · Враги +25% · +20 HP и +25% контратака',
        nextFloorIndex: 1,
        recruitOnClear: null,
        pageOnClear: 'page_3',
        difficulty: { hpMult: 1.25, dmgMult: 1.15 },
        perk: { bonusMaxHp: 20, counterDmgMult: 1.25, label: 'Закалка одиночки' },
      },
    ],
  },

  // After Floor 2 -> Leading into Floor 3
  2: {
    eyebrow: 'РАЗВИЛКА ПОСЛЕ ЭТАЖА 2',
    title: 'ТЕНЕВОЙ ПРОХОД ИЛИ АРХИВ',
    story:
      'Впереди — руины древнего поста. Из боковой расщелины доносится звон клинков беглого ассасина, а прямо по курсу зияет вход в охраняемый архив.',
    foundPageId: null,
    choices: [
      {
        id: 'recruit_ren',
        tag: 'СОЮЗНИК',
        tagTone: 'good',
        title: 'ПОМОЧЬ БЕГЛОМУ АССАСИНУ',
        desc: 'Прорваться через теневой коридор: <b>Рен сразу вступит в бой</b> (сбивает красные касты и даёт UNISON).',
        iconKey: 'icon_shadow_step',
        rewardText: '+ Напарник Рен · Страница архива',
        nextFloorIndex: 2,
        recruitImmediate: 'ren',
        pageOnClear: 'page_4',
        difficulty: { hpMult: 1.0, dmgMult: 1.0 },
        perk: null,
      },
      {
        id: 'raid_archive_hard',
        tag: 'СЛОЖНЫЙ ЯРУС',
        tagTone: 'danger',
        title: 'ПРОРВАТЬСЯ В АРХИВ',
        desc: 'Пойти в лоб на усиленную охрану архива без Рена, но забрать древний усилитель Спирали (+35% к набору Спирали).',
        iconKey: 'icon_overdrive',
        rewardText: 'Без Рена · Враги +25% · Спираль +35%',
        nextFloorIndex: 2,
        recruitImmediate: null,
        pageOnClear: 'page_4',
        difficulty: { hpMult: 1.25, dmgMult: 1.15 },
        perk: { spiralGainMult: 1.35, label: 'Резонатор Спирали' },
      },
    ],
  },

  // After Floor 3 -> Leading into Floor 4 (Boss)
  3: {
    eyebrow: 'РАЗВИЛКА ПЕРЕД СТРАЖЕМ ПОТОЛКА',
    title: 'СВЯТИЛИЩЕ ИШТАР ИЛИ ШТУРМ',
    story:
      'Над кронами деревьев виден гигантский купол-потолок и его Страж. У подножия светится алтарь жреца Элиаса, готового поддержать прорыв.',
    foundPageId: null,
    choices: [
      {
        id: 'recruit_elias',
        tag: 'СОЮЗНИК + ХИЛ',
        tagTone: 'good',
        title: 'ЗАЙТИ В СВЯТИЛИЩЕ ИШТАР',
        desc: '<b>Элиас присоединится к отряду</b> (Призма и Заморозка) и восстановит <b>+35 HP</b> перед битвой со Стражем.',
        iconKey: 'icon_prism',
        rewardText: '+ Напарник Элиас · +35 HP',
        nextFloorIndex: 3,
        recruitImmediate: 'elias',
        pageOnClear: 'page_5',
        difficulty: { hpMult: 1.0, dmgMult: 1.0 },
        perk: { healNow: 35 },
      },
      {
        id: 'direct_assault_boss',
        tag: 'ПРЯМОЙ ШТУРМ',
        tagTone: 'danger',
        title: 'ШТУРМОВАТЬ С ХОДУ',
        desc: 'Не тратить время на алтарь: врываешься к усиленному Стражу без Элиаса, но со <b>100% Спирали (Овердрайв готов с 1-й секунды!)</b>.',
        iconKey: 'icon_impulse',
        rewardText: 'Без Элиаса · Старт со 100% Спирали',
        nextFloorIndex: 3,
        recruitImmediate: null,
        pageOnClear: 'page_5',
        difficulty: { hpMult: 1.15, dmgMult: 1.1 },
        perk: { startSpiral: 100, healNow: 25 },
      },
    ],
  },
};
