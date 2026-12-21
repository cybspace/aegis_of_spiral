/**
 * Crisp 16-bit JRPG Pixel-Art Sprite Compiler & Cache.
 * Converts compact character-grid pixel maps into offscreen canvases
 * rendered with nearest-neighbor (imageSmoothingEnabled = false).
 * Zero external PNG fetch latency; supports palette swaps & animation frames.
 */

/** @type {Record<string, string>} */
export const PALETTE = {
  '.': '',          // transparent
  'k': '#090c14',   // deep pixel outline
  'w': '#f8fafc',   // pure white highlight
  's': '#cbd5e1',   // light steel
  'm': '#64748b',   // mid steel
  'd': '#334155',   // dark steel / armor
  'n': '#1e293b',   // navy shadow
  'b': '#38bdf8',   // spiral cyan
  'B': '#0284c7',   // deep cyan
  'y': '#fef08a',   // bright gold / flash
  'g': '#facc15',   // gold
  'o': '#f59e0b',   // amber / brass
  'O': '#b45309',   // dark bronze
  'r': '#ef4444',   // crimson / danger
  'R': '#991b1b',   // dark crimson
  'p': '#c084fc',   // light purple / arcane
  'P': '#7e22ce',   // deep purple
  'e': '#4ade80',   // bright slime green
  'E': '#15803d',   // dark green
  'f': '#fde68a',   // warm skin / visor
  'c': '#fb923c',   // copper / orange hair
  't': '#78350f',   // brown earth / fur
  'T': '#451a03',   // dark brown
  'i': '#a5f3fc',   // ice crystal
};

/**
 * Raw 16x16 and 20x20 pixel art grids.
 * Heroes face top-right (toward enemies); enemies face bottom-left (toward heroes).
 */
