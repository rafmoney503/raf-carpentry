/* The Santa hat worn by the R at Christmas (src/lib/season.mjs), as SVG markup in its own units: upright, its fur
   band centred on 0,0 and 47 wide, the tip flopping to the right. Placed with a transform: SantaHat.tsx on the round
   badge, src/app/icon.ts on the browser tab's R. No imports, so the icon route can use it too. */
export const HAT_SVG =
  '<path d="M-19 -2C-21 -19 -9 -34 9 -36C23 -37.5 32 -29 30.5 -16L25.5 -17C25 -23.5 19.5 -27 13.5 -24.5C13 -16 16 -8 19 -2Z" fill="#d6282b"/>' +
  '<path d="M5 -2C7.5 -11 10 -19 13.5 -24.5C13 -16 16 -8 19 -2Z" fill="#a3171c"/>' +
  '<path d="M13.5 -24.5C19.5 -27 25 -23.5 25.5 -17L30.5 -16C30.8 -19 30.4 -21.5 29.6 -23.5C26 -27.5 19 -28 13.5 -24.5Z" fill="#a3171c"/>' +
  '<rect x="-23.5" y="-6.5" width="47" height="12" rx="6" fill="#ffffff" stroke="#c9d0d8" stroke-width="1.3"/>' +
  '<path d="M-21 3C-12 6 12 6 21 3C20 4.8 18.5 5.5 17.5 5.5H-17.5C-18.5 5.5 -20 4.8 -21 3Z" fill="#dfe4ea"/>' +
  '<circle cx="28.5" cy="-14.5" r="6.2" fill="#ffffff" stroke="#c9d0d8" stroke-width="1.3"/>' +
  '<path d="M23.5 -11.5C26 -9 31 -9 33.6 -12C33 -9.6 30.8 -8.3 28.5 -8.3C26.3 -8.3 24.5 -9.6 23.5 -11.5Z" fill="#dfe4ea"/>';

/* On a round badge drawn as 0 0 100 100: the band across its top left corner, the tip flopping out to the left. */
export const HAT_ON_BADGE = 'translate(17.4 16.4) rotate(-42) scale(-1.09 1.09)';

/* On the bare R (R_MARK units, 814 x 1000): sitting on the top left of the arc. */
export const HAT_ON_R = 'translate(200 95) rotate(-24) scale(-9.4 9.4)';
