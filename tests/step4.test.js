const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

const pages = [
  'Words_Stories/Learning_dict/index.html',
  'Just_Fun/Shape_Detective/index.html',
  'Just_Fun/Solar_System/index.html',
  'Just_Fun/24_point/make_24.html',
  'Just_Fun/Gomoku/index.html'
];

test('Step 4 pages load the shared cream shell', () => {
  for (const rel of pages) {
    const html = read(rel);
    assert.match(html, /shared\/tokens\.css/, rel);
    assert.match(html, /shared\/shell\.css/, rel);
    assert.match(html, /shared\/shell\.js/, rel);
    assert.match(html, /← 返回/, rel);
  }
});

test('Magic Dictionary uses the local 320-word bank and no OpenAI calls', () => {
  const html = read('Words_Stories/Learning_dict/index.html');
  const js = read('Words_Stories/Learning_dict/script.js');
  assert.match(html, /320/);
  assert.match(js, /word_bank\.json/);
  assert.match(js, /Synonyms|similarWords|synLine/);
  assert.match(js, /synonyms\.json/);
  assert.match(html, /Antonyms|antLine/);
  assert.equal(/openai|api\.openai|fetchOpenAI/i.test(js), false);
  const bank = JSON.parse(read('Words_Stories/word_match/word_bank.json')).words;
  const syn = JSON.parse(read('Words_Stories/Learning_dict/synonyms.json'));
  assert.equal(bank.length, 320);
  for (const item of bank) {
    assert.ok(Array.isArray(syn[item.w]) && syn[item.w].length, item.w);
  }
  assert.deepEqual(syn.curious.slice(0, 2), ['inquisitive', 'interested']);
});

test('Shape Detective teaches Year 3 angles and lines', () => {
  const html = read('Just_Fun/Shape_Detective/index.html');
  const js = read('Just_Fun/Shape_Detective/shape.js');
  assert.match(html, /Year 3/);
  assert.match(js, /直角|Right angle/);
  assert.match(js, /锐角|Acute/);
  assert.match(js, /钝角|Obtuse/);
  assert.match(js, /水平|Horizontal/);
  assert.match(js, /垂直|Vertical/);
  assert.match(js, /平行|Parallel/);
  assert.match(js, /Perpendicular|垂直线/);
});

test('Solar System is plain HTML/CSS/JS with a planet quiz', () => {
  const html = read('Just_Fun/Solar_System/index.html');
  const js = read('Just_Fun/Solar_System/solar.js');
  assert.equal(/react|babel|unpkg|1000px/i.test(html), false);
  assert.match(html, /Planet Quiz|行星小测验/);
  assert.match(js, /Mercury/);
  assert.match(js, /Neptune/);
});

test('Maths Magic 24 focuses on Make 24 and keeps Duel', () => {
  const html = read('Just_Fun/24_point/make_24.html');
  assert.match(html, /Make 24/);
  assert.match(html, /Duel: Make 24/);
  assert.match(html, /data-duel="24"/);
});

test('homepage changelog summarises Steps 2 to 4', () => {
  const html = read('index.html');
  assert.match(html, /Memory Flip/);
  assert.match(html, /Magic Dictionary/);
  assert.match(html, /Solar System/);
  assert.match(html, /Shape Detective/);
});
