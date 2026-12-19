'use client';
import { useEffect, useState } from 'react';
import plan from '../../../content/cabinetos-videos.json';
import { Icon } from './icons';
import { onApplied, POSTED_KEY, syncSoon } from './sync';

/* CabinetOS videos (Raf, 19 Dec 2026: a CabinetOS YouTube channel and a list of videos to make, his own clips with
   the app's screens). Each planned video (content/cabinetos-videos.json) has its hook, the shots: 'film' ones Raf
   records on the phone, 'screen' ones Claude makes from the app, and its YouTube title and description. Raf ticks a
   shot once it's filmed; 'Film it' starts a Job Kit job for the video, so the clips go to the inbox like any job's
   and Claude puts the video together. Ticks live with the post packs' ticks (POSTED_KEY, id 'cosvid:<id>'), so the
   phone and the computer show the same. */

export type CosVideo = (typeof plan.videos)[number];
export const COS_VIDEOS: CosVideo[] = plan.videos;
type Ticks = Record<string, string>; // shot id | 'sent' | 'live' -> day
const keyOf = (id: string) => `cosvid:${id}`;
const day = () => new Date().toISOString().slice(0, 10);

function readAll(): Record<string, Ticks> {
  try {
    return JSON.parse(localStorage.getItem(POSTED_KEY) || '{}') as Record<string, Ticks>;
  } catch {
    return {};
  }
}

const filmShots = (v: CosVideo) => v.shots.filter((s) => s.type === 'film');
export const stateOf = (v: CosVideo, t: Ticks = {}) =>
  t.live ? 'live' : t.sent ? 'sent' : filmShots(v).every((s) => t[s.id]) ? 'filmed' : filmShots(v).some((s) => t[s.id]) ? 'started' : 'todo';

/* For the home row: how many still need filming. */
export function videosLine() {
  const all = typeof window === 'undefined' ? {} : readAll();
  const left = COS_VIDEOS.filter((v) => ['todo', 'started'].includes(stateOf(v, all[keyOf(v.id)]))).length;
  const live = COS_VIDEOS.filter((v) => all[keyOf(v.id)]?.live).length;
  return `${left} to film${live ? ` · ${live} on YouTube` : ''}`;
}

const STATE_WORDS: Record<string, string> = { todo: 'To film', started: 'Filming', filmed: 'Filmed: send the clips', sent: 'Clips sent: Claude is editing', live: 'On YouTube' };

