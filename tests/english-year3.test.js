const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

test('Sentence Lab uses the shared shell and keeps warm-up plus Silly Mode', () => {
  const html = read('Words_Stories/English_station/sentence_lab.html');
  const engine = read('Words_Stories/English_station/lab_engine.js');
  assert.match(html, /\.\.\/\.\.\/shared\/tokens\.css/);
  assert.match(html, /\.\.\/\.\.\/shared\/shell\.css/);
  assert.match(html, /\.\.\/\.\.\/shared\/shell\.js/);
  assert.match(html, /← 返回/);
  assert.match(html, /id="shell-progress"/);
  assert.match(html, /Warm-up Mission Board/);
  assert.match(html, /SILLY MODE/);
  assert.match(engine, /isSilly/);
});

test('Sentence Lab adds the Year 3 Grammar Ladder modes', () => {
  const html = read('Words_Stories/English_station/sentence_lab.html');
  const js = read('Words_Stories/English_station/grammar_ladder.js');
  assert.match(html, /Year 3 Grammar Ladder/);
  assert.match(js, /because/);
  assert.match(js, /would have/);
  assert.match(js, /we were|were/);
  assert.match(js, /Fix the Sentence/);
  assert.match(js, /改错句/);
});

test('Facts Portal pages use the shared shell and story navigation', () => {
  const pages = [
    'Facts_Portal/index.html',
    'Facts_Portal/Mona_Lisa/index.html',
    'Facts_Portal/French_Food/index.html',
    'Facts_Portal/Arc_de_Triomphe/index.html'
  ];
  for (const rel of pages) {
    const html = read(rel);
    assert.match(html, /shared\/tokens\.css/);
    assert.match(html, /shared\/shell\.css/);
    assert.match(html, /shared\/shell\.js/);
    assert.match(html, /← 返回/);
  }
  assert.match(read('Facts_Portal/index.html'), /homeUrl: '\.\.\/index\.html'|data-page="shelf"/);
  assert.match(read('Facts_Portal/Mona_Lisa/index.html'), /data-home-url="\.\.\/index\.html"/);
});

test('Facts Portal stories include TTS and comprehension quizzes', () => {
  const js = read('Facts_Portal/portal.js');
  assert.match(js, /speechSynthesis/);
  assert.match(js, /rate = 0\.82/);
  for (const rel of [
    'Facts_Portal/Mona_Lisa/index.html',
    'Facts_Portal/French_Food/index.html',
    'Facts_Portal/Arc_de_Triomphe/index.html'
  ]) {
    const html = read(rel);
    assert.match(html, /id="tts-play"/);
    assert.match(html, /id="tts-pause"/);
    assert.match(html, /id="tts-stop"/);
    assert.match(html, /id="quiz-data"/);
    assert.match(html, /Retrieval/);
    assert.match(html, /Inference/);
    assert.match(html, /Vocabulary/);
  }
});
