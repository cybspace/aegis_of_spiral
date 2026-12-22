/**
 * Fantasy JRPG Gilded Pixel-Style Icon Bank (matching anime.jpg & anime2.jpg).
 * Also exposes getThemeIconUrl(key, theme) to seamlessly switch between
 * JRPG Fantasy icons/portraits and the preserved Sumi-e Ink icons.
 */

import { getJrpgSpriteUrl } from './jrpg-sprites.js';
import { getSumiIconUrl } from './sumi-icons.js';

const JRPG_ICON_PATHS = {
  icon_shield: `
    <path d="M32 6 L54 15 L50 42 C48 51 40 57 32 60 C24 57 16 51 14 42 L10 15 Z" fill="#1e3a8a" stroke="#facc15" stroke-width="4" stroke-linejoin="round"/>
    <path d="M32 13 L48 20 L45 40 C43 47 37 52 32 54 C27 52 21 47 19 40 L16 20 Z" fill="#2563eb" opacity="0.55"/>
    <path d="M32 17 V48 M21 29 H43" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
  `,
  icon_impulse: `
    <path d="M12 52 L24 40 L48 12 L52 16 L28 44 L16 56 Z" fill="#e2e8f0" stroke="#1e293b" stroke-width="2.5"/>
    <path d="M22 14 C38 14 52 28 52 44" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
    <path d="M28 18 C40 20 48 30 48 42" fill="none" stroke="#e0f2fe" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M16 36 L28 48" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
  `,
  icon_overdrive: `
    <circle cx="32" cy="32" r="22" fill="#92400e" stroke="#fde047" stroke-width="3"/>
    <path d="M32 6 L37 23 L55 18 L42 32 L55 46 L37 41 L32 58 L27 41 L9 46 L22 32 L9 18 L27 23 Z" fill="#facc15" stroke="#451a03" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="7" fill="#fffbeb"/>
  `,
  icon_arrow: `
    <path d="M12 52 L50 14" stroke="#854d0e" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M36 14 L54 10 L50 28 L43 21 Z" fill="#4ade80" stroke="#14532d" stroke-width="2"/>
    <path d="M10 44 L22 42 L20 54 L8 56 Z" fill="#fef3c7" stroke="#713f12" stroke-width="2"/>
    <path d="M22 42 L44 20" stroke="#86efac" stroke-width="2" stroke-linecap="round"/>
  `,
  icon_mine: `
    <circle cx="32" cy="37" r="17" fill="#334155" stroke="#facc15" stroke-width="3.5"/>
    <circle cx="26" cy="31" r="4" fill="#94a3b8" opacity="0.65"/>
    <path d="M32 20 C34 12 40 10 47 12" fill="none" stroke="#fbbf24" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="49" cy="12" r="6" fill="#f97316"/>
    <circle cx="49" cy="12" r="3" fill="#fef08a"/>
    <path d="M26 37 H38 M32 31 V43" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/>
  `,
  icon_slash: `
    <path d="M12 50 L46 12 L52 18 L20 54 Z" fill="#cbd5e1" stroke="#0f172a" stroke-width="2.5"/>
    <path d="M14 18 L48 52 L42 56 L10 24 Z" fill="#e2e8f0" stroke="#0f172a" stroke-width="2.5"/>
    <path d="M18 46 C30 34 40 24 52 14" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/>
  `,
  icon_shadow_step: `
    <path d="M12 48 C18 22 36 12 52 14 C40 22 34 32 38 46 C26 42 18 46 12 48 Z" fill="#dc2626" stroke="#fde047" stroke-width="2.5"/>
    <path d="M16 52 L50 18" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/>
  `,
  icon_prism: `
    <polygon points="32,6 52,32 32,58 12,32" fill="#38bdf8" stroke="#fde047" stroke-width="3.5"/>
    <polygon points="32,6 52,32 32,32" fill="#e0f2fe" opacity="0.75"/>
    <polygon points="32,32 52,32 32,58" fill="#0369a1" opacity="0.7"/>
    <circle cx="32" cy="32" r="6" fill="#fef08a"/>
  `,
  icon_frost: `
    <path d="M32 8 V56 M11 20 L53 44 M53 20 L11 44" stroke="#e0f2fe" stroke-width="4.5" stroke-linecap="round"/>
    <polygon points="32,19 43,32 32,45 21,32" fill="#38bdf8" stroke="#ffffff" stroke-width="2.5"/>
  `,
  icon_book: `
    <rect x="12" y="10" width="40" height="44" rx="4" fill="#7c2d12" stroke="#facc15" stroke-width="3.5"/>
    <rect x="18" y="14" width="28" height="36" fill="#fef3c7"/>
    <line x1="20" y1="10" x2="20" y2="54" stroke="#facc15" stroke-width="3"/>
    <path d="M25 24 H42 M25 32 H42 M25 40 H36" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
  `,
  icon_tower: `
    <path d="M18 56 L22 18 H42 L46 56 Z" fill="#475569" stroke="#facc15" stroke-width="3"/>
    <path d="M14 22 L32 6 L50 22 Z" fill="#1d4ed8" stroke="#fde047" stroke-width="2.5"/>
    <rect x="28" y="28" width="8" height="10" rx="4" fill="#fde047"/>
    <rect x="27" y="44" width="10" height="12" fill="#1e293b"/>
  `,
  icon_campfire: `
    <path d="M14 52 L50 44 M14 44 L50 52" stroke="#78350f" stroke-width="6" stroke-linecap="round"/>
    <path d="M32 8 C44 22 48 34 42 44 C38 49 26 49 22 44 C16 34 20 22 32 8 Z" fill="#ea580c"/>
    <path d="M32 18 C39 28 41 35 37 43 C34 46 30 46 27 43 C23 35 25 28 32 18 Z" fill="#facc15"/>
    <circle cx="32" cy="36" r="5" fill="#fffbeb"/>
  `,
  icon_sound_on: `
    <path d="M13 24 H23 L36 13 V51 L23 40 H13 Z" fill="#fef3c7" stroke="#1e293b" stroke-width="2"/>
    <path d="M43 23 C49 28 49 36 43 41 M49 17 C57 25 57 39 49 47" fill="none" stroke="#facc15" stroke-width="3.5" stroke-linecap="round"/>
  `,
  icon_sound_off: `
    <path d="M13 24 H23 L36 13 V51 L23 40 H13 Z" fill="#94a3b8"/>
    <path d="M42 23 L54 41 M54 23 L42 41" stroke="#f87171" stroke-width="4" stroke-linecap="round"/>
  `,
  icon_pause: `
    <rect x="17" y="13" width="11" height="38" rx="2" fill="#fef3c7" stroke="#d4af37" stroke-width="2"/>
    <rect x="36" y="13" width="11" height="38" rx="2" fill="#fef3c7" stroke="#d4af37" stroke-width="2"/>
  `,
  icon_theme: `
    <circle cx="32" cy="32" r="22" fill="#1e3a8a" stroke="#facc15" stroke-width="3.5"/>
    <path d="M32 10 A22 22 0 0 1 32 54 Z" fill="#f3ebd8"/>
    <circle cx="32" cy="22" r="4" fill="#1e3a8a"/>
    <circle cx="32" cy="42" r="4" fill="#facc15"/>
  `,
};

const jrpgUrlCache = new Map();

export function getJrpgIconUrl(key) {
  // Use actual extracted anime.jpg character portraits for companion cards!
  if (key === 'lira_idle' || key === 'ren_idle' || key === 'elias_idle' || key === 'hero_idle') {
    return getJrpgSpriteUrl(key);
  }
  if (jrpgUrlCache.has(key)) return jrpgUrlCache.get(key);
  const inner = JRPG_ICON_PATHS[key] || JRPG_ICON_PATHS.icon_shield;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  jrpgUrlCache.set(key, url);
  return url;
}

/**
 * Unified icon getter respecting active visual theme ('jrpg' vs 'sumi').
 * @param {string} key
 * @param {'jrpg' | 'sumi'} theme
 */
export function getThemeIconUrl(key, theme = 'jrpg') {
  if (theme === 'sumi') {
    if (key === 'icon_theme') return getJrpgIconUrl('icon_theme');
    return getSumiIconUrl(key);
  }
  return getJrpgIconUrl(key);
}
