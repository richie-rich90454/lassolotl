// Development preview. Only files in src are served, on the loopback interface.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const folder = new URL('./src/', import.meta.url);
const types = {html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', webp: 'image/webp'};
const port = Number(process.env.PORT || 4173);
const server = createServer(async (req, res) => {
  const pathname = req.url.split('?')[0];
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!/^((js|art|styles)\/[\w-]+\.(js|webp|css)|index\.html)$/.test(file)) {
    res.writeHead(404).end(); return;
  }
  try {
    const bytes = await readFile(fileURLToPath(new URL(file, folder)));
    res.writeHead(200, {'Content-Type': types[file.split('.').at(-1)], 'Cache-Control': 'no-store'});
    res.end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(port, '127.0.0.1', () => {
  console.log('Preview http://127.0.0.1:' + server.address().port + '/');
});

