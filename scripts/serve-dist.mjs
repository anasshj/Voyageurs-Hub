import { createReadStream, existsSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');
const port = Number(process.env.PORT || 5180);
const apiPort = Number(process.env.API_PORT || 5000);

const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.mp4', 'video/mp4'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webp', 'image/webp'],
]);

if (!existsSync(path.join(distDir, 'index.html'))) {
  console.error('frontend/dist is missing. Run a build on a machine where Vite can start.');
  process.exit(1);
}

createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname.startsWith('/api') || pathname.startsWith('/uploads')) {
    const proxyReq = httpRequest({
      hostname: '127.0.0.1',
      port: apiPort,
      path: `${url.pathname}${url.search}`,
      method: req.method,
      headers: {
        ...req.headers,
        host: `127.0.0.1:${apiPort}`,
      },
    }, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on('error', () => {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ message: 'Serveur indisponible.' }));
    });

    req.pipe(proxyReq);
    return;
  }

  const requestedPath = path.normalize(path.join(distDir, pathname));
  const isInsideDist = requestedPath === distDir || requestedPath.startsWith(`${distDir}${path.sep}`);
  const filePath = isInsideDist && existsSync(requestedPath) && !pathname.endsWith('/')
    ? requestedPath
    : path.join(distDir, 'index.html');
  const ext = path.extname(filePath);

  res.setHeader('Content-Type', contentTypes.get(ext) || 'application/octet-stream');
  createReadStream(filePath)
    .on('error', () => {
      res.writeHead(404);
      res.end('Not found');
    })
    .pipe(res);
}).listen(port, '0.0.0.0', () => {
  console.log(`Voyageurs Hub 2 frontend running on http://localhost:${port}`);
});
