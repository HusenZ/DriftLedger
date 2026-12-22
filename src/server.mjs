import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { readFile } from 'node:fs/promises';
import { openDatabase } from './db.mjs';
import { DecisionRepository } from './repository.mjs';
import { DecisionService } from './service.mjs';
import { AppError, errorBody } from './errors.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const publicDir = join(root, '../public');

export function createApp({ db = openDatabase(), service = null } = {}) {
  const decisions = service ?? new DecisionService(new DecisionRepository(db));
  async function body(req) {
    let raw = ''; for await (const chunk of req) raw += chunk;
    if (!raw) return {};
    try { return JSON.parse(raw); } catch { throw new AppError(400, 'INVALID_JSON', 'Request body must contain valid JSON.'); }
  }
  function send(res, status, payload, headers = {}) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers }); res.end(JSON.stringify(payload)); }
  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost'); const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'api' && parts[1] === 'health' && req.method === 'GET') return send(res, 200, { ok: true, service: 'driftledger' });
      if (parts[0] === 'api' && parts[1] === 'decisions') {
        if (parts.length === 2 && req.method === 'GET') return send(res, 200, { data: decisions.list() });
        if (parts.length === 2 && req.method === 'POST') return send(res, 201, { data: await decisions.create(await body(req)) });
        if (parts.length === 3 && req.method === 'GET') return send(res, 200, { data: decisions.get(parts[2]) });
        if (parts.length === 3 && req.method === 'PUT') return send(res, 200, { data: await decisions.update(parts[2], await body(req)) });
        if (parts.length === 3 && req.method === 'DELETE') { decisions.remove(parts[2]); return send(res, 204, null); }
      }
      if (req.method === 'GET' && parts.length === 0) {
        const html = await readFile(join(publicDir, 'index.html')); res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(html);
      }
      if (req.method === 'GET' && parts.length === 1 && ['app.js', 'styles.css'].includes(parts[0])) {
        const content = await readFile(join(publicDir, parts[0])); const types = { '.js': 'text/javascript', '.css': 'text/css' }; res.writeHead(200, { 'Content-Type': `${types[extname(parts[0])]}; charset=utf-8` }); return res.end(content);
      }
      throw new AppError(404, 'NOT_FOUND', 'Route not found.');
    } catch (error) { const result = errorBody(error); return send(res, result.status, result.body); }
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000); createServer(createApp()).listen(port, () => console.log(`DriftLedger running at http://localhost:${port}`));
}
