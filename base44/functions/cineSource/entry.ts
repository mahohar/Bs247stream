import { catalog, details, fileServers, resolveServer, titlePath } from '../../shared/cineSource.ts';
import { apiHome, apiSearch, apiStreams, cineTitle, isSourceUrl } from '../../shared/cineApi.ts';

const text = (value: any) => String(value ?? '').trim().slice(0, 200);
const fail = (message: string, status = 502) => Response.json({ error: message }, { status });

const ACTIONS = ['catalog', 'details', 'servers', 'resolve', 'home', 'search', 'title', 'streams'];

export default async function (req) {
  const input = await req.json().catch(() => null);
  if (!input || !ACTIONS.includes(input.action)) return fail('Invalid Cine action.', 400);

  if (input.action === 'home') {
    try { return Response.json(await apiHome(typeof input.ott === 'string' ? text(input.ott).slice(0, 40) : '')); }
    catch (error) { return fail((error as any)?.message || 'The original catalog is unavailable.'); }
  }

  if (input.action === 'search') {
    const query = typeof input.query === 'string' ? text(input.query).slice(0, 100) : '';
    if (!query) return fail('Type a movie or series name.', 400);
    try { return Response.json(await apiSearch(query)); }
    catch (error) { return fail((error as any)?.message || 'Search is unavailable right now.'); }
  }

  if (input.action === 'title') {
    const url = typeof input.url === 'string' && isSourceUrl(input.url) ? input.url : '';
    const path = typeof input.path === 'string' && titlePath.test(input.path) ? input.path : '';
    const q = typeof input.q === 'string' ? text(input.q) : '';
    if (!url && !path && !q) return fail('Select a title from the MovieLinkBD catalog.', 400);
    try { return Response.json(await cineTitle({ url, path, q })); }
    catch (error) { return fail((error as any)?.message || 'This title is unavailable right now.'); }
  }

  if (input.action === 'streams') {
    if (typeof input.url !== 'string' || !isSourceUrl(input.url)) return fail('Select a title from the MovieLinkBD catalog.', 400);
    const ep = typeof input.ep === 'string' ? text(input.ep).slice(0, 60) : '';
    try { return Response.json(await apiStreams(input.url, ep)); }
    catch (error) { return fail((error as any)?.message || 'No direct stream is available for this title.'); }
  }

  if (input.action === 'catalog') {
    const category = input.category || 'all';
    const query = typeof input.query === 'string' ? input.query.trim() : '';
    const page = Number(input.page || 1);
    if (!['all', 'movies', 'series', 'anime', 'hindi', 'english', 'dual'].includes(category) || query.length > 100 || !Number.isInteger(page) || page < 1 || page > 1000) return fail('Invalid catalog selection.', 400);
    try { return Response.json(await catalog({ query, category, page })); }
    catch (error) { return fail((error as any)?.message || 'The original catalog is unavailable.'); }
  }

  if (typeof input.path !== 'string' || !titlePath.test(input.path)) return fail('Select a title from the original Cine catalog.', 400);
  if (input.action !== 'details' && (!Number.isInteger(input.fileIndex) || input.fileIndex < 0 || input.fileIndex > 5000)) return fail('Invalid file selection.', 400);
  if (input.action === 'resolve' && (!Number.isInteger(input.serverIndex) || input.serverIndex < 0 || input.serverIndex > 11)) return fail('Invalid host selection.', 400);
  try {
    const title = await details(input.path);
    if (input.action === 'details') return Response.json(title);
    const file = title.files[input.fileIndex];
    if (!file) return fail('That source file is no longer listed. Reload this title.', 404);
    const servers = await fileServers(file);
    if (input.action === 'servers') return Response.json({ servers: servers.map(({ id, label }, index) => ({ id, label, index })), file: { label: file.label, quality: file.quality, size: file.size } });
    const server = servers[input.serverIndex];
    if (!server) return fail('This file host is no longer listed.', 404);
    return Response.json({ ...(await resolveServer(server)), server: server.label });
  } catch (error) {
    return fail((error as any)?.message || 'The original file source is unavailable.');
  }
}