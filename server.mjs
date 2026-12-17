import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { handleApi } from './api.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 64125);
const provider = process.argv.includes('--local') ? 'local' :
  (process.env.CIDA_PROVIDER || (process.env.SILICONFLOW_API_KEY ? 'cloud' : 'local'));
if (!['local', 'cloud'].includes(provider)) throw new Error('CIDA_PROVIDER 须为 local 或 cloud。');
const pages = new Set(['index.html', 'system.html', 'echo-game.html']);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.zip': 'application/zip'
};

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': types['.json'] });
  res.end(JSON.stringify(value));
}

async function serveApi(req, res, url) {
  const controller = new AbortController();
  res.once('close', () => { if (!res.writableEnded) controller.abort(); });
  const request = new Request(url, {
    method: req.method, headers: req.headers, signal: controller.signal,
    ...(req.method === 'POST' ? { body: Readable.toWeb(req), duplex: 'half' } : {})
  });
  const result = await handleApi(request, { provider, apiKey: process.env.SILICONFLOW_API_KEY });
  if (res.destroyed) return;
  res.writeHead(result.status, Object.fromEntries(result.headers));
  await pipeline(Readable.fromWeb(result.body), res);
}

function publicFile(url) {
  const file = decodeURIComponent(url.pathname).slice(1) || 'index.html';
  if (file.split('/').some(part => !part || part.startsWith('.') || part.includes('\\'))) return null;
  const ext = path.extname(file);
  if (pages.has(file) || file === 'downloads/cida-local.zip') return file;
  if (!file.includes('/') && ['.js', '.css'].includes(ext)) return file;
  if (/^(assets|boards)\//.test(file) && Object.hasOwn(types, ext)) return file;
  return null;
}

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  try {
    const host = req.headers.host;
    const localPort = server.address().port;
    if (host !== '127.0.0.1:' + localPort && host !== 'localhost:' + localPort) {
      return json(res, 403, { error: '仅供本机预览。' });
    }
    const url = new URL(req.url, 'http://' + host);
    if (url.pathname.startsWith('/api/')) {
      if (req.headers.origin && req.headers.origin !== 'http://' + host) {
        return json(res, 403, { error: '来源不匹配。' });
      }
      return await serveApi(req, res, url);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: '请求方法不支持。' });
    const file = publicFile(url);
    if (!file) return json(res, 404, { error: '没有这个文件。' });
    const data = await readFile(path.join(root, file));
    res.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Content-Length': data.length });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    if (res.destroyed) return;
    if (res.headersSent) return res.destroy();
    const missing = error.code === 'ENOENT' || error.code === 'ENOTDIR';
    json(res, missing ? 404 : 400, { error: missing ? '没有这个文件。' : '无法读取请求。' });
  }
});

server.on('error', error => {
  console.error('辞达体验启动失败：' + error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('辞达 · Qoder 产品体验  http://127.0.0.1:' + server.address().port + '/system.html');
});
