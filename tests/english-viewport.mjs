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
      const lab = await auditPage(page, `${origin}/Words_Stories/English_station/sentence_lab.html`, viewport);
      assertClean(`Sentence Lab hub ${viewport.name}`, lab);
      await page.screenshot({ path: `${artifacts}/sentence_lab_hub_${viewport.width}x${viewport.height}.png`, fullPage: true });

      await page.click('#open-warmup');
      await page.waitForSelector('#board-view:not([hidden]) .mission-tile');
      assertClean(`Sentence Lab warmup ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

      await page.click('.mission-tile:not(.completed)');
      await page.waitForSelector('#game-modal:not(.hidden)');
      assertClean(`Sentence Lab mission ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

      await page.click('#shell-back');
      await page.waitForSelector('#board-view:not([hidden])');
      await page.click('#shell-back');
      await page.waitForSelector('#hub-view:not([hidden])');

      await page.click('#open-ladder');
      await page.waitForSelector('#ladder-view:not([hidden]) .level-card');
      assertClean(`Sentence Lab ladder ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

      await page.click('#ladder-grid .level-card');
      await page.waitForSelector('#grammar-play:not([hidden]) .choice-btn');
      assertClean(`Sentence Lab grammar ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.screenshot({ path: `${artifacts}/sentence_lab_grammar_${viewport.width}x${viewport.height}.png`, fullPage: true });

      await page.click('#shell-back');
      await page.waitForSelector('#ladder-view:not([hidden])');
      await page.click('#ladder-grid .level-card:last-child');
      await page.waitForSelector('#grammar-sentence:not([hidden]) .fix-word');
      assertClean(`Sentence Lab fix ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

      await page.click('#shell-back');
      await page.click('#shell-back');
      await page.waitForSelector('#hub-view:not([hidden])');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('sentence_lab'));

      const shelf = await auditPage(page, `${origin}/Facts_Portal/index.html`, viewport);
      assertClean(`Facts Portal shelf ${viewport.name}`, shelf);
      await page.screenshot({ path: `${artifacts}/facts_portal_shelf_${viewport.width}x${viewport.height}.png`, fullPage: true });

      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Facts_Portal'));

      const story = await auditPage(page, `${origin}/Facts_Portal/Mona_Lisa/index.html`, viewport);
      assertClean(`Mona Lisa story ${viewport.name}`, story);
      await page.click('#tts-play');
      await page.click('#tts-pause');
      await page.click('#tts-stop');
      await page.screenshot({ path: `${artifacts}/mona_lisa_story_${viewport.width}x${viewport.height}.png`, fullPage: true });

      for (let i = 0; i < 7; i += 1) {
        const nextLabel = await page.$eval('#next', (el) => el.textContent);
        await page.click('#next');
        if (nextLabel.includes('Quiz')) break;
      }
      await page.waitForSelector('#quiz-panel:not([hidden]) .choice-btn');
      assertClean(`Mona Lisa quiz ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#quiz-choices .choice-btn');
      await page.waitForSelector('#quiz-next:not([hidden])');
      await page.screenshot({ path: `${artifacts}/mona_lisa_quiz_${viewport.width}x${viewport.height}.png`, fullPage: true });

      await page.click('#shell-back');
      await page.waitForSelector('#story-panel:not([hidden])');
      await page.click('#shell-back');
      await page.waitForFunction(() => location.pathname.endsWith('/Facts_Portal/index.html') || location.pathname.endsWith('/Facts_Portal/'));

      const food = await auditPage(page, `${origin}/Facts_Portal/French_Food/index.html`, viewport);
      assertClean(`French Food story ${viewport.name}`, food);
      const arc = await auditPage(page, `${origin}/Facts_Portal/Arc_de_Triomphe/index.html`, viewport);
      assertClean(`Arc de Triomphe story ${viewport.name}`, arc);

      const barcelonaStories = [
        ['Park Güell', 'Park_Guell'],
        ['Sagrada Família', 'Sagrada_Familia'],
        ['Sant Pau', 'Sant_Pau'],
        ['Spanish Village', 'Barcelona_Village_Food']
      ];
      for (const [label, folder] of barcelonaStories) {
        const storyPage = await auditPage(page, `${origin}/Facts_Portal/${folder}/index.html`, viewport);
        assertClean(`${label} story ${viewport.name}`, storyPage);
        await page.click('#tts-play');
        await page.click('#tts-pause');
        await page.click('#tts-stop');

        for (let i = 0; i < 8; i += 1) {
          const nextLabel = await page.$eval('#next', (el) => el.textContent);
          await page.click('#next');
          if (nextLabel.includes('Quiz')) break;
        }
        await page.waitForSelector('#quiz-panel:not([hidden]) .choice-btn');
        assertClean(`${label} quiz ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

        for (let q = 0; q < 4; q += 1) {
          await page.click('#quiz-choices .choice-btn');
          await page.waitForSelector('#quiz-next:not([hidden])');
          await page.click('#quiz-next');
        }
        await page.waitForFunction(() => document.getElementById('quiz-kind')?.textContent === 'Quiz complete');
        assertClean(`${label} quiz complete ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

        await page.click('#shell-back');
        await page.waitForSelector('#story-panel:not([hidden])');
        await page.click('#shell-back');
        await page.waitForFunction(() => location.pathname.endsWith('/Facts_Portal/index.html') || location.pathname.endsWith('/Facts_Portal/'));
      }
    }

    console.log('english viewport checks passed');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
