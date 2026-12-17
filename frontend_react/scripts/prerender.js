/* Prerender the single-page site to static HTML at build time.
   Same React app, same layout/CSS/images — the browser that builds the
   site simply saves the finished page so visitors and search engines
   get the full content in the first HTML response instead of an empty
   <div id="root">. React still loads and runs exactly as before. */
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');

const buildDir = path.join(__dirname, '..', 'build');
const indexFile = path.join(buildDir, 'index.html');

const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.map': 'application/json',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(buildDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!file.startsWith(buildDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = indexFile;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  const puppeteer = (await import('puppeteer')).default;
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  } catch (err) {
    console.log('prerender: Chrome missing, installing:', err.message.split('\n')[0]);
    require('child_process').execSync('npx puppeteer browsers install chrome', { stdio: 'inherit' });
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
  }
  try {
    const page = await browser.newPage();
    // Capture each Sanity result so it can be baked into the HTML and
    // used to seed React's initial state on hydration (see
    // src/prerenderedData.js). Keyed by the query's _type.
    const prerenderedData = {};
    // Sanity CORS only allows the live origin, so proxy its public,
    // unauthenticated queries server-side during prerendering. The app
    // sends an Authorization header, which triggers a CORS preflight;
    // answer that here too, or the browser blocks the real query.
    await page.setRequestInterception(true);
    page.on('request', async (req) => {
      const url = req.url();
      if (url.includes('.sanity.io/') && url.includes('/data/query/')) {
        const cors = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'authorization, content-type',
        };
        try {
          if (req.method() === 'OPTIONS') {
            await req.respond({ status: 204, headers: cors, body: '' });
            return;
          }
          const resp = await fetch(url);
          const body = await resp.text();
          try {
            const type = (new URL(url).searchParams.get('query') || '')
              .match(/_type\s*==\s*"([a-z]+)"/);
            const result = JSON.parse(body).result;
            if (type && Array.isArray(result)) prerenderedData[type[1]] = result;
          } catch (e) { /* seeding is best-effort; fetch still works */ }
          console.log(`prerender: sanity query ${resp.status} ${body.length} bytes`);
          await req.respond({
            status: resp.status,
            contentType: 'application/json',
            headers: cors,
            body,
          });
          return;
        } catch (e) {
          console.warn('prerender: sanity proxy failed:', e.message);
        }
      }
      req.continue().catch(() => {});
    });
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle2', timeout: 60000 });
    await page.waitForFunction(
      () => {
        const root = document.getElementById('root');
        if (!root) return false;
        const text = root.innerText;
        // Static page text alone is ~1000 chars; Sanity sections push it
        // well past that. Wait for real CMS content, not just the shell.
        return text.length > 2500 && text.includes('Custom Website Design');
      },
      { timeout: 45000 }
    ).catch(() => console.warn('prerender: Sanity content wait timed out, saving what rendered'));
    await new Promise((r) => setTimeout(r, 1500));
    let html = await page.content();
    const seed = JSON.stringify(prerenderedData).replace(/</g, '\\u003c');
    html = html.replace('</head>',
      `<script>window.__BV_PRERENDERED__=${seed};</script></head>`);
    if (!html.startsWith('<!DOCTYPE html>')) html = '<!DOCTYPE html>\n' + html;
    fs.writeFileSync(indexFile, html);
    console.log(`prerender: wrote ${html.length} bytes to build/index.html`);
    // Enforcing CSP without 'unsafe-inline': hash every inline
    // executable script in the finished HTML (the hydration seed;
    // JSON-LD is non-executable and needs no hash) and inject the
    // hash(es) into build/_headers, replacing the placeholder from
    // public/_headers. Regenerated every build, so Sanity publishes
    // can never stale-date the hash.
    const headersFile = path.join(buildDir, '_headers');
    if (fs.existsSync(headersFile)) {
      const hashes = [];
      const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
      let match;
      while ((match = scriptRe.exec(html)) !== null) {
        const attrs = match[1];
        const body = match[2];
        if (/\bsrc\s*=/.test(attrs) || !body) continue;
        const type = (attrs.match(/\btype\s*=\s*["']([^"']+)["']/) || [])[1];
        if (type && !/^(text|application)\/(java|ecma)script$|^module$/i.test(type)) continue;
        const hash = crypto.createHash('sha256').update(body, 'utf8').digest('base64');
        hashes.push(`sha256-${hash}`);
      }
      let headers = fs.readFileSync(headersFile, 'utf8');
      if (headers.includes('__BV_CSP_HASH__')) {
        if (!hashes.length) throw new Error('CSP hash placeholder present but no inline scripts found');
        headers = headers.split('__BV_CSP_HASH__').join(hashes.join("' '"));
        if (headers.includes('__BV_CSP_HASH__')) throw new Error('CSP hash placeholder still present after injection');
        fs.writeFileSync(headersFile, headers);
        console.log(`prerender: CSP script hash(es) injected: ${hashes.join(' ')}`);
      } else {
        console.warn('prerender: no __BV_CSP_HASH__ placeholder in build/_headers, CSP unchanged');
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error('prerender failed:', err.message);
  process.exit(1);
});
