import { stableUuid } from './brief-token';
import { D360Error, mediaBytes } from './d360';
import { jpegOf, sniff } from './photo-jpeg';
import { attachFile, sm8SetUp, Sm8Error } from './servicem8';
import { waRpc } from './wa-server';
import type { LiveMsg } from './wa-live';

/* A live WhatsApp chat's photo or PDF put straight onto a ServiceM8 job, server to server: the bytes never go
   through the phone or a Vercel request (4.5 MB), so a 12 MB styleboard goes too. The copy kept in the store is
   used when there is one (photos: already a 1600 px JPEG with no GPS); else it's fetched from WhatsApp now
   (photos made a 2400 px JPEG). The ServiceM8 uuid is the same as /api/job-kit/attach's for that job and key, so
   a file sent either way, or twice, is one attachment. */
export const ATTACH_MAX = 40 * 1024 * 1024;
const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export type AttachResult = { ok: true; existed: boolean; bytes: number } | { ok: false; error: string; detail?: string; status: number };

export function cleanName(name: string, ext: string) {
  const base = name
    .replace(/\.[A-Za-z0-9]{2,5}$/, '')
    .replace(/[^\w .()-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${base || 'WhatsApp'}${ext}`;
}

export async function attachToJob(a: { id: string; job: string; key: string; name: string }, linked: boolean): Promise<AttachResult> {
  if (!a.id || !isUuid(a.job) || !a.key) return { ok: false, error: 'bad', status: 400 };
  if (!sm8SetUp()) return { ok: false, error: 'sm8-not-set-up', status: 503 };
  let bytes: Uint8Array | undefined;
  const kept = (await waRpc('file-get', { id: a.id }, 25000)) as { mime?: string; b64?: string } | null;
  if (kept?.b64) bytes = Buffer.from(kept.b64, 'base64');
  else {
    const m = (await waRpc('msg', { id: a.id })) as Pick<LiveMsg, 'id' | 'type' | 'media'> | null;
    if (!m?.media?.id || !linked) return { ok: false, error: 'gone', status: 404 };
    try {
      bytes = (await mediaBytes(m.media.id)).bytes;
    } catch (e) {
      if (e instanceof D360Error) return { ok: false, error: 'gone', detail: e.detail, status: 404 };
      throw e;
    }
  }
  if (!bytes?.length) return { ok: false, error: 'gone', status: 404 };
  if (bytes.length > ATTACH_MAX) return { ok: false, error: 'too-big', detail: `${Math.round(bytes.length / 1048576)} MB`, status: 413 };
  const type = sniff(bytes);
  let body: Uint8Array;
  let mime: string;
  if (type === 'application/pdf') {
    body = bytes;
    mime = 'application/pdf';
  } else if (type?.startsWith('image/')) {
    body = type === 'image/jpeg' && kept?.b64 ? bytes : await jpegOf(bytes, 2400, 85);
    mime = 'image/jpeg';
  } else return { ok: false, error: 'type', status: 400 };
  const name = cleanName(a.name, mime === 'application/pdf' ? '.pdf' : '.jpg');
  try {
    const r = await attachFile(a.job, new Blob([Buffer.from(body)], { type: mime }), name, stableUuid(`${a.job}:wa:${a.key}`));
    return { ok: true, existed: r.existed, bytes: body.length };
  } catch (e) {
    if (e instanceof Sm8Error) return { ok: false, error: e.code, detail: e.detail, status: e.status === 429 ? 429 : 502 };
    throw e;
  }
}
