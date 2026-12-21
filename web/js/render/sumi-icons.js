/**
 * Crisp Calligraphic Sumi-e & Gold Leaf SVG Icon Bank.
 * Zero external network dependencies — returns crisp scalable data URLs
 * matching the Ink, Rice Paper & Vermilion Hanko Seal aesthetic.
 */

const ICON_PATHS = {
  icon_shield: `
    <path d="M32 6 L54 16 L50 42 C48 50 41 56 32 60 C23 56 16 50 14 42 L10 16 Z" fill="#181512" stroke="#facc15" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 18 C40 18 44 24 44 30 C44 38 37 43 30 43 C24 43 21 38 21 33 C21 28 25 25 30 25 C34 25 36 28 36 31 C36 34 33 36 30 36" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/>
  `,
  icon_impulse: `
    <path d="M10 46 L52 16 L40 42 L28 38 L16 52 Z" fill="#facc15" stroke="#181512" stroke-width="3" stroke-linejoin="round"/>
    <path d="M26 30 L52 16" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
  `,
  icon_overdrive: `
    <path d="M32 6 L38 24 L56 20 L42 34 L54 50 L35 42 L32 58 L29 42 L10 50 L22 34 L8 20 L26 24 Z" fill="#facc15" stroke="#181512" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="7" fill="#dc2626"/>
  `,
  icon_arrow: `
    <path d="M12 52 L50 14" stroke="#f3ead6" stroke-width="4" stroke-linecap="round"/>
    <path d="M36 14 L52 12 L50 28 L44 20 Z" fill="#facc15"/>
    <path d="M10 46 L20 44 L18 54 L8 56 Z" fill="#4ade80"/>
  `,
  icon_mine: `
    <circle cx="32" cy="36" r="16" fill="#181512" stroke="#facc15" stroke-width="3.5"/>
    <path d="M32 20 L36 10 L46 12" fill="none" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="48" cy="12" r="5" fill="#fde047"/>
    <path d="M25 36 L39 36 M32 29 L32 43" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
  `,
  icon_slash: `
    <path d="M14 52 C22 32 34 20 52 10 C42 26 32 38 22 54 Z" fill="#f3ead6" stroke="#181512" stroke-width="2.5"/>
    <path d="M18 48 C28 36 38 26 50 14" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="44" cy="46" r="4" fill="#dc2626"/>
    <circle cx="52" cy="38" r="2.5" fill="#dc2626"/>
  `,
  icon_shadow_step: `
    <path d="M10 48 L34 12 L30 30 L54 16 L30 54 L34 34 Z" fill="#fde047" stroke="#181512" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 22 L28 18" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>
  `,
  icon_prism: `
    <polygon points="32,6 52,32 32,58 12,32" fill="#38bdf8" stroke="#f3ead6" stroke-width="3"/>
    <polygon points="32,6 52,32 32,32" fill="#bae6fd" opacity="0.7"/>
    <polygon points="32,32 52,32 32,58" fill="#0284c7" opacity="0.65"/>
  `,
  icon_frost: `
    <path d="M32 8 L32 56 M10 20 L54 44 M54 20 L10 44" stroke="#bae6fd" stroke-width="4" stroke-linecap="round"/>
    <polygon points="32,20 42,32 32,44 22,32" fill="#38bdf8" stroke="#ffffff" stroke-width="2.5"/>
  `,
  icon_book: `
    <rect x="12" y="10" width="40" height="44" rx="2" fill="#f3ead6" stroke="#181512" stroke-width="3.5"/>
    <line x1="20" y1="10" x2="20" y2="54" stroke="#b91c1c" stroke-width="3"/>
    <path d="M26 22 H44 M26 32 H44 M26 42 H38" stroke="#181512" stroke-width="3" stroke-linecap="round"/>
  `,
  icon_tower: `
    <path d="M18 56 L22 16 L42 16 L46 56 Z" fill="#181512" stroke="#facc15" stroke-width="3"/>
    <path d="M14 20 L32 6 L50 20 Z" fill="#b91c1c" stroke="#181512" stroke-width="2.5"/>
    <path d="M18 32 H46 M17 44 H47" stroke="#facc15" stroke-width="2.5"/>
  `,
  icon_campfire: `
    <path d="M14 50 L50 42 M14 42 L50 50" stroke="#78350f" stroke-width="5" stroke-linecap="round"/>
    <path d="M32 10 C42 22 46 32 42 42 C38 48 26 48 22 42 C18 32 22 22 32 10 Z" fill="#dc2626"/>
    <path d="M32 20 C38 28 40 35 36 42 C33 45 31 45 28 42 C24 35 26 28 32 20 Z" fill="#facc15"/>
  `,
  icon_sound_on: `
    <path d="M14 24 H24 L36 14 V50 L24 40 H14 Z" fill="#f3ead6"/>
    <path d="M43 24 C48 28 48 36 43 40 M49 18 C57 25 57 39 49 46" fill="none" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
  `,
  icon_sound_off: `
    <path d="M14 24 H24 L36 14 V50 L24 40 H14 Z" fill="#a8a29e"/>
    <path d="M42 24 L54 40 M54 24 L42 40" stroke="#dc2626" stroke-width="4" stroke-linecap="round"/>
  `,
  icon_pause: `
    <rect x="18" y="14" width="10" height="36" fill="#f3ead6"/>
    <rect x="36" y="14" width="10" height="36" fill="#f3ead6"/>
  `,
  // Hero portraits for Recruit Card
  lira_idle: `
    <circle cx="32" cy="32" r="28" fill="#181512" stroke="#4ade80" stroke-width="3"/>
    <path d="M14 54 C18 36 22 26 32 26 C42 26 46 36 50 54 Z" fill="#1b3a29"/>
    <circle cx="32" cy="24" r="10" fill="#11100f"/>
    <path d="M22 28 C12 26 8 34 6 40 C14 38 20 35 24 32 Z" fill="#dc2626"/>
    <path d="M44 14 C54 24 54 40 44 50" fill="none" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="28" y1="32" x2="56" y2="32" stroke="#f3ead6" stroke-width="2.5"/>
  `,
  ren_idle: `
    <circle cx="32" cy="32" r="28" fill="#181512" stroke="#dc2626" stroke-width="3"/>
    <path d="M20 22 L16 10 L28 18 L36 18 L48 10 L44 22 Z" fill="#1f1b18"/>
    <circle cx="32" cy="26" r="10" fill="#1f1b18"/>
    <path d="M27 25 L31 27 M37 25 L33 27" stroke="#facc15" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M14 54 C18 36 24 32 32 32 C40 32 46 36 50 54 Z" fill="#991b1b"/>
    <path d="M40 34 L56 18 M24 34 L8 18" stroke="#f3ead6" stroke-width="3" stroke-linecap="round"/>
  `,
  elias_idle: `
    <circle cx="32" cy="32" r="28" fill="#181512" stroke="#38bdf8" stroke-width="3"/>
    <circle cx="32" cy="24" r="15" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M14 54 C18 30 24 18 32 14 C40 18 46 30 50 54 Z" fill="#1e3a8a"/>
    <polygon points="48,14 54,24 48,34 42,24" fill="#38bdf8" stroke="#ffffff" stroke-width="1.5"/>
  `,
};

const urlCache = new Map();

/**
 * Return a crisp SVG data URL for any calligraphic icon key.
 * @param {string} key
 */
export function getSumiIconUrl(key) {
  if (urlCache.has(key)) return urlCache.get(key);
  const inner = ICON_PATHS[key] || ICON_PATHS.icon_shield;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  urlCache.set(key, url);
  return url;
}
