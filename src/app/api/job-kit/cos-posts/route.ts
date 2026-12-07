import { guard } from '@/lib/job-kit-server';
import { cosAiSetUp, CosError, makeCosPosts, type CosInput } from '@/lib/cos-social';

/* The CabinetOS Social Kit's "Make the post" (src/app/job-kit/cos-social.tsx), behind the PIN: Claude writes a video
   script, a carousel and a caption from a feature name, a note and an optional screenshot (src/lib/cos-social.ts).
   Answers { posts } for the screen; nothing is posted, sent or kept here. */
export const maxDuration = 60;

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const IMAGE = /^data:(image\/jpeg|image\/png);base64,([A-Za-z0-9+/=]+)$/;

export async function POST(req: Request) {
  const stop = await guard(req);
  if (stop) return stop;
  if (!cosAiSetUp()) return Response.json({ error: 'ai-not-set-up' }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'bad' }, { status: 400 });
  }
  const feature = text(body.feature, 120);
  if (!feature) return Response.json({ error: 'no-feature' }, { status: 400 });
  const input: CosInput = { feature, note: text(body.note, 400) };
  if (typeof body.image === 'string' && body.image) {
    const m = IMAGE.exec(body.image.length < 3_500_000 ? body.image : '');
    if (!m) return Response.json({ error: 'bad-image' }, { status: 400 });
    input.image = { mediaType: m[1] as 'image/jpeg' | 'image/png', data: m[2] };
  }
  try {
    return Response.json({ posts: await makeCosPosts(input) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    if (e instanceof CosError) return Response.json({ error: e.code, detail: e.detail }, { status: e.code === 'ai-busy' ? 503 : 502 });
    console.error('job-kit cos-posts', e);
    return Response.json({ error: 'ai-error' }, { status: 502 });
  }
}
