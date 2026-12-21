/**
 * Rich 16-bit/32-bit JRPG Pixel-Art Sprite & Icon Bank.
 * - 24x24 detailed heroes & enemies (32x32 boss) with crisp outlines & shading.
 * - 16x16 pixel-art skill pictograms & UI icons (zero system emojis!).
 * - Pixel props (pine trees, boulders, Crystal Prism, Spiral Mine).
 * - Nearest-neighbor rendering (imageSmoothingEnabled = false) + DataURL export for pixel HUD.
 */

/** @type {Record<string, string>} */
export const PALETTE = {
  '.': '',          // transparent
  'k': '#0b0e14',   // deep pixel outline
  'w': '#f8fafc',   // crisp white highlight
  's': '#cbd5e1',   // bright steel
  'S': '#94a3b8',   // mid-light steel
  'm': '#64748b',   // mid steel
  'd': '#334155',   // dark steel / armor
  'n': '#1e293b',   // navy shadow
  'b': '#38bdf8',   // spiral cyan
  'B': '#0284c7',   // deep cyan
  'u': '#1d4ed8',   // royal cape blue
  'U': '#1e3a8a',   // dark cape blue
  'y': '#fef08a',   // bright gold flash
  'g': '#facc15',   // gold
  'o': '#f59e0b',   // amber / brass
  'O': '#b45309',   // bronze
  'r': '#ef4444',   // crimson
  'R': '#991b1b',   // dark crimson
  'p': '#c084fc',   // arcane lavender
  'P': '#7e22ce',   // deep arcane purple
  'e': '#4ade80',   // bright emerald
  'E': '#16a34a',   // mid green
  'G': '#14532d',   // deep pine green
  'L': '#86efac',   // sunlit grass highlight
  'f': '#fde68a',   // warm skin light
  'F': '#f5cba7',   // skin shade
  'c': '#fb923c',   // copper hair / fur light
  'C': '#c2410c',   // copper dark
  't': '#92400e',   // leather / fur brown
  'T': '#451a03',   // dark earth / wood
  'i': '#a5f3fc',   // frost / ice bright
  'I': '#06b6d4',   // ice mid
};

/**
 * Helper to pad every row to equal width and trim empty bottom rows
 * so sprites stand flush on their isometric ground shadow.
 * @param {string[]} rows
 * @param {boolean} [keepHeight]
 */
function normalizeGrid(rows, keepHeight = false) {
  let trimmed = rows.slice();
  if (!keepHeight) {
    while (trimmed.length > 1 && /^\.+$/.test(trimmed[trimmed.length - 1])) {
      trimmed.pop();
    }
  }
  const w = Math.max(...trimmed.map((r) => r.length));
  return trimmed.map((r) => r.padEnd(w, '.'));
}

