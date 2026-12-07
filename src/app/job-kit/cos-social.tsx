'use client';
/* eslint-disable @next/next/no-img-element -- the screenshot Raf just picked, shown from memory */
import { useEffect, useRef, useState } from 'react';
import type { CosPosts } from '@/lib/cos-social';
import { Icon } from './icons';
import Mark from './mark';
import { shrinkPhoto } from './media';
import { post, problemText } from './sm8-post';
import { readPin } from './uploader';

/* CabinetOS Social Kit (Raf, Dec 2026, mockup on the 'CabinetOS Social Kit' design canvas, then 'Go'): pick a CabinetOS
   screen and the feature it shows, Claude (src/lib/cos-social.ts, /api/job-kit/cos-posts) writes a video script, a
   five-slide carousel and a caption in his voice. He reads them, then shares from the phone like the Posts screen:
   the button copies the caption and opens the share sheet with the screenshot. Nothing posts by itself: scheduling
   through Metricool is not connected yet (it needs Metricool's API token). Made posts and what has been posted are
   kept on this phone only (localStorage raf_jobkit_cos_posts). */

const KEY = 'raf_jobkit_cos_posts';
const FEATURES = ['Cutlist and sheet optimiser', 'Free PAX planner', 'Client 3D viewer link', 'SketchUp extension', 'Technical drawings'];
type Where = 'instagram' | 'facebook' | 'x';
const WHERE: { id: Where; label: string }[] = [
  { id: 'instagram', label: 'Instagram @cabinet_os' },
  { id: 'facebook', label: 'Facebook, Cabinet OS' },
  { id: 'x', label: 'X @Cabinet_OS' },
];
type Made = { id: string; at: number; feature: string; posts: CosPosts; posted: Partial<Record<Where, string>> };
type Tab = 'video' | 'carousel' | 'caption';

function readMade(): Made[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? (v as Made[]) : [];
  } catch {
    return [];
  }
}
function saveMade(list: Made[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    /* private mode: kept until the app closes */
  }
}

/* Copy text in the same tap as the share (the old way works without waiting, so the share sheet still opens). */
function copyNow(text: string) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    document.execCommand('copy');
    ta.remove();
  } catch {
    /* fall through to the clipboard API */
  }
  navigator.clipboard?.writeText(text).catch(() => {});
}

const toDataUrl = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Could not read the picture.'));
    r.readAsDataURL(b);
  });

function words(error: string, detail?: string) {
  switch (error) {
    case 'ai-not-set-up':
      return 'Claude isn’t switched on here: this runs on the live site.';
    case 'ai-limit':
      return 'Your Claude API credit has run out. Top it up in the Claude Console.';
    case 'ai-busy':
      return 'Claude is busy. Try again in a minute.';
    case 'ai-key':
      return 'Claude turned the key down. Check ANTHROPIC_API_KEY in Vercel.';
    case 'ai-error':
      return 'Claude’s answer wasn’t usable. Tap Make the post again.';
    case 'bad-image':
      return 'That picture wouldn’t go through. Pick another screenshot.';
    default:
      return problemText(error, detail) || 'Something went wrong. Try again.';
  }
}

