import { R_MARK } from '@/lib/r-logo';
import { HAT_ON_R, HAT_SVG } from '@/lib/santa-hat';

/* The browser tab's icon: the R, ink (white when the browser is in dark mode), wearing the Santa hat from 1 December
   to 6 January (src/lib/season.mjs; decided when the site is built). Was src/app/icon.svg. */
export const contentType = 'image/svg+xml';
export const dynamic = 'force-static';

export default function Icon() {
  const xmas = process.env.XMAS_SEASON === '1';
  const box = xmas ? '-284.5 -210.1 1225.1 1225.1' : '-112.8 -20 1040 1040';
  const hat = xmas ? `<g transform="${HAT_ON_R}">${HAT_SVG}</g>` : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">` +
    '<style>.r{fill:#16191c}@media (prefers-color-scheme:dark){.r{fill:#ffffff}}</style>' +
    `<path class="r" d="${R_MARK.stem} ${R_MARK.bowl}"/>${hat}</svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
}
