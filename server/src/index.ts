import { createServer, type IncomingMessage } from 'node:http';
import { loadDotEnv } from './env.js';
import { initDb, isDbEnabled } from './db.js';
import { handleApi } from './api.js';
import { serveStatic } from './static.js';

loadDotEnv();
const PORT = Number(process.env.PORT ?? 8787);
const IS_PROD = process.env.NODE_ENV === 'production';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

function isSameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] ?? req.headers.host;
  if (!origin) {
    // Trình duyệt hiện đại luôn gửi Origin với POST/DELETE; thiếu Origin thì kiểm tra Sec-Fetch-Site nếu có
    const site = req.headers['sec-fetch-site'];
    return !site || site === 'same-origin' || site === 'none';
  }
  if (!IS_PROD) return true; // môi trường dev dùng proxy Vite (khác cổng)
  try {
    return new URL(origin).host === String(host).split(',')[0].trim();
  } catch {
    return false;
  }
}

initDb().catch((e) => console.error('[db] không kết nối được Postgres:', (e as Error).message));

const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Content-Security-Policy', CSP);
  if (IS_PROD) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

  const path = (req.url ?? '/').split('?')[0];

  // Chống CSRF: yêu cầu thay đổi dữ liệu phải đến từ chính trang web này
  if (path.startsWith('/api/') && req.method !== 'GET' && req.method !== 'HEAD' && !isSameOrigin(req)) {
    res.writeHead(403, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Yêu cầu không hợp lệ (sai nguồn gửi).' }));
    return;
  }
  if (path === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, db: isDbEnabled() }));
    return;
  }
  if (path.startsWith('/api/')) {
    void handleApi(req, res, path);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end();
    return;
  }
  serveStatic(req, res, path);
});

server.listen(PORT, () => console.log(`[luyende] http://localhost:${PORT}`));
