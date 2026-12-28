// Lets a test browser read a compiled site straight from its files: no server, no port, nothing left running. BUILD=<path to .next> picks another build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.rsc': 'text/x-component', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
export const site = 'https://portfolio.localhost';
/** What the site would answer to one address. */
export function answer(address, headers = {}, build = process.env.BUILD ?? path.join(repo, '.next')) {
  const url = new URL(address, site), clean = decodeURIComponent(url.pathname), tries = [], pub = path.join(repo, 'public');
  if (clean === '/_next/image') { const from = url.searchParams.get('url'); tries.push(from.startsWith('/_next/static') ? path.join(build, from.slice(6)) : path.join(pub, from)); }
  else if (clean.startsWith('/_next/')) tries.push(path.join(build, clean.slice(6)));
  else { const page = clean === '/' ? 'index' : clean.slice(1), rsc = headers.rsc || headers.RSC || url.searchParams.has('_rsc'); tries.push(path.join(pub, clean), path.join(build, 'server/app', `${page}.${rsc ? 'rsc' : 'html'}`), path.join(build, 'server/app', `${page}.body`)); }
  const file = tries.find(f => fs.existsSync(f) && fs.statSync(f).isFile()), missing = path.join(build, 'server/app/_not-found.html'); if (!file) return { status: 404, contentType: 'text/html', body: fs.existsSync(missing) ? fs.readFileSync(missing) : '' };
  const meta = file.replace(/\.body$/, '.meta'), type = file.endsWith('.body') && fs.existsSync(meta) ? JSON.parse(fs.readFileSync(meta, 'utf8')).headers?.['content-type'] : types[path.extname(file)]; return { status: 200, contentType: type ?? 'application/octet-stream', body: fs.readFileSync(file) };
}
export const attach = (target, build) => target.route(`${site}/**`, route => route.fulfill(answer(route.request().url(), route.request().headers(), build)));
