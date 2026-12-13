import { HAT_ON_BADGE, HAT_SVG } from '@/lib/santa-hat';

/* True from 1 December to 6 January (London), as decided when the site was built (src/lib/season.mjs). */
export const XMAS = process.env.XMAS_SEASON === '1';

/* The Santa hat over a round badge (the R in the header, footer and on the Instagram page). Put it inside a
   `relative` box the size of the badge, after the badge: it spills out over the top left corner. */
export default function SantaHat() {
  return (
    <svg
      aria-hidden="true"
      data-santa-hat
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
    >
      <g transform={HAT_ON_BADGE} dangerouslySetInnerHTML={{ __html: HAT_SVG }} />
    </svg>
  );
}
