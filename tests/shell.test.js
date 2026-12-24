const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('shared token and shell files exist', () => {
  for (const rel of ['shared/tokens.css', 'shared/shell.css', 'shared/shell.js']) {
    assert.equal(fs.existsSync(path.join(root, rel)), true, rel);
  }
});

test('tokens follow the warm cream kid-friendly scale', () => {
  const css = fs.readFileSync(path.join(root, 'shared/tokens.css'), 'utf8');
  assert.match(css, /#f7f3ea/i);
  assert.match(css, /#fff7ed/i);
  assert.match(css, /Fredoka/);
  assert.match(css, /PingFang SC/);
  assert.match(css, /Hiragino Sans GB/);
  assert.match(css, /Microsoft YaHei/);
  assert.match(css, /--tap-min:\s*48px/);
  assert.match(css, /--btn-min:\s*56px/);
  assert.match(css, /font-size:\s*18px|font-size:\s*1\.125rem|--body-size:\s*18px|--body-size:\s*1\.125rem/);
});

test('shell CSS uses iPhone and iPad breakpoints and safe areas', () => {
  const css = fs.readFileSync(path.join(root, 'shared/shell.css'), 'utf8');
  assert.match(css, /safe-area-inset-top/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /max-width:\s*599px|min-width:\s*600px/);
  assert.match(css, /min-width:\s*1024px/);
  assert.match(css, /1100px|68\.75rem/);
  assert.match(css, /clamp\(/);
});

test('shell back action returns to the picker during a round, then home', () => {
  const shell = require('../shared/shell.js');
  assert.equal(typeof shell.resolveBackAction, 'function');

  assert.deepEqual(
    shell.resolveBackAction({ playing: true, homeUrl: '../../index.html' }),
    { type: 'picker' }
  );
  assert.deepEqual(
    shell.resolveBackAction({ playing: false, homeUrl: '../../index.html' }),
    { type: 'home', url: '../../index.html' }
  );
  assert.deepEqual(
    shell.resolveBackAction({ playing: false }),
    { type: 'home', url: '../../index.html' }
  );
});
