const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function exists(rel) {
  return fs.existsSync(path.join(root, rel));
}

test('Learning_dict script has no OpenAI API key remnants', () => {
  const src = read('Words_Stories/Learning_dict/script.js');
  assert.equal(src.includes('sk-proj-'), false);
  assert.equal(/_p1|_p2|_prefix/.test(src), false);
  assert.equal(/S2wy1qwewQdcORDbAO/.test(src), false);
  assert.equal(/Magic Key Loaded/.test(src), false);
});

test('repo text files contain no split OpenAI project key', () => {
  const skip = new Set(['.git', 'node_modules', 'tests']);
  const hits = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.(js|html|css|json|md|txt)$/i.test(entry.name)) continue;
      const text = fs.readFileSync(full, 'utf8');
      if (text.includes('sk-proj-') || text.includes('S2wy1qwewQdcORDbAO')) {
        hits.push(path.relative(root, full));
      }
    }
  }

  walk(root);
  assert.deepEqual(hits, []);
});

test('unused wrapper and deleted game folders are gone', () => {
  assert.equal(exists('wrapper.html'), false);
  assert.equal(exists('Thinking_Math/Fact_Family'), false);
  assert.equal(exists('Thinking_Math/Prob_game'), false);
});

test('homepage no longer links Hive, Falling Friends, or Fireworks', () => {
  const html = read('index.html');
  assert.equal(/hive/i.test(html), false);
  assert.equal(/Falling_Friends/.test(html), false);
  assert.equal(/Firework_launcher/.test(html), false);
  assert.equal(/Fact_Family/.test(html), false);
  assert.equal(/Prob_game/.test(html), false);
});
