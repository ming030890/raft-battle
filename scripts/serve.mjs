import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const HTML_PATH = path.resolve(__dirname, '../dist/tiny-raft-battle.html');
const PORT = Number(process.env.PORT || 4175);

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html' || urlPath === '/tiny-raft-battle.html') {
    if (!fs.existsSync(HTML_PATH)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('dist/tiny-raft-battle.html not built yet. Run npm run build first.');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(HTML_PATH).pipe(res);
    return;
  }
  if (urlPath === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Tiny Raft Battle preview server listening at http://127.0.0.1:${PORT}/`);
});