const SPRITE_GRIDS = {
  // =========================================================================
  // 24x24 DETAILED HEROES (facing right-up toward enemies)
  // =========================================================================
  hero_idle: normalizeGrid([
    '.......kkkkkk...........',
    '......kssddssk..........',
    '.....kdssddssdk.........',
    '.....kdskbbksdk...kkk...',
    '.....kddbbbbddk..koggk..',
    '......kddddddk..kobsbgk.',
    '....kkkUddddkk.kobsybgk.',
    '...kUUUuuddddk.kobyybgk.',
    '..kUUuuddssddkkkobsybgk.',
    '..kUUuuddssdddkkobsbbgk.',
    '.kUUuuudddddsskkobbbbgk.',
    '.kUUuuddnnddsskkobsbbgk.',
    '..kUUuddnnddddkkobbybgk.',
    '..kUUudddddnnkk.kobbogk.',
    '...kUUkddddddk..kobogk..',
    '...kUk.kddkddk...kggk...',
    '.......kddkddk....kk....',
    '......kdddkdddk.........',
    '......kssdkssdk.........',
    '......kdddkdddk.........',
    '.....kddddkddddk........',
    '.....kkkkkkkkkkk........',
    '........................',
    '........................',
  ]),

  hero_guard: normalizeGrid([
    '........kkkkkk..........',
    '.......kssddssk....kkk..',
    '......kdssddssdk..koggk.',
    '......kdskbbksdk.kobsbgk',
    '......kddbbbbddk.kobsybg',
    '.......kddddddk..kobyybg',
    '.....kkkUddddkk..kobsybg',
    '....kUUUuuddddkkkobsbbgk',
    '...kUUuuddssdddkkobbbbgk',
    '..kUUuuuddddssdkkobsbbgk',
    '..kUUuuddnndssdkkobbybgk',
    '...kUUuddnnddddk.kobbogk',
    '...kUUudddddnnk..kobogk.',
    '....kUk.kddkddk...kggk..',
    '........kddkddk....kk...',
    '.......kdddkdddk........',
    '.......kssdkssdk........',
    '......kddddkddddk.......',
    '......kkkkkkkkkkk.......',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  hero_overdrive: normalizeGrid([
    '.......kkkkkk...........',
    '......kyyggyyk..........',
    '.....kgyyggyygk.........',
    '.....kgykwwkygk...kkk...',
    '.....kggwwwwggk..kgyyk..',
    '......kggggggk..kgywygk.',
    '....kkkOggggkk.kgywwygk.',
    '...kOOOooggggk.kgywbygk.',
    '..kOOooggyyggkkkgwwbygk.',
    '..kOOooggyygggkkgywbygk.',
    '.kOOooogggggyykkgywwygk.',
    '.kOOooggOOggyykkgybbygk.',
    '..kOOoggOOggggkkgywyygk.',
    '..kOOogggggOOk..kgyyygk.',
    '...kOOkggggggk..kgyggk..',
    '...kOk.kggkggk...kgyk...',
    '.......kggkggk....kk....',
    '......kgggkgggk.........',
    '......kyygkyygk.........',
    '......kgggkgggk.........',
    '.....kggggkggggk........',
    '.....kkkkkkkkkkk........',
    '........................',
    '........................',
  ]),

  // Lira — Ranger Archer (emerald hooded cloak, quiver, glowing recurve bow!)
  lira_idle: normalizeGrid([
    '......kkkkkkkk..........',
    '.....kGGGGGGGGk.........',
    '....kGGeEEEEeGGk..kk....',
    '....kGeffffffeGk..kTk...',
    '....kGfkffkffkGk...kTk..',
    '.....kffffffffk....kTk..',
    '....kkGGeeeeGGkk..kwkTk.',
    '...kttGGeGGeGGtk.kwk.kTk',
    '..ktttGGeeeeGGtkkwk..kTk',
    '..kttGGGeeeeGGtkwk...kTk',
    '...ktGGddddddGGkk....kTk',
    '....kGGdttttdGGk....kTk.',
    '....kGGddddddGGk...kTk..',
    '.....kGGeeeeGGk...kTk...',
    '......kddkkddk....kk....',
    '......kddkkddk..........',
    '.....ktttkktttk.........',
    '.....kTTtkkTTtk.........',
    '.....kkkkkkkkkk.........',
  ]),

  lira_cast: normalizeGrid([
    '......kkkkkkkk..........',
    '.....kGGGGGGGGk....kk...',
    '....kGGeEEEEeGGk...kTk..',
    '....kGeffffffeGk....kTk.',
    '....kGfkffkffkGk..kk.kTk',
    '.....kffffffffk..kwwykTk',
    '....kkGGeeeeGGkkkwwyykTk',
    '...kttGGeGGeGGtkkkwwykTk',
    '..ktttGGeeeeGGtk..kk.kTk',
    '..kttGGGeeeeGGtk....kTk.',
    '...ktGGddddddGGk...kTk..',
    '....kGGdttttdGGk...kk...',
    '....kGGddddddGGk........',
    '.....kGGeeeeGGk.........',
    '......kddkkddk..........',
    '......kddkkddk..........',
    '.....ktttkktttk.........',
    '.....kTTtkkTTtk.........',
    '.....kkkkkkkkkk.........',
  ]),

  // Ren — Beastman Assassin (wolf ears, crimson scarf, dual curved blades)
  ren_idle: normalizeGrid([
    '....kkk....kkk..........',
    '....ktck..kctk..........',
    '....ktttkktttk..........',
    '....kttttttttk..........',
    '...kttgttttgttk....kkk..',
    '...kttwkttwkttk...ksswk.',
    '....kttttttttk...ksssk..',
    '.....kttffttk...ksskk...',
    '...kkrrrrrrrrkkksk......',
    '..kRRrrrrrrrRRkk........',
    '.kRRrrddddddrrk.........',
    '.kRRrdddddddddk.........',
    '..kRddssddssddk...kkkk..',
    '....kdddddddddk..kssswk.',
    '....kddrrrrdddk.kssskk..',
    '.....kddddddddk..kkk....',
    '.....kdddkkdddk.........',
    '.....kdddkkdddk.........',
    '....kddddkkddddk........',
    '....ktttdkkdtttk........',
    '....kkkkkkkkkkkk........',
    '........................',
    '........................',
    '........................',
  ]),

  ren_cast: normalizeGrid([
    '.....kkk....kkk....kkk..',
    '.....ktck..kctk...krrwk.',
    '.....ktttkktttk..krrsk..',
    '.....kttttttttk..krsk...',
    '....kttgttttgttk.ksk....',
    '....kttwkttwkttkksk.....',
    '.....kttttttttkksk......',
    '......kttffttkk.........',
    '....kkrrrrrrrrkk........',
    '...kRRrrrrrrrRRk........',
    '..kRRrrddddddrrk........',
    '..kRRrdddddddddk........',
    '...kRddssddssddk........',
    '.....kdddddddddk........',
    '.....kddrrrrdddk........',
    '......kdddkkdddk........',
    '......kdddkkdddk........',
    '.....kddddkkddddk.......',
    '.....kkkkkkkkkkkk.......',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  // Elias — Ishtar Mage (hooded azure/gold robes, tall prism staff)
  elias_idle: normalizeGrid([
    '......kkkkkkkk....kkk...',
    '.....kUUUUUUUUk..kiwik..',
    '....kUUggggggUUk.kibwik.',
    '....kUUBffffBUUk.kibbik.',
    '....kUBfkffkfBUk..kbbk..',
    '.....kBffffffBk...kggk..',
    '.....kkBBggBBkk...kOk...',
    '....kUUbggggbUUk..kOk...',
    '...kUUbbBBBBbbUUk.kOk...',
    '...kUbbBBggBBbbUk.kOk...',
    '..kUUbbBBBBBBbbUUkkOk...',
    '..kUUbBBggggBBbUUkkOk...',
    '..kUUbbBBBBBBbbUUk.kOk..',
    '...kUbbBBggBBbbUk..kOk..',
    '...kUUbBBBBBBbUUk..kOk..',
    '...kUUUggggggUUUk..kOk..',
    '...kUUUUUUUUUUUUk..kOk..',
    '...kUUUggggggUUUk..kOk..',
    '...kUUUUUUUUUUUUk..kOk..',
    '....kkkkkkkkkkkk....k...',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  elias_cast: normalizeGrid([
    '......kkkkkkkk...kkkkk..',
    '.....kUUUUUUUUk.kiwwwik.',
    '....kUUggggggUUkkibwwbik',
    '....kUUBffffBUUkkibbbik.',
    '....kUBfkffkfBUk..kbbk..',
    '.....kBffffffBk...kggk..',
    '.....kkBBggBBkk...kOk...',
    '....kUUbggggbUUk..kOk...',
    '...kUUbbBBBBbbUUkkOk....',
    '...kUbbBBggBBbbUkkOk....',
    '..kUUbbBBBBBBbbUUkOk....',
    '..kUUbBBggggBBbUUk.kOk..',
    '..kUUbbBBBBBBbbUUk.kOk..',
    '...kUbbBBggBBbbUk..kOk..',
    '...kUUbBBBBBBbUUk..kOk..',
    '...kUUUggggggUUUk..kOk..',
    '...kUUUUUUUUUUUUk..kOk..',
    '...kUUUggggggUUUk..kOk..',
    '...kUUUUUUUUUUUUk..kOk..',
    '....kkkkkkkkkkkk....k...',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  // =========================================================================
  // 24x24 DETAILED ENEMIES & 32x32 BOSS (facing bottom-left toward heroes)
  // =========================================================================
  slime_idle: normalizeGrid([
    '........................',
    '........................',
    '........................',
    '.......kkkkkkkkkk.......',
    '.....kkeeLLLLLLeekk.....',
    '....keLLwwwwLLLLeeek....',
    '...keLLwwLLLLLLeeeeek...',
    '..keeLLLLeeeeeeeeeeeek..',
    '..keeekkkeeekkkeeeeeek..',
    '.keeeekwkeeekwkeeeeEeek.',
    '.keeeekkkeeekkkeeeEEeek.',
    '.keeeeeeeeeeeeeeeEEEEek.',
    'keeeeeeeeeeeeeeeEEEEEEek',
    'keeeeeEEEEEEEEEEEEEEEEek',
    'keeeeEEEEEEEEEEEEEEEEEek',
    '.keeeEEEEEEEEEEEEEEGGek.',
    '.kEEEEEEEGGGGGGGGGGGGGk.',
    '..kkkkkkkkkkkkkkkkkkkk..',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  mole_idle: normalizeGrid([
    '........................',
    '........kkkkkkkkkk......',
    '......kkttttttttttkk....',
    '.....kttttccctttttttk...',
    '....ktttccggcctttttttk..',
    '...ktttcggwwggctttttttk.',
    '..kskktcggbbggctttTTttk.',
    '.kssskttccccccctttTTTtk.',
    'ksswskttttttttttTTTTTtk.',
    'ksswsktttttttttTTTTTTtk.',
    '.kssskttttttttTTTTTTTtk.',
    '..ksskktttttttTTTTTTtk..',
    '...kskktttttTTTTTTTttk..',
    '....kktTTttttTTTTTTtk...',
    '.....kTTTttttttTTTtk....',
    '.....kTTTkttttkTTTk.....',
    '....ksssskttttkssssk....',
    '....kkkkkkkkkkkkkkkk....',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  automaton_idle: normalizeGrid([
    '......kkkkkkkkkkkk......',
    '.....kddddddddddddk.....',
    '....kdssssssssssssdk....',
    '....kdssddddddddssdk....',
    '...kddmmddddddddmmddk...',
    '..ksskmmdooooddmmmddk...',
    '.kssskmmooyyoommmmddk...',
    'ksswskmmooyyoommmmddk...',
    'ksswskmmdooooddmmmddk...',
    '.kssskmmddddddddmmddk...',
    '..ksskmmdOOddOOdmmddk...',
    '...kddmmddddddddmmddk...',
    '...kddddOOddddOOddddk...',
    '...kddddddddddddddddk...',
    '....kddddkkkkkkddddk....',
    '....kddddkkkkkkddddk....',
    '....kddddkkkkkkddddk....',
    '...kdddddkkkkkkdddddk...',
    '...kssdddkkkkkkssdddk...',
    '...kkkkkkkkkkkkkkkkkk...',
    '........................',
    '........................',
    '........................',
    '........................',
  ]),

  rune_mage_idle: normalizeGrid([
    '.......kkkkkkkkkk.......',
    '......kPPPPPPPPPPk......',
    '.....kPPppppppppPPk.....',
    '....kPPppggggggppPPk....',
    '....kPPpkpppppkppPPk....',
    '....kPppgpppppggppPk....',
    '.....kPPppppppppPPk.....',
    '..kkk.kPPggggggPPk......',
    '.kpwpkkPPppppppPPk......',
    'kpwwwpkPPppggppPPk......',
    '.kpwpkkPPppppppPPk......',
    '..kkk.kPPppggppPPk......',
    '...kOk.kPPppppPPk.......',
    '...kOk.kPPggggPPk.......',
    '...kOk.kPPppppPPk.......',
    '...kOk.kPPggggPPk.......',
    '...kOk.kPPPPPPPPk.......',
    '...kOk.kPPggggPPk.......',
    '...kOk.kPPPPPPPPk.......',
    '....k...kkkkkkkk........',
  ]),

  sky_knight_idle: normalizeGrid([
    '........kkkkkkkk........',
    '.......kggggggggk.......',
    '......kgsswwwwssgk......',
    '......kgsdkbbkdsgk......',
    '.......kddddddddk.......',
    '..kk...kkggssggkk.......',
    '.kwwk.kggssssssggk......',
    '.ksskkggssggggssggk.....',
    '..kskkgsssggggsssgk.....',
    '..kskkgssssssssssgk.....',
    '...kk.kggssssssggk......',
    '......kssggggggssk......',
    '......kssssssssssk......',
    '.......kdddkkdddk.......',
    '.......kssdkkdssk.......',
    '......kddddkkddddk......',
    '......kggggkkggggk......',
    '......kkkkkkkkkkkk......',
  ]),

  // 32x32 Boss: Буровой Страж-01 (Phase 1 & Phase 2)
  boss_p1: normalizeGrid([
    '........kkkkkkkkkkkkkkkk........',
    '.......kddddddddddddddddk.......',
    '......kddssssssssssssssddk......',
    '.....kddssbbbbbbbbbbbbssddk.....',
    '.....kddsbbwwwwwwwwwwbbsddk.....',
    '....kdddmmbbbbbbbbbbbbmmdddk....',
    '...ksskkmmddddggggddddmmdddk....',
    '..kssskkmmddggbbbbggddmmdddk....',
    '.ksswskkmmddgbbwwbbgddmmdddk....',
    'ksswwskkmmddgbbwwbbgddmmdddk....',
    'ksswwskkmmddggbbbbggddmmdddk....',
    '.ksswskkmmddddggggddddmmdddk....',
    '..kssskkmmmmmmmmmmmmmmmmdddk....',
    '...ksskkdddOOddddddOOdddmmmk....',
    '....kddddddOOddddddOOddddmmk....',
    '....kddddddddddddddddddddmmk....',
    '....kdddmmmmmmmmmmmmmmdddmmk....',
    '....kdddmmddddggggddmmdddmmk....',
    '....kddddddddggggddddddddddk....',
    '.....kddddddkkkkkkkkddddddk.....',
    '.....kddddddkkkkkkkkddddddk.....',
    '.....kddddddkkkkkkkkddddddk.....',
    '....kdddddddkkkkkkkkdddddddk....',
    '....kssdddddkkkkkkkkssdddddk....',
    '....kdddddddkkkkkkkkdddddddk....',
    '....kkkkkkkkkkkkkkkkkkkkkkkk....',
  ]),

  boss_p2: normalizeGrid([
    '........kkkkkkkkkkkkkkkk........',
    '.......kRRRRRRRRRRRRRRRRk.......',
    '......kRRggggggggggggggRRk......',
    '.....kRRggrrrrrrrrrrrrggRRk.....',
    '.....kRRgrrwwwwwwwwwwrrgRRk.....',
    '....kRRRddrrrrrrrrrrrrddRRRk....',
    '...kggkkddddrryyyyrrddddRRRk....',
    '..kgggkdddrryywwwwyyrrddRRRk....',
    '.kggwgkdddrrywwwwwwyrrddRRRk....',
    'kggwwgkdddrrywwwwwwyrrddRRRk....',
    'kggwwgkdddrryywwwwyyrrddRRRk....',
    '.kggwgkddddrrryyyyrrddddRRRk....',
    '..kgggkddddddddddddddddddRRk....',
    '...kggkkRRRggRRRRRRggRRRdddk....',
    '....kRRRRRRggRRRRRRggRRRRddk....',
    '....kRRRRRRRRRRRRRRRRRRRRddk....',
    '....kRRRddddddddddddddRRRddk....',
    '....kRRRddRRRRggggRRddRRRddk....',
    '....kRRRRRRRRggggRRRRRRRRRRk....',
    '.....kRRRRRRkkkkkkkkRRRRRRk.....',
    '.....kRRRRRRkkkkkkkkRRRRRRk.....',
    '.....kRRRRRRkkkkkkkkRRRRRRk.....',
    '....kRRRRRRRkkkkkkkkRRRRRRRk....',
    '....kggRRRRRkkkkkkkkggRRRRRk....',
    '....kRRRRRRRkkkkkkkkRRRRRRRk....',
    '....kkkkkkkkkkkkkkkkkkkkkkkk....',
  ]),

  // =========================================================================
  // FIELD OBJECTS & FOREST PROPS
  // =========================================================================
  crystal_prism: normalizeGrid([
    '.......kk.......',
    '......kwwk......',
    '.....kwiibk.....',
    '....kwiibbbk....',
    '...kwiibbbBBk...',
    '..kwiibbbbBBBk..',
    '..kwiibbbbBBBk..',
    '..kwiibbbBBBBk..',
    '...kiibbbBBBk...',
    '....kibbbBBk....',
    '.....kibBBk.....',
    '......kBBk......',
    '.......kk.......',
    '................',
    '................',
    '................',
  ]),

  spiral_mine: normalizeGrid([
    '....kkkk....',
    '..kkOOOOkk..',
    '.kOoggggoOk.',
    '.kOgrrrrgOk.',
    'kOgrrwwrrgOk',
    'kOgrrwwrrgOk',
    '.kOgrrrrgOk.',
    '.kOoggggoOk.',
    '..kkOOOOkk..',
    '....kkkk....',
  ]),

  pine_tree: normalizeGrid([
    '.......kk.......',
    '......keek......',
    '.....keLEek.....',
    '....keLEEEek....',
    '...kGEEEEGGk....',
    '....keLEEEk.....',
    '...keLEEEEEk....',
    '..keLEEEEEGGk...',
    '.kGEEEEEEEGGGk..',
    '...keLEEEEEk....',
    '..keLEEEEEEEk...',
    '.keLEEEEEEGGGk..',
    'kGEEEEEEEEGGGGk.',
    'kGGGGGGGGGGGGGk.',
    '.....kTTTk......',
    '.....kTTTk......',
    '....kTTTTTk.....',
    '....kkkkkkk.....',
  ]),

  moss_rock: normalizeGrid([
    '....kkkkkk......',
    '..kkeLLLLekk....',
    '.keeeeEEEEmmk...',
    'kssmmEEEEmmmDk..'.replace('D', 'd'),
    'kssmmmmmmmmddk..',
    'kmmmmmmddddddk..',
    '.kkkkkkkkkkkk...',
  ]),

  // =========================================================================
  // 16x16 CRISP PIXEL-ART SKILL & UI PICTOGRAMS (Zero Emojis!)
  // =========================================================================
  icon_arrow: normalizeGrid([
    '................',
    '..........kkkkk.',
    '.........kewwwk.',
    '........keewwk..',
    '.......kEeeek...',
    '......kTTeek....',
    '.....kTTTk......',
    '....kTTTk.......',
    '...kTTTk........',
    '..kwTTk.........',
    '.kwwTk..........',
    '.kwwk...........',
    '..kk............',
    '................',
    '................',
    '................',
  ]),

  icon_book: normalizeGrid([
    '................',
    '...kkkkkkkkkk...',
    '..kOOggggggOOk..',
    '..kOoffffffoOk..',
    '..kOofkkkkfoOk..',
    '..kOoffffffoOk..',
    '..kOofkkkkfoOk..',
    '..kOoffffffoOk..',
    '..kOofkkkffoOk..',
    '..kOoffffffoOk..',
    '..kOOggggggOOk..',
    '..kTTssssssTTk..',
    '...kkkkkkkkkk...',
    '................',
    '................',
    '................',
  ]),

  icon_tower: normalizeGrid([
    '.....kk..kk.....',
    '....kddkkddk....',
    '....kddddddk....',
    '.....kssddk.....',
    '.....ksbddk.....',
    '.....kssddk.....',
    '....kddssddk....',
    '....kddbbddk....',
    '....kddssddk....',
    '...kdddssdddk...',
    '...kdddkkdddk...',
    '..kddddkkddddk..',
    '..kddddkkddddk..',
    '.kGGGGGGGGGGGGk.',
    '.kkkkkkkkkkkkkk.',
    '................',
  ]),

  icon_mine: normalizeGrid([
    '......kk........',
    '.....kyyk.......',
    '....kkooggk.....',
    '...kOooooOOk....',
    '..kOorrrroOOk...',
    '.kOorwwwwroOOk..',
    '.kOorwrrwroOOk..',
    '.kOorwwwwroOOk..',
    '.kOorrrrroOOk...',
    '..kOoooooOOk....',
    '...kOOOOOOk.....',
    '....kkkkkk......',
    '................',
    '................',
    '................',
    '................',
  ]),

  icon_slash: normalizeGrid([
    '................',
    '...........kkk..',
    '..........kwwk..',
    '.........ksswk..',
    '........ksssk...',
    '.......ksssk....',
    '......ksssk.....',
    '.....krrsk......',
    '....krrsk.......',
    '...krrrk........',
    '..kRrrk.........',
    '.kRRkk..........',
    '..kk...kk.......',
    '......krrk......',
    '.......kk.......',
    '................',
  ]),

  icon_shadow_step: normalizeGrid([
    '................',
    '.........kkkk...',
    '........krrwwk..',
    '.......krrwwk...',
    '.....kkrrssk....',
    '....kgggrsk.....',
    '...kggyygk......',
    '..kgywwygk......',
    '...krrgggk......',
    '..krrsskk.......',
    '.kRRssk.........',
    '.kRRkk..........',
    '..kk............',
    '................',
    '................',
    '................',
  ]),

  icon_prism: normalizeGrid([
    '.......kk.......',
    '......kwwk......',
    '.....kwiibk.....',
    '....kwiibbbk....',
    '...kwiibbbBBk...',
    '..kwiibbbbBBBk..',
    '.kwiibbbbbBBBBk.',
    '.kwiibbbbBBBBBk.',
    '..kiibbbbBBBBk..',
    '...kibbbbBBBk...',
    '....kibbbBBk....',
    '.....kibBBk.....',
    '......kBBk......',
    '.......kk.......',
    '................',
    '................',
  ]),

  icon_frost: normalizeGrid([
    '.......kk.......',
    '......kwwk......',
    '...kk.kiik.kk...',
    '..kwwkbiibkwwk..',
    '...kibbiibbik...',
    '....kibwwbik....',
    '.kk.kbwwwwbk.kk.',
    'kwwibbwwwwbbiwwk',
    '.kk.kbwwwwbk.kk.',
    '....kibwwbik....',
    '...kibbiibbik...',
    '..kwwkbiibkwwk..',
    '...kk.kiik.kk...',
    '......kwwk......',
    '.......kk.......',
    '................',
  ]),

  icon_shield: normalizeGrid([
    '....kkkkkkkk....',
    '..kkggggggggkk..',
    '.kgBBBBBBBBBBgk.',
    '.kgBbbbbbbbbBgk.',
    '.kgBbbyyybbbBgk.',
    '.kgBbywwwybbBgk.',
    '.kgBbywBwybbBgk.',
    '.kgBbbyyybbbBgk.',
    '..kgBbbbbbbBgk..',
    '..kgBbbbbbbBgk..',
    '...kgBbbbbBgk...',
    '....kgBbbBgk....',
    '.....kgBBgk.....',
    '......kggk......',
    '.......kk.......',
    '................',
  ]),

  icon_impulse: normalizeGrid([
    '................',
    '..........kkk...',
    '........kkbbwk..',
    '......kkbbwwwk..',
    '....kkBBbbwwk...',
    '..kkBBBBbbwk....',
    '.kBBBBbbbbk.....',
    '.kBBbbwwwwk.....',
    '..kkBBbbbk......',
    '....kkBBk.......',
    '......kk........',
    '................',
    '................',
    '................',
    '................',
    '................',
  ]),

  icon_overdrive: normalizeGrid([
    '.......kk.......',
    '......kyyk......',
    '.....kywwyk.....',
    '....kgywwygk....',
    '...kgywbbwygk...',
    '..kggywbwwyggk..',
    '.kggyywwwwyyggk.',
    '..kkggyyyyggkk..',
    '....kggyyggk....',
    '...kggyyyyggk...',
    '..kggyywwyyggk..',
    '...kggyyyyggk...',
    '....kkggggkk....',
    '......kkkk......',
    '................',
    '................',
  ]),

  icon_sound_on: normalizeGrid([
    '................',
    '.......kk.......',
    '......kssk..kk..',
    '.....ksssk...kk.',
    '..kkkssssk.kk.kk',
    '.ksssssssk..k..k',
    '.ksssssssk..k..k',
    '.ksssssssk..k..k',
    '..kkkssssk.kk.kk',
    '.....ksssk...kk.',
    '......kssk..kk..',
    '.......kk.......',
    '................',
    '................',
    '................',
    '................',
  ]),

  icon_sound_off: normalizeGrid([
    '................',
    '.......kk.......',
    '......kssk......',
    '.....ksssk.k..k.',
    '..kkkssssk.kk.k.',
    '.ksssssssk..kk..',
    '.ksssssssk..kk..',
    '.ksssssssk.k.kk.',
    '..kkkssssk.k..k.',
    '.....ksssk......',
    '......kssk......',
    '.......kk.......',
    '................',
    '................',
    '................',
    '................',
  ]),

  icon_pause: normalizeGrid([
    '................',
    '................',
    '...kkkk..kkkk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kssk..kssk...',
    '...kkkk..kkkk...',
    '................',
    '................',
    '................',
    '................',
  ]),

  icon_campfire: normalizeGrid([
    '................',
    '.......kk.......',
    '......krrk......',
    '.....krook......',
    '....kroggok.....',
    '...krogyygok....',
    '...kogywygok....',
    '...kogywygok....',
    '....kogygok.....',
    '....koooook.....',
    '..kkTTTTTTkk....',
    '.kTTtTTTTtTTk...',
    '..kkTTTTTTkk....',
    '....kkkkkk......',
    '................',
    '................',
  ]),
};

function compileGrid(rows, whiteFlash = false) {
  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const color = PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = whiteFlash ? (ch === 'k' ? '#fef08a' : '#ffffff') : color;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

export class PixelSpriteBank {
  constructor() {
    /** @type {Map<string, HTMLCanvasElement>} */
    this.cache = new Map();
    /** @type {Map<string, string>} */
    this.dataUrlCache = new Map();
  }

  /**
   * @param {keyof typeof SPRITE_GRIDS} key
   * @param {{ flash?: boolean }} [opts]
   */
  get(key, opts = {}) {
    const cacheKey = opts.flash ? `${key}__flash` : key;
    const existing = this.cache.get(cacheKey);
    if (existing) return existing;

    const grid = SPRITE_GRIDS[key];
    if (!grid) throw new Error(`Unknown pixel sprite key: ${key}`);
    const compiled = compileGrid(grid, Boolean(opts.flash));
    this.cache.set(cacheKey, compiled);
    return compiled;
  }

  /**
   * Export a crisp integer-scaled pixel icon as a PNG data URL for DOM HUD buttons.
   * @param {keyof typeof SPRITE_GRIDS} key
   * @param {number} [scale]
   */
  toDataUrl(key, scale = 3) {
    const cacheKey = `${key}@${scale}`;
    const cached = this.dataUrlCache.get(cacheKey);
    if (cached) return cached;

    const src = this.get(key);
    const side = Math.max(src.width, src.height);
    const out = document.createElement('canvas');
    out.width = side * scale;
    out.height = side * scale;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      const ox = Math.floor((side - src.width) * 0.5) * scale;
      const oy = Math.floor((side - src.height) * 0.5) * scale;
      ctx.drawImage(src, ox, oy, src.width * scale, src.height * scale);
    }
    const url = out.toDataURL('image/png');
    this.dataUrlCache.set(cacheKey, url);
    return url;
  }

  /**
   * Draw crisp integer-scaled pixel sprite anchored at bottom-center (x, y).
   */
  draw(ctx, key, x, y, scale = 3, opts = {}) {
    const img = this.get(key, opts);
    const dw = Math.round(img.width * scale);
    const dh = Math.round(img.height * scale);
    const dx = Math.round(x - dw * 0.5);
    const dy = Math.round(y - dh);

    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;
  }
}

export const sharedSpriteBank = new PixelSpriteBank();
