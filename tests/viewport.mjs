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
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (/supabase\.co/.test(req.url())) {
        req.respond({
          status: 200,
          contentType: 'application/json',
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': '*',
            'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS'
          },
          body: req.method() === 'OPTIONS' ? '' : '[]'
        });
        return;
      }
      req.continue();
    });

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
      const tabLabels = await page.$$eval('.pet-tabs .tab-btn', (btns) => btns.map((btn) => btn.textContent.trim()));
      if (tabLabels.length !== 3 || tabLabels[0] !== 'Learn & Quests' || tabLabels[1] !== 'Travel & Album' || tabLabels[2] !== 'Shop') {
        throw new Error(`Paco tabs look wrong on ${viewport.name}: ${tabLabels.join(' | ')}`);
      }
      await page.click('#tab-learn');
      await page.waitForSelector('#panel-learn:not([hidden]) .jump-card');
      const jumpHits = await page.$$eval('.jump-block .jump-card', (links) => links.map((link) => {
        link.scrollIntoView({ block: 'center', inline: 'nearest' });
        const rect = link.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(x, y);
        return {
          href: link.getAttribute('href'),
          height: rect.height,
          tag: link.tagName,
          hitOk: Boolean(hit && (hit === link || link.contains(hit)))
        };
      }));
      if (jumpHits.length < 6) throw new Error(`Paco learning links missing on ${viewport.name}`);
      for (const hit of jumpHits) {
        if (hit.tag !== 'A' || !hit.href) throw new Error(`Paco learning link is not a real anchor on ${viewport.name}`);
        if (hit.height + 0.5 < 48) throw new Error(`Paco learning link shorter than 48px on ${viewport.name}`);
        if (!hit.hitOk) throw new Error(`Paco learning link is blocked on ${viewport.name}: ${hit.href}`);
      }
      assertClean(`Paco Learn ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-travel');
      await page.waitForSelector('#panel-travel:not([hidden])');
      const mapsLoaded = await page.$$eval('#map-grid img', (imgs) => imgs.every((img) => img.naturalWidth > 0));
      if (!mapsLoaded) throw new Error(`Paco map scenes failed on ${viewport.name}`);
      const postcardLoaded = await page.$$eval('#postcard-album img', (imgs) => imgs.length > 0 && imgs.every((img) => img.naturalWidth > 0));
      if (!postcardLoaded) throw new Error(`Paco postcard art failed on ${viewport.name}`);
      const stickersReady = await page.$('#sticker-album .sticker-card');
      if (!stickersReady) throw new Error(`Paco stickers missing on ${viewport.name}`);
      assertClean(`Paco Travel ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-shop');
      await page.waitForSelector('#panel-shop:not([hidden])');
      assertClean(`Paco Shop ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#parent-drawer summary');
      await page.waitForSelector('#parent-drawer[open] #rename-btn');
      const pacoParentText = await page.$eval('#parent-drawer', (el) => el.textContent);
      if (!/Rename Paco/.test(pacoParentText) || !/Curious/.test(pacoParentText) || !/Synced|Offline saved|Syncing/.test(pacoParentText) || !/Export JSON Backup/.test(pacoParentText) || !/Reset Data/.test(pacoParentText)) {
        throw new Error(`Paco Parent / More is incomplete on ${viewport.name}`);
      }
      assertClean(`Paco Parent ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#tab-learn');
      await page.waitForSelector('#panel-learn:not([hidden]) #quest-claim');

      const questLook = await page.$eval('#quest-claim', (btn) => {
        const style = getComputedStyle(btn);
        return {
          disabled: btn.disabled,
          ariaDisabled: btn.getAttribute('aria-disabled'),
          opacity: Number(style.opacity)
        };
      });
      if (questLook.disabled) throw new Error(`Quest claim should stay tappable on ${viewport.name}`);
      if (questLook.ariaDisabled !== 'true') throw new Error(`Quest claim should look unavailable on ${viewport.name}`);
      if (!(questLook.opacity <= 0.55)) throw new Error(`Quest claim is not dimmed on ${viewport.name}: ${questLook.opacity}`);
      await page.click('#quest-claim');
      const questHint = await page.$eval('#speech-bubble', (el) => el.textContent);
      if (!/quest|bonus|more/i.test(questHint)) throw new Error(`Quest claim tap gave no hint on ${viewport.name}: ${questHint}`);

      await page.click('#feed-btn');
      await page.waitForSelector('#food-tray:not([hidden])');
      const snackGone = await page.$('#snack-row');
      if (snackGone) throw new Error(`Legacy snack row still present on ${viewport.name}`);
      await page.click('#food-apple');
      const trayStillOpen = await page.$eval('#food-tray', (el) => !el.hidden);
      if (!trayStillOpen) throw new Error(`Food tray closed after feeding on ${viewport.name}`);

      await page.$eval('.stage-card', (el) => el.scrollIntoView({ block: 'center', inline: 'nearest' }));
      await page.click('#play-btn');
      await page.waitForSelector('#catch-layer:not([hidden])');
      const catchLayout = await page.evaluate(() => {
        const identity = document.querySelector('.scene-identity');
        const hud = document.querySelector('.catch-hud');
        const left = document.getElementById('game-left');
        const right = document.getElementById('game-right');
        const bird = document.getElementById('pet-hit');
        const overlap = (a, b) => {
          if (!a || !b) return false;
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return ra.left < rb.right && ra.right > rb.left && ra.top < rb.bottom && ra.bottom > rb.top;
        };
        const identityHidden = !identity || identity.hidden || getComputedStyle(identity).display === 'none' || getComputedStyle(identity).visibility === 'hidden';
        return {
          hudOverlapsIdentity: !identityHidden && overlap(hud, identity),
          leftOverlapsBird: overlap(left, bird),
          rightOverlapsBird: overlap(right, bird)
        };
      });
      if (catchLayout.hudOverlapsIdentity) throw new Error(`Catch HUD overlaps scene identity on ${viewport.name}`);
      if (catchLayout.leftOverlapsBird || catchLayout.rightOverlapsBird) {
        throw new Error(`Catch hop buttons overlap Paco on ${viewport.name}`);
      }
      const beforeHop = await page.$eval('#pet-hit', (el) => el.style.left || '50%');
      const layerBox = await page.$eval('#catch-layer', (el) => {
        const rect = el.getBoundingClientRect();
        return { x: rect.left + Math.max(16, rect.width * 0.12), y: rect.top + rect.height * 0.45 };
      });
      await page.mouse.click(layerBox.x, layerBox.y);
      const afterHop = await page.$eval('#pet-hit', (el) => el.style.left || '50%');
      if (afterHop === beforeHop) throw new Error(`Catch left tap did not hop Paco on ${viewport.name}`);
      assertClean(`Paco Catch ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
      await page.click('#game-exit');
      await page.waitForSelector('#catch-layer[hidden]');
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

    for (const viewport of [{ name: 'iPhone portrait', width: 390, height: 844 }, { name: 'iPad landscape', width: 1180, height: 820 }]) {
      await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 2 });
      await page.goto(`${origin}/Parakeet_Pet/index.html`, { waitUntil: 'networkidle0' });
      await page.evaluate(() => {
        const raw = localStorage.getItem('may-paco-state-v1');
        const state = raw ? JSON.parse(raw) : {};
        state.travel_energy = 0;
        state.items = (state.items || []).filter((id) => !String(id).startsWith('trip:') && !String(id).startsWith('mail:'));
        localStorage.setItem('may-paco-state-v1', JSON.stringify(state));
      });
      await page.reload({ waitUntil: 'networkidle0' });
      await page.click('#travel-quick');
      const energyHint = await page.$eval('#speech-bubble', (el) => el.textContent);
      if (!/travel energy|3/i.test(energyHint)) throw new Error(`Travel energy hint missing on ${viewport.name}: ${energyHint}`);

      await page.evaluate(() => {
        const raw = localStorage.getItem('may-paco-state-v1');
        const state = raw ? JSON.parse(raw) : {};
        state.travel_energy = 0;
        state.items = (state.items || []).filter((id) => !String(id).startsWith('mail:')).concat(['trip:away', `trip:started:${Date.now()}`, 'trip:city:barcelona']);
        localStorage.setItem('may-paco-state-v1', JSON.stringify(state));
      });
      await page.reload({ waitUntil: 'networkidle0' });
      await page.click('#travel-quick');
      const flyingHint = await page.$eval('#speech-bubble', (el) => el.textContent);
      if (!/flying right now/i.test(flyingHint)) throw new Error(`Travel-while-away hint wrong on ${viewport.name}: ${flyingHint}`);
      if (/travel energy/i.test(flyingHint)) throw new Error(`Travel-while-away still asked for energy on ${viewport.name}: ${flyingHint}`);
      await page.click('#feed-btn');
      const feedHint = await page.$eval('#speech-bubble', (el) => el.textContent);
      const trayOpen = await page.$eval('#food-tray', (el) => !el.hidden);
      if (!/flying right now/i.test(feedHint)) throw new Error(`Feed-while-away hint wrong on ${viewport.name}: ${feedHint}`);
      if (trayOpen) throw new Error(`Food tray opened while Paco was flying on ${viewport.name}`);
      assertClean(`Paco away ${viewport.name}`, { consoleErrors: [], pageErrors: [], failed: [], metrics: await collectMetrics(page) });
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
