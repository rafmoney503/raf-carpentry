/* Christmas on the website: the Santa hat on the R (header, footer, the Instagram page and the browser tab) shows
   from 1 December to 6 January, by the London date. It is decided when the site is built (next.config.ts puts it in
   process.env.XMAS_SEASON, so the page and the browser agree); the daily cron (/api/reviews/refresh) starts a new
   build when the date has moved in or out of the season, so it comes on and goes off by itself.
   SEASON_XMAS=on|off in Vercel forces it either way. */

/** @param {Date} [d] */
export function isChristmas(d = new Date()) {
  const force = (process.env.SEASON_XMAS || '').toLowerCase();
  if (force === 'on') return true;
  if (force === 'off') return false;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', month: 'numeric', day: 'numeric' }).formatToParts(d);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  return month === 12 || (month === 1 && day <= 6);
}