const SPRITE_GRIDS = {
  hero_idle: [
    '....kkkk........',
    '...kddddk.......',
    '..kdssbbdk..kk..',
    '..kdddddk..kbgk.',
    '...kkkkk..kbsbgk',
    '..kBBddkk.kbybgk',
    '.kBBddddk.kbgbgk',
    '.kBBddsskkkbsbgk',
    '.kBBddssdkkbbbgk',
    '..kBdddddkkbgbgk',
    '..kBdnnddkkbbgk.',
    '...kdkkdk..kggk.',
    '...kdkkdk...kk..',
    '..kddkkddk......',
    '..kkkkkkkk......',
    '................',
  ],
  hero_guard: [
    '.....kkkk.......',
    '....kddddk...kk.',
    '...kdssbbdk.kbgk',
    '...kdddddk.kbsbg',
    '....kkkkk..kbybg',
    '...kBBddkk.kbgbg',
    '..kBBddddkkkbsbg',
    '..kBBddssdkkbbbg',
    '..kBBddssdkkbgbg',
    '...kBdddddkkbbgk',
    '...kBdnnddk.kggk',
    '....kdkkdk...kk.',
    '...kddkkddk.....',
    '...kkkkkkkk.....',
    '................',
    '................',
  ],
  hero_overdrive: [
    '....kkkk........',
    '...kggggk.......',
    '..kgyywwgk..kk..',
    '..kgggggk..kgyk.',
    '...kkkkk..kgywgk',
    '..kOOggkk.kgywgk',
    '.kOOggggk.kgybgk',
    '.kOOggyykkkgywgk',
    '.kOOggyygkkgybgk',
    '..kOgggggkkgwgk.',
    '..kOgnnggk.kgyk.',
    '...kgkkgk...kk..',
    '...kgkkgk.......',
    '..kggkkggk......',
    '..kkkkkkkk......',
    '................',
  ],

  // Kira — Spiral Mechanic (copper hair, goggles, huge steam wrench)
  kira_idle: [
    '....kkkk........',
    '...kcccck...kkk.',
    '..kccggcck.ksssk',
    '..kccffcck.ksmk.',
    '...kffffk..ksk..',
    '...kkoook.ksk...',
    '..kOooooOksk....',
    '..kOoddoOsk.....',
    '..kOooooOk......',
    '...koooook......',
    '...kddddk.......',
    '...kdkkdk.......',
    '..kddkkddk......',
    '..kkkkkkkk......',
    '................',
    '................',
  ],
  kira_cast: [
    '....kkkk....kkk.',
    '...kcccck..ksssk',
    '..kccggcck.kgygk',
    '..kccffcck..ksk.',
    '...kffffk..ksk..',
    '...kkoook.ksk...',
    '..kOooooOksk....',
    '..kOoddoOkk.....',
    '..kOooooOk......',
    '...koooook......',
    '...kddddk.......',
    '...kdkkdk.......',
    '..kddkkddk......',
    '..kkkkkkkk......',
    '................',
    '................',
  ],

  // Elias — Ishtar Mage (hooded azure/gold robes, crystal staff)
  elias_idle: [
    '....kkkk....kk..',
    '...kBBBBk..kiik.',
    '..kBBggBBk.kibik',
    '..kBffffBk..kik.',
    '...kffffk...kOk.',
    '..kBBggBBk..kOk.',
    '..kBbbbbBk..kOk.',
    '.kBBbggbBBkkOk..',
    '.kBBbbbbBBkkOk..',
    '.kBBbggbBBk.kOk.',
    '..kBbbbbBk..kOk.',
    '..kBBggBBk..kOk.',
    '..kBBBBBBk...kk.',
    '..kkkkkkkk......',
    '................',
    '................',
  ],
  elias_cast: [
    '....kkkk...kkkk.',
    '...kBBBBk.kiwwik',
    '..kBBggBBkkibwik',
    '..kBffffBk.kiik.',
    '...kffffk...kOk.',
    '..kBBggBBk..kOk.',
    '..kBbbbbBkkkOk..',
    '.kBBbggbBBkkOk..',
    '.kBBbbbbBBk.kOk.',
    '.kBBbggbBBk.kOk.',
    '..kBbbbbBk..kOk.',
    '..kBBggBBk..kOk.',
    '..kBBBBBBk...kk.',
    '..kkkkkkkk......',
    '................',
    '................',
  ],

  // Ren — Beastman Assassin (wolf ears, crimson scarf, dual daggers)
  ren_idle: [
    '..kk....kk......',
    '..ktk..ktk......',
    '..kttkkttk......',
    '..kttttttk..kk..',
    '..ktgttgtk.kssk.',
    '...kttttk..ksk..',
    '..krrrrrrkksk...',
    '.krrddddrrkk....',
    '.krddddddk......',
    '..kddrrddk.kkk..',
    '..kddddddkkssk..',
    '...kdkkdk..kk...',
    '...kdkkdk.......',
    '..kddkkddk......',
    '..kkkkkkkk......',
    '................',
  ],
  ren_cast: [
    '...kk....kk..kk.',
    '...ktk..ktk.kwwk',
    '...kttkkttk.kssk',
    '...kttttttk.ksk.',
    '...ktgttgtkksk..',
    '....kttttkksk...',
    '..krrrrrrrkk....',
    '.krrddddrrk.....',
    '.krddddddk......',
    '..kddrrddk......',
    '...kdkkdk.......',
    '..kddkkddk......',
    '..kkkkkkkk......',
    '................',
    '................',
    '................',
  ],

  // Field Objects: Crystal Prism & Spiral Mine
  crystal_prism: [
    '.......kk.......',
    '......kwwk......',
    '.....kwiibk.....',
    '....kwiibbbk....',
    '...kwiibbbBBk...',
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
    '................',
  ],
  spiral_mine: [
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
  ],

  // Enemies (facing bottom-left)
  slime_idle: [
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkeeeeee kk..'.replace(' ', ''),
    '..keeewwwwweek..',
    '.keeewweeeeeeek.',
    '.keekkeekeeeeek.',
    '.keekkeekeeeeek.',
    'keeeeeeeEEEEEeek',
    'keeeeeEEEEEEEEek',
    'keeeEEEEEEEEEEek',
    '.kEEEEEEEEEEEEk.',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
  ],
  mole_idle: [
    '................',
    '......kkkkkk....',
    '....kkttttttkk..',
    '...kttttttttttk.',
    '..kttggttttttttk',
    '.kskttggtttttttk',
    'ksskttttttTTtttk',
    'kssskttttTTTTttk',
    '.ksskkttTTTTTtk.',
    '..kskkttttttttk.',
    '...kktTTttttTTk.',
    '....kTTkttttTTk.',
    '....kkkkkkkkkkk.',
    '................',
    '................',
    '................',
  ],
  automaton_idle: [
    '....kkkkkkkk....',
    '...kddddddddk...',
    '...kdssssssdk...',
    '..kddmmmmmmddk..',
    '.ksskmmoommddk..',
    'kssskmmoommddk..',
    'kssskmmoommddk..',
    '.ksskmmoommddk..',
    '..kddmmmmmmddk..',
    '..kddOddddOddk..',
    '..kddddddddddk..',
    '...kddkkkkddk...',
    '...kddkkkkddk...',
    '..kdddkkkkdddk..',
    '..kkkkkkkkkkkk..',
    '................',
  ],
  rune_mage_idle: [
    '.....kkkkkk.....',
    '....kPPPPPPk....',
    '...kPPppppPPk...',
    '..kPPpkppkpPPk..',
    '..kPppgppgppPk..',
    '...kPPppppPPk...',
    '.kk.kPPPPPPk....',
    'kppkkPPggPPk....',
    'kpwpkPppppPk....',
    '.kk.kPPggPPk....',
    '..kOkPppppPk....',
    '..kOkPPggPPk....',
    '..kOkPPPPPPk....',
    '...kkkkkkkkk....',
    '................',
    '................',
  ],

  // 20x20 Boss: Буровой Страж-01
  boss_p1: [
    '.....kkkkkkkkkk.....',
    '....kddddddddddk....',
    '...kddssssssssddk...',
    '...kddbbbbbbbbddk...',
    '..kdddmmmmmmmmdddk..',
    '.ksskkmmggggmmdddk..',
    'kssskkmmgbbgmmdddk..',
    'ksssskmmgbbgmmdddk..',
    'kssskkmmggggmmdddk..',
    '.ksskkmmmmmmmmdddk..',
    '..kdddOOddddOOdddk..',
    '..kdddddddddddddmk..',
    '..kdddmmmmmmmmddmk..',
    '..kdddddddddddddmk..',
    '...kddddkkkkddddk...',
    '...kddddkkkkddddk...',
    '..kdddddkkkkdddddk..',
    '..kdddddkkkkdddddk..',
    '..kkkkkkkkkkkkkkkk..',
    '....................',
  ],
  boss_p2: [
    '.....kkkkkkkkkk.....',
    '....kRRRRRRRRRRk....',
    '...kRRggggggggRRk...',
    '...kRRrrrrrrrrRRk...',
    '..kRRRddddddddRRRk..',
    '.kggkkddrrrrddRRRk..',
    'kgggkdddrwwrddRRRk..',
    'kggggdddrwwrddRRRk..',
    'kgggkdddrwwrddRRRk..',
    '.kggkkddrrrrddRRRk..',
    '..kRRRggRRRRggRRRk..',
    '..kRRRRRRRRRRRRRdk..',
    '..kRRRggggggggRRdk..',
    '..kRRRRRRRRRRRRRdk..',
    '...kRRRRkkkkRRRRk...',
    '...kRRRRkkkkRRRRk...',
    '..kRRRRRkkkkRRRRRk..',
    '..kRRRRRkkkkRRRRRk..',
    '..kkkkkkkkkkkkkkkk..',
    '....................',
  ],
};

/**
 * Compile a pixel grid into an offscreen canvas.
 * @param {string[]} rows
 * @param {boolean} [whiteFlash]
 */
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
  }

  /**
   * Retrieve compiled sprite canvas (lazy-compiled & cached).
   * @param {keyof typeof SPRITE_GRIDS} key
   * @param {{ flash?: boolean }} [opts]
   */
  get(key, opts = {}) {
    const cacheKey = opts.flash ? `${key}__flash` : key;
    const existing = this.cache.get(cacheKey);
    if (existing) return existing;

    const grid = SPRITE_GRIDS[key];
    if (!grid) {
      throw new Error(`Unknown pixel sprite key: ${key}`);
    }
    const compiled = compileGrid(grid, Boolean(opts.flash));
    this.cache.set(cacheKey, compiled);
    return compiled;
  }

  /**
   * Draw a crisp integer-scaled pixel sprite anchored at bottom-center (x, y).
   */
  draw(ctx, key, x, y, scale = 3, opts = {}) {
    const img = this.get(key, opts);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = Math.round(x - dw * 0.5);
    const dy = Math.round(y - dh);

    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;
  }
}
