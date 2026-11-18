import { catalog, details, fileServers, resolveServer, titlePath } from '../../shared/cineSource.ts';

export default async function(req) {
  const input = await req.json().catch(() => null);
  if (!input || !['catalog', 'details', 'servers', 'resolve'].includes(input.action)) return Response.json({ error: 'Invalid Cine action.' }, { status: 400 });
  if (input.action === 'catalog') {
    const category = input.category || 'all';
    const query = typeof input.query === 'string' ? input.query.trim() : '';
    const page = Number(input.page || 1);
    if (!['all', 'movies', 'series', 'anime', 'hindi', 'english', 'dual'].includes(category) || query.length > 100 || !Number.isInteger(page) || page < 1 || page > 1000) return Response.json({ error: 'Invalid catalog selection.' }, { status: 400 });
    try { return Response.json(await catalog({ query, category, page })); }
    catch (error) { return Response.json({ error: error.message || 'The original catalog is unavailable.' }, { status: 502 }); }
  }
  if (typeof input.path !== 'string' || !titlePath.test(input.path)) return Response.json({ error: 'Select a title from the original Cine catalog.' }, { status: 400 });
  if (input.action !== 'details' && (!Number.isInteger(input.fileIndex) || input.fileIndex < 0 || input.fileIndex > 5000)) return Response.json({ error: 'Invalid file selection.' }, { status: 400 });
  if (input.action === 'resolve' && (!Number.isInteger(input.serverIndex) || input.serverIndex < 0 || input.serverIndex > 11)) return Response.json({ error: 'Invalid host selection.' }, { status: 400 });
  try {
    const title = await details(input.path);
    if (input.action === 'details') return Response.json(title);
    const file = title.files[input.fileIndex];
    if (!file) return Response.json({ error: 'That source file is no longer listed. Reload this title.' }, { status: 404 });
    const servers = await fileServers(file);
    if (input.action === 'servers') return Response.json({ servers: servers.map(({ id, label }, index) => ({ id, label, index })), file: { label: file.label, quality: file.quality, size: file.size } });
    const server = servers[input.serverIndex];
    if (!server) return Response.json({ error: 'This file host is no longer listed.' }, { status: 404 });
    return Response.json({ ...(await resolveServer(server)), server: server.label });
  } catch (error) {
    return Response.json({ error: error.message || 'The original file source is unavailable.' }, { status: 502 });
  }
}