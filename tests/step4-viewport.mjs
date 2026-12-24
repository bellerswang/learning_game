import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const artifacts = '/opt/cursor/artifacts';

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

function assertClean(label, result) {
  const problems = [];
  if (result.consoleErrors.length) problems.push(`console: ${result.consoleErrors.join(' | ')}`);
  if (result.pageErrors.length) problems.push(`page: ${result.pageErrors.join(' | ')}`);
  if (result.failed.length) problems.push(`assets: ${result.failed.join(' | ')}`);
  if (result.metrics.overflow) problems.push(`overflow ${result.metrics.scrollWidth} > ${result.metrics.innerWidth}`);
  if (result.metrics.bodySize < 18) problems.push(`body font ${result.metrics.bodySize}px`);
  if (result.metrics.tapIssues.length) problems.push(`tap targets: ${result.metrics.tapIssues.join('; ')}`);
  if (problems.length) throw new Error(`${label}\n- ${problems.join('\n- ')}`);
}

async function auditPage(page, url, viewport) {
  const bag = attachAudit(page);
  await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 2 });
  await page.goto(url, { waitUntil: 'networkidle0' });
  const metrics = await collectMetrics(page);
  return { ...bag, metrics };
}

async function current(page) {
  return { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) };
}

async function main() {
  mkdirSync(artifacts, { recursive: true });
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
      await page.waitForSelector('#parent-modal');
      const parentText = await page.$eval('#parent-modal', (el) => el.textContent);
      if (!/Memory Flip/.test(parentText) || !/Magic Dictionary/.test(parentText)) {
        throw new Error(`Changelog missing Step 4 notes on ${viewport.name}`);
      }
      await page.click('#parent-close');
      await page.screenshot({ path: `${artifacts}/home_${viewport.width}x${viewport.height}.png`, fullPage: true });

      const wm = await auditPage(page, `${origin}/Words_Stories/word_match/index.html`, viewport);
      assertClean(`Word Match setup ${viewport.name}`, wm);
      await page.click('#mode-list [data-mode="memory"]');
      await page.waitForSelector('#flip-row:not([hidden]) [data-flip="pic"]');
      await page.click('#flip-list [data-flip="pic"]');
      assertClean(`Word Match memory setup ${viewport.name}`, await current(page));
      await page.click('#start-button');
      await page.waitForSelector('#flip-board:not([hidden]) .flip-card');
      assertClean(`Word Match memory play ${viewport.name}`, await current(page));
      await page.screenshot({ path: `${artifacts}/word_match_flip_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('#flip-row [data-flip="zh"]').catch(() => {});
      await page.click('#shell-back');
      await page.waitForSelector('#setup-screen:not([hidden])');
      await page.click('#mode-list [data-mode="memory"]');
      await page.click('#flip-list [data-flip="zh"]');
      await page.click('#start-button');
      await page.waitForSelector('#flip-board:not([hidden]) .flip-card');
      assertClean(`Word Match meaning flip ${viewport.name}`, await current(page));
      await page.click('#shell-back');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('word_match'));

      const dict = await auditPage(page, `${origin}/Words_Stories/Learning_dict/index.html`, viewport);
      assertClean(`Dictionary ${viewport.name}`, dict);
      await page.type('#searchInput', 'curious');
      await page.click('#searchBtn');
      await page.waitForSelector('#resultContainer:not([hidden])');
      const meaning = await page.$eval('#englishMeaning', (el) => el.textContent);
      const syns = await page.$eval('#synLine', (el) => el.textContent);
      if (!meaning) throw new Error('Dictionary lookup failed');
      if (!/inquisitive/.test(syns)) throw new Error(`Dictionary synonyms look wrong: ${syns}`);
      assertClean(`Dictionary result ${viewport.name}`, await current(page));
      await page.screenshot({ path: `${artifacts}/dictionary_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Learning_dict'));

      const shape = await auditPage(page, `${origin}/Just_Fun/Shape_Detective/index.html`, viewport);
      assertClean(`Shape Detective ${viewport.name}`, shape);
      await page.click('[data-mode="angles"]');
      await page.waitForSelector('#game:not([hidden]) .answer');
      assertClean(`Shape angles ${viewport.name}`, await current(page));
      await page.screenshot({ path: `${artifacts}/shape_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('#shell-back');
      await page.waitForSelector('#menu:not([hidden])');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Shape_Detective'));

      const solar = await auditPage(page, `${origin}/Just_Fun/Solar_System/index.html`, viewport);
      assertClean(`Solar hub ${viewport.name}`, solar);
      await page.click('#open-explore');
      await page.waitForSelector('#explore:not([hidden]) .planet');
      await new Promise((resolve) => setTimeout(resolve, 400));
      assertClean(`Solar explore spinning ${viewport.name}`, await current(page));
      await page.click('#toggle-spin');
      assertClean(`Solar explore ${viewport.name}`, await current(page));
      await page.screenshot({ path: `${artifacts}/solar_explore_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('.planet[data-planet="Earth"]');
      await page.waitForSelector('#detail:not([hidden])');
      assertClean(`Solar detail ${viewport.name}`, await current(page));
      await page.click('#shell-back');
      await page.waitForSelector('#explore:not([hidden])');
      await page.click('#shell-back');
      await page.waitForSelector('#hub:not([hidden])');
      await page.click('#open-quiz');
      await page.waitForSelector('#quiz:not([hidden]) .quiz-choice');
      assertClean(`Solar quiz ${viewport.name}`, await current(page));
      await page.screenshot({ path: `${artifacts}/solar_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('#shell-back');
      await page.waitForSelector('#hub:not([hidden])');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Solar_System'));

      const math = await auditPage(page, `${origin}/Just_Fun/24_point/make_24.html`, viewport);
      assertClean(`Make 24 menu ${viewport.name}`, math);
      await page.click('[data-start="24"]');
      await page.waitForSelector('#game-view:not([hidden]) .num-card');
      assertClean(`Make 24 play ${viewport.name}`, await current(page));
      await page.click('#shell-back');
      await page.waitForSelector('#menu-view:not([hidden])');
      await page.click('[data-duel="24"]');
      await page.waitForSelector('#split-game-view:not([hidden]) .num-card');
      assertClean(`Make 24 duel ${viewport.name}`, await current(page));
      await page.screenshot({ path: `${artifacts}/make24_duel_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('#shell-back');
      await page.waitForSelector('#menu-view:not([hidden])');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('24_point'));

      const gomoku = await auditPage(page, `${origin}/Just_Fun/Gomoku/index.html`, viewport);
      assertClean(`Gomoku ${viewport.name}`, gomoku);
      const back = await page.$eval('#shell-back', (el) => el.textContent.trim());
      if (!back.includes('返回')) throw new Error('Gomoku missing ← 返回');
      await page.screenshot({ path: `${artifacts}/gomoku_${viewport.width}x${viewport.height}.png`, fullPage: true });
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Gomoku'));
    }

    console.log('step 4 viewport checks passed');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
