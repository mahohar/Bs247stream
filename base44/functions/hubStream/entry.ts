// HubStream (hubstream.sbs) ke apne stream servers — har title ke liye quality-wise.
// Site embed nahi hoti: sirf uske stream node (xstrm) ka direct player URL banta hai.
const API = 'https://hubstream.apistream.workers.dev';

const cleanId = (v: any) => String(v || '').replace(/[^\d]/g, '').slice(0, 12);
const QUALITY_RANK: Record<string, number> = { '4K': 0, '2160p': 0, '1080p': 1, '720p': 2, '480p': 3, '360p': 4 };

export default async function (req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const type = String(body.type || 'movie') === 'tv' ? 'tv' : 'movie';
    const id = cleanId(body.id);
    if (!id) return Response.json({ error: 'id required' }, { status: 400 });
    const season = Math.min(Math.max(Number(body.season) || 1, 1), 100);
    const episode = Math.min(Math.max(Number(body.episode) || 1, 1), 5000);

    const res = await fetch(`${API}/api/id/${id}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 404) return Response.json({ title: '', servers: [] });
    if (!res.ok) throw new Error(`HubStream ${res.status}`);
    const data = await res.json();

    let files: any[] = [];
    if (type === 'tv') {
      const sea = (Array.isArray(data?.seasons) ? data.seasons : [])
        .find((s: any) => Number(s?.season_number) === season);
      // Episode numbers yahan 103 (season*100+ep) style me bhi aate hain
      const ep = (Array.isArray(sea?.episodes) ? sea.episodes : [])
        .find((e: any) => {
          const n = Number(e?.episode_number);
          return n === episode || n === season * 100 + episode || (n >= 100 && n % 100 === episode);
        });
      files = Array.isArray(ep?.telegram) ? ep.telegram : [];
    } else {
      files = Array.isArray(data?.telegram) ? data.telegram : [];
    }

    const items = files
      .filter((f: any) => f && f.id)
      .map((f: any) => ({
        id: String(f.id),
        quality: String(f.quality || 'Auto').slice(0, 12),
        name: String(f.name || '').slice(0, 200),
        size: String(f.size || '').slice(0, 20),
        download: String(f.custom_download_url || '').slice(0, 600),
      }));

    if (!items.length) return Response.json({ title: String(data?.title || ''), servers: [] });

    const q = encodeURIComponent(items.map((i) => `${i.quality}:${i.id}`).join(','));
    const servers = items
      .map((i) => ({ ...i, play: `${API}/xstrm/${i.id}?embed=1&q=${q}` }))
      .sort((a, b) => (QUALITY_RANK[a.quality] ?? 9) - (QUALITY_RANK[b.quality] ?? 9));

    return Response.json({ title: String(data?.title || ''), servers });
  } catch (error: any) {
    return Response.json({ error: error?.message || 'HubStream unavailable' }, { status: 502 });
  }
}