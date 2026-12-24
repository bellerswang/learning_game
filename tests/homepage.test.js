const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const REQUIRED = [
  ['Word Match', 'Words_Stories/word_match/index.html'],
  ['Magic Dictionary', 'Words_Stories/Learning_dict/index.html'],
  ['Sentence Lab', 'Words_Stories/English_station/sentence_lab.html'],
  ['Facts Portal', 'Facts_Portal/index.html'],
  ['Smart Blocks', 'Thinking_Math/Smart_Blocks/index.html'],
  ['Money Shop', 'Thinking_Math/Money_Shop/index.html'],
  ['Time Monster', 'Thinking_Math/Time_Learning/index.html'],
  ['Maths Magic 24', 'Just_Fun/24_point/make_24.html'],
  ['Shape Detective', 'Just_Fun/Shape_Detective/index.html'],
  ['Solar System', 'Just_Fun/Solar_System/index.html'],
  ['Gomoku', 'Just_Fun/Gomoku/index.html'],
  ['Paco', 'Parakeet_Pet/index.html']
];

test('homepage groups games under the four subject headers', () => {
  for (const heading of ['英语', '数学', '科学', '娱乐']) {
    assert.match(html, new RegExp(heading));
  }
});

test('homepage lists the required games and every href exists', () => {
  for (const [label, rel] of REQUIRED) {
    assert.match(html, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(fs.existsSync(path.join(root, rel)), true, rel);
    assert.match(html, new RegExp(rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const clean = href.replace(/^\.\//, '').split('?')[0];
    assert.equal(fs.existsSync(path.join(root, clean)), true, `missing ${href}`);
  }
});

test('parent corner holds changelog, update app, and grown-ups', () => {
  assert.match(html, /家长入口/);
  assert.match(html, /id="parent-modal"/);
  assert.match(html, /Changelog/);
  assert.match(html, /Update App/);
  assert.match(html, /Grown-ups/);
  assert.match(html, /2026-12-24/);
});

test('homepage uses the shared visual tokens and shell styles', () => {
  assert.match(html, /shared\/tokens\.css/);
  assert.match(html, /shared\/shell\.css/);
});

test('homepage shows a prominent Paco balcony entry', () => {
  assert.match(html, /paco-banner/);
  assert.match(html, /Parakeet_Pet\/index\.html/);
  assert.match(html, /Paco/);
});

test('homepage Paco companion widget reads live coins, energy, and mail', () => {
  const PetState = require('../shared/pet_state.js');
  assert.match(html, /id="paco-widget"/);
  assert.match(html, /id="paco-widget-coins"/);
  assert.match(html, /id="paco-widget-energy"/);
  assert.match(html, /id="paco-widget-mail"/);
  assert.match(html, /shared\/pet_state\.js/);
  assert.match(html, /shared\/pet_rewards\.js/);
  const homeJs = fs.readFileSync(path.join(root, 'home.js'), 'utf8');
  assert.match(homeJs, /companionView/);
  assert.match(fs.readFileSync(path.join(root, 'home.css'), 'utf8'), /object-fit:\s*contain/);

  const idle = PetState.companionView(PetState.normalizeState({
    pet_name: 'Paco',
    coins: 42,
    travel_energy: 2,
    wearing_hat: true,
    equipped_accessory: 'barcelona_hat'
  }));
  assert.equal(idle.name, 'Paco');
  assert.equal(idle.coins, 42);
  assert.equal(idle.energyLabel, '2/3');
  assert.equal(idle.sprite, 'hat.webp');
  assert.equal(idle.unreadMail, false);

  const traveling = PetState.departOnTrip(PetState.normalizeState({ travel_energy: 3 }), {
    snack: 'churro',
    charm: 'clover',
    postcardId: 'paris-mona',
    now: Date.parse('2026-12-24T12:00:00.000Z')
  });
  const flying = PetState.companionView(traveling.state, Date.parse('2026-12-24T12:00:05.000Z'));
  assert.equal(flying.traveling, true);
  assert.equal(flying.sprite, 'excited.webp');

  const home = PetState.arriveFromTrip(traveling.state);
  const mailed = PetState.companionView(home.state);
  assert.equal(mailed.unreadMail, true);
  assert.equal(mailed.traveling, false);
});
