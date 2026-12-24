const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'Words_Stories/word_match/index.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'Words_Stories/word_match/word-match.js'), 'utf8');

test('Word Match loads the shared shell assets', () => {
  assert.match(html, /\.\.\/\.\.\/shared\/tokens\.css/);
  assert.match(html, /\.\.\/\.\.\/shared\/shell\.css/);
  assert.match(html, /\.\.\/\.\.\/shared\/shell\.js/);
});

test('Word Match keeps the unified back control and progress slot', () => {
  assert.match(html, /← 返回|shell-back/);
  assert.match(html, /shell-progress|id="shell-progress"/);
});

test('Word Match keeps bank, picture levels, storage, and grown-ups view', () => {
  assert.equal(fs.existsSync(path.join(root, 'Words_Stories/word_match/word_bank.json')), true);
  assert.equal(fs.existsSync(path.join(root, 'Words_Stories/word_match/words_levels.json')), true);
  assert.match(js, /word-match-v2/);
  assert.match(js, /PIC_LEVELS/);
  assert.match(js, /MIXED_PIC/);
  assert.match(js, /stats-open|Grown-ups|renderStats/);
  assert.match(html, /Grown-ups/);
  assert.match(js, /picture/);
});

test('Word Match includes Memory Flip with picture and meaning cards', () => {
  assert.match(html, /Memory Flip|flip-board|Learning_dict/);
  assert.match(js, /memory/);
  assert.match(js, /词↔图|Word ↔ Picture/);
  assert.match(js, /词↔释义|Word ↔ Meaning/);
  assert.match(js, /stickers/);
});

