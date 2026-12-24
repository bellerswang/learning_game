import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json'
};

const VIEWPORTS = [
  { name: 'iPhone portrait', width: 390, height: 844 },
  { name: 'iPad portrait', width: 820, height: 1180 },
  { name: 'iPad landscape', width: 1180, height: 820 }
];

function startServer() {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = normalize(join(root, rel));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function attachAudit(page) {
  const bag = { consoleErrors: [], pageErrors: [], failed: [] };
  page.removeAllListeners('console');
  page.removeAllListeners('pageerror');
  page.removeAllListeners('requestfailed');
  page.removeAllListeners('response');
  page.on('console', (msg) => {
    if (msg.type() === 'error') bag.consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => bag.pageErrors.push(String(err)));
  page.on('requestfailed', (req) => bag.failed.push(`${req.url()} ${req.failure()?.errorText || ''}`));
  page.on('response', (res) => {
    if (res.status() >= 400) bag.failed.push(`${res.status()} ${res.url()}`);
  });
  return bag;
}

async function collectMetrics(page) {
  return page.evaluate(() => {
    const bodySize = parseFloat(getComputedStyle(document.body).fontSize);
    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    const tapIssues = [];
    const nodes = [...document.querySelectorAll('a, button, [role="button"]')];
    for (const node of nodes) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || node.hidden) continue;
      if (node.closest('[hidden]')) continue;
      const rect = node.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (rect.width + 0.5 < 48 || rect.height + 0.5 < 48) {
        tapIssues.push(`${node.tagName.toLowerCase()} "${(node.textContent || '').trim().slice(0, 40)}" ${Math.round(rect.width)}x${Math.round(rect.height)}`);
      }
    }
    return { bodySize, overflow, tapIssues, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth };
  });
}

async function auditPage(page, url, viewport) {
  const bag = attachAudit(page);
  await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  const metrics = await collectMetrics(page);
  return { ...bag, metrics };
}

async function auditCurrent(page) {
  const metrics = await collectMetrics(page);
  return { consoleErrors: [], pageErrors: [], failed: [], metrics };
}

function assertClean(label, result) {
  const problems = [];
  if (result.consoleErrors.length) problems.push(`console: ${result.consoleErrors.join(' | ')}`);
  if (result.pageErrors.length) problems.push(`page: ${result.pageErrors.join(' | ')}`);
  if (result.failed.length) problems.push(`assets: ${result.failed.join(' | ')}`);
  if (result.metrics.overflow) {
    problems.push(`overflow ${result.metrics.scrollWidth} > ${result.metrics.innerWidth}`);
  }
  if (result.metrics.bodySize < 18) problems.push(`body font ${result.metrics.bodySize}px`);
  if (result.metrics.tapIssues.length) problems.push(`tap targets: ${result.metrics.tapIssues.join('; ')}`);
  if (problems.length) {
    throw new Error(`${label}\n- ${problems.join('\n- ')}`);
  }
}

async function completePictureLevel1(page) {
  await page.waitForSelector('#mode-list [data-mode="picture"]');
  await page.click('#mode-list [data-mode="picture"]');
  await page.waitForSelector('[data-pic-level="1"]');
  await page.click('[data-pic-level="1"]');
  await page.click('#start-button');
  await page.waitForSelector('#pic-board:not([hidden]) .card');

  const words = await page.$$eval('#pic-board .card--word', (cards) =>
    cards.map((card) => card.getAttribute('aria-label').replace('Word: ', ''))
  );

  for (const word of words) {
    await page.click(`#pic-board .card--word[aria-label="Word: ${word}"]`);
    const pic = await page.$(`#pic-board .card--picture img[src="img/${word}.jpg"]`);
    if (!pic) throw new Error(`missing picture for ${word}`);
    const handle = await pic.evaluateHandle((img) => img.closest('button'));
    await handle.click();
    await new Promise((r) => setTimeout(r, 280));
  }

  await page.waitForSelector('#result-overlay:not([hidden])', { timeout: 8000 });
}

async function main() {
  const server = await startServer();
  const { port } = server.address();
  const origin = `http://127.0.0.1:${port}`;
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu']
  });

  try {
    const page = await browser.newPage();

    for (const viewport of VIEWPORTS) {
      const home = await auditPage(page, `${origin}/index.html`, viewport);
      assertClean(`Homepage ${viewport.name}`, home);

      await page.click('#parent-open');
      await page.waitForSelector('#parent-modal:not([hidden])');
      const parentText = await page.$eval('#parent-modal', (el) => el.textContent);
      if (!/Changelog/.test(parentText) || !/Grown-ups/.test(parentText)) {
        throw new Error(`Parent modal incomplete on ${viewport.name}`);
      }
      await page.click('#parent-close');

      const paco = await auditPage(page, `${origin}/Parakeet_Pet/index.html`, viewport);
      assertClean(`Paco ${viewport.name}`, paco);
      const sceneOk = await page.$eval('#stage-bg', (img) => img.naturalWidth > 0);
      if (!sceneOk) throw new Error(`Paco scene image failed on ${viewport.name}`);
      await page.click('#tab-travel');
      await page.waitForSelector('#panel-travel:not([hidden])');
      assertClean(`Paco Travel ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-map');
      await page.waitForSelector('#panel-map:not([hidden])');
      const mapsLoaded = await page.$$eval('#map-grid img', (imgs) => imgs.every((img) => img.naturalWidth > 0));
      if (!mapsLoaded) throw new Error(`Paco map scenes failed on ${viewport.name}`);
      assertClean(`Paco Map ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-shop');
      await page.waitForSelector('#panel-shop:not([hidden])');
      assertClean(`Paco Shop ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-stickers');
      await page.waitForSelector('#panel-stickers:not([hidden])');
      assertClean(`Paco Stickers ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-traits');
      await page.waitForSelector('#panel-traits:not([hidden])');
      assertClean(`Paco Traits ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      const postcardLoaded = await page.$$eval('#postcard-album img', (imgs) => imgs.length > 0 && imgs.every((img) => img.naturalWidth > 0));
      if (!postcardLoaded) throw new Error(`Paco postcard art failed on ${viewport.name}`);
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Parakeet_Pet'));

      const wm = await auditPage(page, `${origin}/Words_Stories/word_match/index.html`, viewport);
      assertClean(`Word Match setup ${viewport.name}`, wm);

      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('word_match'));

      await page.goto(`${origin}/Words_Stories/word_match/index.html`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#mode-list [data-mode="picture"]');
      await page.click('#mode-list [data-mode="picture"]');
      await page.click('[data-pic-level="1"]');
      await page.click('#start-button');
      await page.waitForSelector('#play-screen:not([hidden])');

      const playAudit = await auditCurrent(page);
      assertClean(`Word Match play ${viewport.name}`, playAudit);

      await page.click('#shell-back');
      await page.waitForSelector('#setup-screen:not([hidden])');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('word_match'));
    }

    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    await page.goto(`${origin}/Words_Stories/word_match/index.html`, { waitUntil: 'networkidle0' });
    await completePictureLevel1(page);
    const resultTitle = await page.$eval('#result-title', (el) => el.textContent);
    if (!resultTitle) throw new Error('Level 1 round did not finish');

    const dict = readFileSync(join(root, 'Words_Stories/Learning_dict/script.js'), 'utf8');
    if (dict.includes('sk-proj-')) throw new Error('API key still present');

    console.log('viewport checks passed');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