export function CosVideos({ onFilm }: { onFilm: (v: CosVideo) => void }) {
  const [all, setAll] = useState<Record<string, Ticks>>(() => (typeof window === 'undefined' ? {} : readAll()));
  const [open, setOpen] = useState('');
  const [copied, setCopied] = useState('');
  useEffect(() => onApplied((k) => void (k.has('posted') && setAll(readAll()))), []);

  const toggle = (v: CosVideo, what: string) => {
    const now = readAll();
    const mine = { ...(now[keyOf(v.id)] || {}) };
    if (mine[what]) delete mine[what];
    else mine[what] = day();
    const next = { ...now, [keyOf(v.id)]: mine };
    try {
      localStorage.setItem(POSTED_KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
    setAll(next);
    syncSoon();
  };
  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(what);
    setTimeout(() => setCopied(''), 1800);
  };

  const card = 'rounded-sm border border-line-strong bg-mount';
  const order = ['started', 'filmed', 'todo', 'sent', 'live'];
  const list = [...COS_VIDEOS].sort((a, b) => order.indexOf(stateOf(a, all[keyOf(a.id)])) - order.indexOf(stateOf(b, all[keyOf(b.id)])));

  return (
    <div className="pt-7 pb-10" data-cos-videos>
      <h1 className="flex items-center gap-3 font-display text-[34px] font-[680] leading-[1.02] tracking-[-0.025em]">
        <Icon name="kit" className="h-[32px] w-[32px] shrink-0 jk-sec-ink" />
        CabinetOS videos
      </h1>
      <p className="mt-2 text-[15.5px] leading-relaxed text-muted">{plan.channel} Film the shots marked “You film”, tick them, then Film it sends the clips. Screen shots are made for you.</p>

      <ul className="mt-6 grid gap-3">
        {list.map((v, i) => {
          const t = all[keyOf(v.id)] || {};
          const st = stateOf(v, t);
          const films = filmShots(v);
          const done = films.filter((s) => t[s.id]).length;
          const isOpen = open === v.id;
          return (
            <li key={v.id} className={card} data-cos-video={v.id} data-state={st}>
              <button type="button" onClick={() => setOpen(isOpen ? '' : v.id)} aria-expanded={isOpen} className="flex w-full items-start gap-3 p-3.5 text-left">
                <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${st === 'live' ? 'bg-accent text-on-accent' : 'border border-line-strong bg-paper'}`}>{st === 'live' ? '✓' : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16.5px] font-semibold leading-snug">{v.title}</span>
                  <span className="mt-0.5 block text-[13.5px] text-muted">
                    {v.feature} · {v.length} · {STATE_WORDS[st]}
                    {st === 'started' ? ` (${done} of ${films.length})` : ''}
                  </span>
                </span>
                <span aria-hidden className="text-muted">{isOpen ? '−' : '+'}</span>
              </button>
              {isOpen ? (
                <div className="border-t border-line px-3.5 pb-3.5 pt-3">
                  <p className="text-[15px] leading-snug">
                    <b>Opens with:</b> “{v.hook}”
                  </p>
                  <h3 className="kicker mt-3 text-[12px]">Shots</h3>
                  <ol className="mt-1.5 grid gap-1.5">
                    {v.shots.map((s, n) => (
                      <li key={s.id}>
                        {s.type === 'film' ? (
                          <label className="flex cursor-pointer items-start gap-2.5 rounded-sm border border-line-strong bg-paper p-2.5" data-cos-shot={s.id}>
                            <input type="checkbox" checked={Boolean(t[s.id])} onChange={() => toggle(v, s.id)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#2547d0]" />
                            <span className="text-[14.5px] leading-snug">
                              <span className="font-semibold">{n + 1}. You film</span> · about {s.secs} s<br />
                              {s.text}
                            </span>
                          </label>
                        ) : (
                          <div className="flex items-start gap-2.5 rounded-sm border border-dashed border-line-strong p-2.5 text-muted">
                            <span aria-hidden className="mt-0.5 w-5 shrink-0 text-center text-[13px]">⧉</span>
                            <span className="text-[14.5px] leading-snug">
                              <span className="font-semibold">{n + 1}. From the app</span> · Claude makes it<br />
                              {s.text}
                            </span>
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                  <p className="mt-2 text-[13px] text-muted">{plan.note}</p>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <button type="button" className="btn btn-primary" onClick={() => onFilm(v)} data-cos-film>
                      Film it: open its Job Kit job
                    </button>
                    <button type="button" className={`btn ${t.sent ? 'btn-primary' : 'btn-ghost'}`} onClick={() => toggle(v, 'sent')} aria-pressed={Boolean(t.sent)}>
                      {t.sent ? '✓ Clips sent to Claude' : 'I’ve sent the clips'}
                    </button>
                  </div>

                  <h3 className="kicker mt-4 text-[12px]">For YouTube</h3>
                  <p className="mt-1 text-[15px] font-semibold">{v.title}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-muted">{v.description}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(v.title, `t-${v.id}`)}>
                      {copied === `t-${v.id}` ? 'Copied' : 'Copy title'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(v.description, `d-${v.id}`)}>
                      {copied === `d-${v.id}` ? 'Copied' : 'Copy description'}
                    </button>
                    <button type="button" className={`btn btn-sm ${t.live ? 'btn-primary' : 'btn-ghost'}`} onClick={() => toggle(v, 'live')} aria-pressed={Boolean(t.live)} data-cos-live>
                      {t.live ? '✓ On YouTube' : 'It’s on YouTube'}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
