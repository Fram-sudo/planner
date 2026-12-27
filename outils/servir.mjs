// Petit serveur pour essayer la web app sur son PC : npm run web
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' }, port = +process.env.PORT || 8080;
createServer(async (q, r) => {
  const c = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[/\\]+/, '') || 'index.html';
  try { if (c.startsWith('..')) throw 0; const f = await readFile(new URL('../app/' + c, import.meta.url)); r.writeHead(200, { 'content-type': T[extname(c)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(f); } catch { r.writeHead(404).end(); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
