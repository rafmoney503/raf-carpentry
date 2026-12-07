import { noteClaude } from './ai-usage';

/* CabinetOS Social Kit in the Job Kit (Raf, Dec 2026: "Yes" to a kit that turns a CabinetOS screen into a post in his voice).
   Claude gets the feature's name, a short note from Raf and, when he adds one, a screenshot of the CabinetOS screen, and
   writes three things: a short video script, a five-slide carousel and a caption. Nothing here posts or sends anything:
   Raf reads it, changes it and shares it from the phone. What goes to Claude (Anthropic's API, ANTHROPIC_API_KEY): the
   feature name, his note and the screenshot he picked. ANTHROPIC_API overrides the address for local tests,
   ANTHROPIC_MODEL the model. Cost is noted under 'draft' in the Claude credit screen (ai-usage.ts). */

const API = () => (process.env.ANTHROPIC_API || 'https://api.anthropic.com').replace(/\/+$/, '');
const MODEL = () => process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
const FALLBACK_MODEL = 'claude-sonnet-5';
export const cosAiSetUp = () => Boolean(process.env.ANTHROPIC_API_KEY);

export type CosInput = { feature: string; note: string; image?: { mediaType: 'image/jpeg' | 'image/png'; data: string } };
export type CosPosts = { video: { hook: string; show: string; line: string; close: string }; carousel: string[]; caption: string };

export class CosError extends Error {
  code: 'ai-key' | 'ai-limit' | 'ai-busy' | 'ai-error';
  detail: string;
  constructor(code: CosError['code'], detail = '') {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

const SYSTEM = `You write social media posts for CabinetOS (cabinetos.co.uk), software for people who make fitted wardrobes, cupboards and built-in furniture. It sizes every part, makes the cut list and lays the parts out on boards. It was built by Raf, a London carpenter with over 20 years in the trade, after a spreadsheet cutlist error cost him money.

Write as Raf: direct, plain English, a British tradesperson talking to other makers. Short sentences. UK English. No dashes of any kind between words (no em or en dashes), no emoji, no exclamation marks in a row.

Only say what is true of CabinetOS:
- it sizes parts, makes cut lists and lays them out on sheets;
- it was built by a working carpenter, after a spreadsheet cutlist error cost him money;
- there is a free IKEA PAX wardrobe planner at cabinetos.co.uk/pax-planner that needs no sign-up;
- it can make mistakes, so makers should check the sizes before cutting. Never say it is always right or has no errors.
Never invent numbers, percentages, time saved, customer counts, reviews, testimonials or prices. Never mention a competitor by name. If a screenshot is given, describe only what you can actually see in it.

The post is about one feature, named by Raf, with his note if he gave one. Make it useful to a maker first and promotional second.

Reply with JSON only, no text around it, in this exact shape:
{"video":{"hook":"first 3 seconds, one line a maker would stop scrolling for","show":"what the screen recording should show, one sentence","line":"the one line to say or show over it","close":"the closing line, ending with: Just Build."},"carousel":["slide 1 text","slide 2 text","slide 3 text","slide 4 text","slide 5 text"],"caption":"the Instagram and Facebook caption, 3 to 5 short lines, then one line with 4 to 6 hashtags"}
Each carousel slide is under 14 words. The last slide points to the free PAX planner at cabinetos.co.uk/pax-planner.`;

function userContent(d: CosInput) {
  const text = [`Feature to show: ${d.feature || 'not given'}`, `Raf's note: ${d.note.trim() || 'none'}`].join('\n');
  const parts: unknown[] = [];
  if (d.image) parts.push({ type: 'image', source: { type: 'base64', media_type: d.image.mediaType, data: d.image.data } });
  parts.push({ type: 'text', text });
  return parts;
}

async function ask(model: string, d: CosInput) {
  let res: Response;
  try {
    res = await fetch(`${API()}/v1/messages`, {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY ?? '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 1200, system: SYSTEM, messages: [{ role: 'user', content: userContent(d) }] }),
      cache: 'no-store',
      signal: AbortSignal.timeout(40_000),
    });
  } catch {
    throw new CosError('ai-busy', 'no answer');
  }
  const text = await res.text().catch(() => '');
  return { res, text };
}

/* No dashes between words, no emoji, no trailing spaces: the same rules the site's copy follows. */
export function tidyLine(s: string) {
  return s
    .replace(/(\d)\s*[–—]\s*(\d)/g, '$1 to $2')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/ ,/g, ',')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

/* The JSON Claude sent, checked and tidied; null when it isn't the shape asked for. */
export function readPosts(raw: string): CosPosts | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let o: unknown;
  try {
    o = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  const r = (o ?? {}) as Record<string, unknown>;
  const v = (r.video ?? {}) as Record<string, unknown>;
  const s = (x: unknown, max: number) => (typeof x === 'string' ? tidyLine(x).slice(0, max) : '');
  const carousel = (Array.isArray(r.carousel) ? r.carousel : []).map((x) => s(x, 160)).filter(Boolean).slice(0, 8);
  const out: CosPosts = { video: { hook: s(v.hook, 200), show: s(v.show, 240), line: s(v.line, 240), close: s(v.close, 200) }, carousel, caption: s(r.caption, 1500) };
  if (!out.video.hook || !out.video.close || carousel.length < 3 || !out.caption) return null;
  return out;
}

export async function makeCosPosts(d: CosInput): Promise<CosPosts> {
  let { res, text } = await ask(MODEL(), d);
  // A model this account doesn't have (yet): try the one before it.
  if (res.status === 404 || (res.status === 400 && /model/i.test(text) && !/usage limit/i.test(text))) ({ res, text } = await ask(FALLBACK_MODEL, d));
  await noteClaude('draft', MODEL(), res.status, text);
  const short = text.replace(/\s+/g, ' ').slice(0, 240);
  if (res.status === 401 || res.status === 403) throw new CosError('ai-key', short);
  if (/usage limit|spend limit|credit balance/i.test(text)) throw new CosError('ai-limit', short);
  if (res.status === 429 || res.status === 529 || res.status >= 500) throw new CosError('ai-busy', short);
  if (!res.ok) throw new CosError('ai-error', `${res.status} ${short}`);
  let body: { content?: { type: string; text?: string }[] };
  try {
    body = JSON.parse(text);
  } catch {
    throw new CosError('ai-error', 'unreadable answer');
  }
  const raw = (body.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('');
  const posts = readPosts(raw);
  if (!posts) throw new CosError('ai-error', 'not the shape asked for');
  return posts;
}
