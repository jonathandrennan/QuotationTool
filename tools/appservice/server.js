/* Lite release web server, for Azure App Service (Linux, Node 24). No dependencies.

   The lite tool is static files: this serves them with security headers, ETags and gzip.
   Public, no login. Copied into the release as server/server.js by tools/build_lite.sh;
   edit it in the source repo (tools/appservice/), never in the release.

   Only the app's own files are served: *.html and *.svg at the top level, and css/, js/ and
   docs/. Everything else (server/, .github/, package.json, BUILD_INFO.txt) returns 404.

   Run locally:  node server/server.js   then open http://localhost:3000/ */
'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT) || 3000;
/* Loopback for local runs, so a dev copy isn't reachable from the network. On App Service
   (WEBSITE_SITE_NAME is set there) the platform's front end must be able to reach the app. */
const HOST = process.env.HOST || (process.env.WEBSITE_SITE_NAME ? '0.0.0.0' : '127.0.0.1');
const HOME = '/quotation_tool.html';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon',
};
const COMPRESS = new Set(['.html', '.js', '.css', '.svg']);
const SERVED_DIRS = ['css', 'js', 'docs'];
const TOP_LEVEL = new Set(['.html', '.svg']);

/* What the pages load: their own files, the A1 stylesheet and Allianz Neo fonts from the
   Allianz CDN. 'unsafe-inline' is needed by the inline scripts / handlers in
   quotation_tool.html and the quotation pack. blob:/data: cover the uploaded logo, the
   generated PDFs and html2canvas. The AllianzGI factsheets are fetched from their site (attached and previewed). Not framable by other sites. */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://elements.cdn.allianz.com",
  "font-src 'self' data: https://fonts.cdn.allianz.com",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob: https://fonts.cdn.allianz.com https://www.allianzglobalinvestors.de",   // live AllianzGI factsheets, fetched to attach and preview
  "frame-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'self' blob:",   // the attached-document previews (<embed>) in the pack window
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  /* CSP_REPORT_ONLY=1 (App Service application setting) logs violations in the browser
     console instead of blocking: an escape hatch if a page change trips the policy. */
  [process.env.CSP_REPORT_ONLY === '1' ? 'Content-Security-Policy-Report-Only' : 'Content-Security-Policy']: CSP,
};

/* A URL path -> file under ROOT, or null if it isn't one we serve. */
function resolveFile(pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return null; }
  if (rel.includes('\0') || rel.includes('\\')) return null;
  const parts = rel.split('/').filter(Boolean);
  if (!parts.length || parts.some((p) => p.startsWith('.'))) return null;
  const ext = path.extname(rel).toLowerCase();
  if (!MIME[ext]) return null;
  if (parts.length === 1 ? !TOP_LEVEL.has(ext) : !SERVED_DIRS.includes(parts[0])) return null;
  const file = path.resolve(ROOT, ...parts);
  if (!file.startsWith(ROOT + path.sep)) return null;
  return { file, ext };
}

/* Files are read once and kept, with their gzip copy: the release is fixed between deploys
   (a deploy restarts the app). */
const cache = new Map();
async function load(file, ext) {
  let hit = cache.get(file);
  if (hit) return hit;
  const st = await fs.stat(file);
  if (!st.isFile()) return null;
  const body = await fs.readFile(file);
  hit = {
    body,
    gz: COMPRESS.has(ext) && body.length > 1024 ? zlib.gzipSync(body, { level: 9 }) : null,
    etag: `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`,
    type: MIME[ext],
  };
  cache.set(file, hit);
  return hit;
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch { return send(res, 400, 'Bad request'); }

  if (url.pathname === '/favicon.ico') return send(res, 204, null, { 'Cache-Control': 'public, max-age=86400' });
  if (url.pathname === '/healthz') return send(res, 200, 'ok', { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
  if (url.pathname === '/' || url.pathname === '/index.html') {
    return send(res, 302, '', { Location: HOME + url.search, 'Cache-Control': 'no-cache' });
  }

  const target = resolveFile(url.pathname);
  let hit = null;
  if (target) {
    try { hit = await load(target.file, target.ext); } catch { hit = null; }
  }
  if (!hit) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });

  /* no-cache = revalidate every time: script/style URLs carry no version, so a deploy must
     show up at once. The ETag makes the revalidation a cheap 304. */
  const headers = { 'Content-Type': hit.type, 'Cache-Control': 'no-cache', ETag: hit.etag };
  if (hit.gz) headers.Vary = 'Accept-Encoding';
  if (req.headers['if-none-match'] === hit.etag) return send(res, 304, null, headers);

  const gzip = hit.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
  const body = gzip ? hit.gz : hit.body;
  if (gzip) headers['Content-Encoding'] = 'gzip';
  headers['Content-Length'] = body.length;
  return send(res, 200, req.method === 'HEAD' ? null : body, headers);
}

function createServer() {
  return http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) send(res, 500, 'Internal error');
      else res.destroy();
    });
  });
}

module.exports = { createServer, resolveFile, CSP };

if (require.main === module) {
  createServer().listen(PORT, HOST, () => {
    console.log(`Quotation Tool (lite) running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}/`);
  });
}
