// File ke andar ke audio tracks (Hindi, English, ...) + stream URL.
// Yahi data hamare player ki language switch ko chalta hai.
const API = 'https://hubstream.apistream.workers.dev';

export default async function (req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 300);
    if (!id) return Response.json({ error: 'id required' }, { status: 400 });

    const res = await fetch(`${API}/api/tracks/${id}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return Response.json({ error: `tracks ${res.status}` }, { status: 502 });

    const t: any = await res.json();
    const audio = (Array.isArray(t?.audio) ? t.audio : []).map((a: any, i: number) => {
      const idx = Number(a?.index);
      return {
        index: Number.isFinite(idx) ? idx : i,
        title: String(a?.title || a?.language || `Track ${i + 1}`).slice(0, 24),
        language: String(a?.language || '').slice(0, 8),
      };
    });

    return Response.json({
      audio,
      duration: Number(t?.duration) || 0,
      stream: `${API}/stream/${id}`,
    });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'unavailable' }, { status: 502 });
  }
}