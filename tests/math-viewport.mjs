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

const APPS = [
  { name: 'Smart Blocks', path: '/Thinking_Math/Smart_Blocks/index.html' },
  { name: 'Money Shop', path: '/Thinking_Math/Money_Shop/index.html' },
  { name: 'Time Learning', path: '/Thinking_Math/Time_Learning/index.html' }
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

async function playSmartBlocks(page) {
  await page.waitForSelector('[data-topic="add"]');
  await page.click('[data-topic="add"]');
  await page.waitForSelector('#practice-screen:not([hidden])');
  const answer = await page.$eval('#question-prompt', (el) => el.dataset.answer);
  await page.click('#answer-input', { clickCount: 3 });
  await page.type('#answer-input', String(answer));
  await page.click('#submit-answer');
  await page.waitForSelector('#feedback.correct');
  await page.click('#next-question');

  await page.click('#shell-back');
  await page.waitForSelector('#picker-screen:not([hidden])');
  await page.click('[data-topic="fractions"]');
  await page.waitForSelector('#choice-row:not([hidden]) button');
  const frac = await page.$eval('#question-prompt', (el) => el.dataset.answer);
  const buttons = await page.$$('#choice-row button');
  for (const button of buttons) {
    const text = await button.evaluate((el) => el.textContent.trim());
    if (text === frac) {
      await button.click();
      break;
    }
  }
  await page.waitForSelector('#feedback.correct');
}

async function playMoneyShop(page) {
  await page.waitForSelector('[data-mode="convert"]');
  await page.click('[data-mode="convert"]');
  await page.waitForSelector('#answer-input');
  const answer = await page.$eval('#task-title', (el) => el.dataset.answer);
  await page.click('#answer-input', { clickCount: 3 });
  await page.type('#answer-input', String(answer));
  await page.click('#check-btn');
  await page.waitForSelector('#feedback.good');

  await page.click('[data-mode="basket"]');
  await page.waitForSelector('#answer-input');
  const total = await page.$eval('#task-title', (el) => el.dataset.answer);
  await page.click('#answer-input', { clickCount: 3 });
  await page.type('#answer-input', String(total));
  await page.click('#check-btn');
  await page.waitForSelector('#feedback.good');
}

async function playTimeLearning(page) {
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('time-monster-train-v2', JSON.stringify({
      unlocked: 8, stars: 0, best: {}, runs: {}, stamps: {}, visits: {}
    }));
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForSelector('[data-level="5"]');
  await page.click('[data-level="5"]');
  await page.click('#startButton');
  await page.waitForSelector('#choicesGrid:not(.hidden) .choice-btn');
  const answer = await page.$eval('#questionText', (el) => el.dataset.answer);
  const buttons = await page.$$('#choicesGrid .choice-btn');
  for (const button of buttons) {
    const text = await button.evaluate((el) => el.textContent.trim());
    if (text === answer) {
      await button.click();
      break;
    }
  }
  await page.waitForSelector('#continueButton:not(.hidden)');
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
      for (const app of APPS) {
        await page.goto(`${origin}${app.path}`, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => localStorage.clear());
        const result = await auditPage(page, `${origin}${app.path}`, viewport);
        assertClean(`${app.name} ${viewport.name}`, result);

        const back = await page.$eval('#shell-back', (el) => el.textContent.trim());
        if (!back.includes('返回')) throw new Error(`${app.name} missing ← 返回`);

        await page.click('#shell-back');
        await page.waitForFunction(() => location.pathname.endsWith('/index.html') && !location.pathname.includes('Thinking_Math'));
      }

      await page.goto(`${origin}/Thinking_Math/Smart_Blocks/index.html`, { waitUntil: 'networkidle0' });
      await playSmartBlocks(page);
      assertClean(`Smart Blocks play ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

      await page.goto(`${origin}/Thinking_Math/Money_Shop/index.html`, { waitUntil: 'networkidle0' });
      await playMoneyShop(page);
      assertClean(`Money Shop play ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });

      await page.goto(`${origin}/Thinking_Math/Time_Learning/index.html`, { waitUntil: 'networkidle0' });
      await playTimeLearning(page);
      assertClean(`Time Learning play ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
    }

    console.log('math viewport checks passed');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