const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export function CosSocialKit() {
  const [feature, setFeature] = useState(FEATURES[0]);
  const [note, setNote] = useState('');
  const [shot, setShot] = useState<{ file: File; url: string; data: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [made, setMade] = useState<Made[]>(() => (typeof window === 'undefined' ? [] : readMade()));
  const [open, setOpen] = useState<string>(() => (typeof window === 'undefined' ? '' : (readMade()[0]?.id ?? '')));
  const [tab, setTab] = useState<Tab>('video');
  const [copied, setCopied] = useState('');
  const urlRef = useRef('');

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const current = made.find((m) => m.id === open) ?? null;
  const update = (list: Made[]) => {
    setMade(list);
    saveMade(list);
  };

  async function pick(f: File | undefined) {
    if (!f) return;
    setErr('');
    try {
      const s = await shrinkPhoto(f);
      const file = new File([s.blob], 'cabinetos-screen.jpg', { type: 'image/jpeg' });
      const data = await toDataUrl(s.blob);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = URL.createObjectURL(s.blob);
      setShot({ file, url: urlRef.current, data });
    } catch {
      setErr('That picture wouldn’t open. Pick another screenshot.');
    }
  }

  async function make() {
    if (busy) return;
    if (!feature.trim()) {
      setErr('Say which feature the post is about.');
      return;
    }
    setBusy(true);
    setErr('');
    const r = await post<{ posts: CosPosts }>(readPin(), { feature: feature.trim(), note: note.trim(), image: shot?.data ?? '' }, '/api/job-kit/cos-posts');
    setBusy(false);
    if (!r.ok) {
      setErr(words(r.error, r.detail));
      return;
    }
    const m: Made = { id: String(Date.now()), at: Date.now(), feature: feature.trim(), posts: r.data.posts, posted: {} };
    update([m, ...made]);
    setOpen(m.id);
    setTab('video');
  }

  const captionOf = (m: Made) => m.posts.caption;
  async function share(m: Made) {
    const text = captionOf(m);
    copyNow(text);
    setCopied(m.id);
    setTimeout(() => setCopied(''), 1800);
    if (shot && typeof navigator.share === 'function') {
      try {
        const data = { files: [shot.file], text };
        if (!navigator.canShare || navigator.canShare(data)) await navigator.share(data);
      } catch {
        /* closed the share sheet: the caption is still copied */
      }
    }
  }
  const tick = (m: Made, w: Where) =>
    update(
      made.map((x) => {
        if (x.id !== m.id) return x;
        const posted = { ...x.posted };
        if (posted[w]) delete posted[w];
        else posted[w] = day(Date.now());
        return { ...x, posted };
      }),
    );
  const remove = (m: Made) => {
    const list = made.filter((x) => x.id !== m.id);
    update(list);
    if (open === m.id) setOpen(list[0]?.id ?? '');
  };

  const card = 'rounded-sm border border-line-strong bg-mount p-3.5';
  return (
    <div className="pt-7 pb-10">
      <h1 className="flex items-center gap-3 font-display text-[34px] font-[680] leading-[1.02] tracking-[-0.025em]">
        <Icon name="posts" className="h-[32px] w-[32px] shrink-0 jk-sec-ink" />
        CabinetOS posts
      </h1>
      <p className="mt-2 text-[15.5px] leading-relaxed text-muted">Pick a CabinetOS screen and what it shows. Claude writes the video, carousel and caption in your voice. You read it, then share it.</p>

      <section className={`mt-6 ${card}`}>
        <h2 className="kicker text-[12.5px]">1. The screen</h2>
        <label className="mt-2 flex h-[120px] cursor-pointer items-center justify-center overflow-hidden rounded-sm border-2 border-dashed border-line-strong bg-paper text-center text-[14.5px] text-muted">
          {shot ? <img src={shot.url} alt="Your CabinetOS screenshot" className="h-full w-full object-contain" /> : <span className="px-4">Tap to add a screenshot of the CabinetOS screen (optional)</span>}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {shot ? (
          <button type="button" className="mt-1.5 h-9 text-[14.5px] font-semibold text-accent" onClick={() => setShot(null)}>
            Take the screenshot off
          </button>
        ) : null}
        <label htmlFor="cos-feature" className="mt-3 block text-[14.5px] font-semibold">
          Feature to show
        </label>
        <input id="cos-feature" value={feature} onChange={(e) => setFeature(e.target.value)} maxLength={120} className="mt-1 h-12 w-full rounded-sm border border-line-strong bg-paper px-3 text-[16px]" />
        <div className="mt-2 flex flex-wrap gap-2">
          {FEATURES.map((f) => (
            <button key={f} type="button" onClick={() => setFeature(f)} aria-pressed={feature === f} className={`h-9 rounded-sm border px-2.5 text-[13.5px] ${feature === f ? 'border-accent bg-accent-soft font-semibold' : 'border-line-strong bg-paper'}`}>
              {f}
            </button>
          ))}
        </div>
        <label htmlFor="cos-note" className="mt-3 block text-[14.5px] font-semibold">
          Anything to add? (optional)
        </label>
        <textarea id="cos-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} rows={2} className="mt-1 w-full rounded-sm border border-line-strong bg-paper px-3 py-2 text-[16px]" />
        <button type="button" className="btn btn-primary mt-3 w-full" disabled={busy} onClick={make}>
          {busy ? 'Claude is writing…' : 'Make the post'}
        </button>
        {err ? (
          <p role="alert" className="mt-2 text-[14.5px] text-[#9a3412]">
            {err}
          </p>
        ) : null}
      </section>

      {current ? (
        <section className={`mt-4 ${card}`}>
          <h2 className="kicker text-[12.5px]">
            2. Your post · {current.feature}
          </h2>
          <div className="mt-2 flex gap-1.5" role="tablist">
            {(['video', 'carousel', 'caption'] as Tab[]).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`h-11 flex-1 rounded-sm border text-[15px] font-semibold ${tab === t ? 'border-accent bg-accent text-on-accent' : 'border-line-strong bg-paper'}`}>
                {t === 'video' ? 'Video' : t === 'carousel' ? 'Carousel' : 'Caption'}
              </button>
            ))}
          </div>
          {tab === 'video' ? (
            <div className="mt-3 grid gap-2 text-[15px] leading-snug">
              <p>
                <b>Hook (0 to 3s):</b> {current.posts.video.hook}
              </p>
              {current.posts.video.show ? (
                <p>
                  <b>Show:</b> {current.posts.video.show}
                </p>
              ) : null}
              {current.posts.video.line ? (
                <p>
                  <b>Line:</b> {current.posts.video.line}
                </p>
              ) : null}
              <p>
                <b>Close:</b> {current.posts.video.close}
              </p>
            </div>
          ) : tab === 'carousel' ? (
            <ol className="mt-3 grid list-decimal gap-1.5 pl-5 text-[15px] leading-snug">
              {current.posts.carousel.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 whitespace-pre-wrap rounded-sm border border-line bg-paper px-3 py-2.5 text-[15px] leading-relaxed">{current.posts.caption}</p>
          )}

          <h2 className="kicker mt-5 text-[12.5px]">3. Post it</h2>
          <button type="button" className="btn btn-primary btn-sm mt-2 w-full" onClick={() => share(current)}>
            {copied === current.id ? 'Caption copied' : shot ? 'Copy the caption and share the screenshot' : 'Copy the caption'}
          </button>
          <p className="mt-1.5 font-mono text-[12px] text-faint">Pick the app in the share sheet and paste. Scheduling through Metricool isn’t connected yet.</p>
          <div className="mt-2 grid">
            {WHERE.map((w) => (
              <label key={w.id} className="flex min-h-11 items-center gap-3 text-[15px]">
                <input type="checkbox" checked={Boolean(current.posted[w.id])} onChange={() => tick(current, w.id)} className="h-5 w-5 accent-accent" />
                {w.label}
                {current.posted[w.id] ? <span className="font-mono text-[12px] text-faint">{current.posted[w.id]}</span> : null}
              </label>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={make}>
              Regenerate
            </button>
            <button type="button" className="h-9 text-[14.5px] font-semibold text-accent" onClick={() => remove(current)}>
              Delete this one
            </button>
          </div>
        </section>
      ) : null}

      {made.length > 1 ? (
        <section className="mt-6">
          <h2 className="kicker text-[12.5px]">Made so far</h2>
          <ul className="mt-2 grid gap-2">
            {made.map((m) => {
              const n = Object.keys(m.posted).length;
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => setOpen(m.id)} className={`flex min-h-14 w-full items-center gap-3 rounded-sm border px-3 py-2 text-left ${open === m.id ? 'border-accent bg-accent-soft' : 'border-line-strong bg-mount'}`}>
                    <Mark state={n ? 'sent' : 'waiting'} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15.5px] font-semibold">{m.feature}</span>
                      <span className="block font-mono text-[12px] text-faint">
                        {day(m.at)} · {n ? `posted to ${n}` : 'not posted yet'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
