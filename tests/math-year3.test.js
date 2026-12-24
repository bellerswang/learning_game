const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

const apps = [
  'Thinking_Math/Smart_Blocks/index.html',
  'Thinking_Math/Money_Shop/index.html',
  'Thinking_Math/Time_Learning/index.html'
];

test('math apps load the shared cream shell', () => {
  for (const rel of apps) {
    const html = read(rel);
    assert.match(html, /\.\.\/\.\.\/shared\/tokens\.css/, rel);
    assert.match(html, /\.\.\/\.\.\/shared\/shell\.css/, rel);
    assert.match(html, /\.\.\/\.\.\/shared\/shell\.js/, rel);
    assert.match(html, /← 返回|shell-back/, rel);
    assert.match(html, /shell-progress/, rel);
  }
});

test('Smart Blocks keeps the scratchpad and Year 3 topics without times tables', () => {
  const html = read('Thinking_Math/Smart_Blocks/index.html');
  const js = read('Thinking_Math/Smart_Blocks/app.js');
  assert.match(html, /scratchpad|Smart Blocks/i);
  assert.match(html, /bar-model|Bar Model/i);
  assert.match(html, /number-line|Number Line/i);
  assert.match(js, /3-digit|hundreds|regroup/i);
  assert.match(js, /word problem|应用题|bar model/i);
  assert.match(js, /1\/2|fraction|分数/i);
  assert.equal(/times table|multiplication table|×\s*[2-9]/i.test(js), false);
});

test('Money Shop covers Year 3 pounds, pence, baskets, and change', () => {
  const js = read('Thinking_Math/Money_Shop/app.js');
  assert.match(js, /235p|£2\.35|pounds and pence|convert/i);
  assert.match(js, /basket|total/i);
  assert.match(js, /change/i);
  assert.match(js, /word problem|shopping/i);
});

test('Time Learning keeps early clock stops and adds Year 3 time', () => {
  const html = read('Thinking_Math/Time_Learning/index.html');
  const js = read('Thinking_Math/Time_Learning/train.js');
  assert.match(html, /o'clock|half past/i);
  assert.match(html, /quarter/i);
  assert.match(js, /Roman|XII|IV/);
  assert.match(js, /24-hour|24 hour|13:/);
  assert.match(js, /elapsed|经过|how long|minutes later/i);
  assert.match(js, /exact|to the minute|minute hand/i);
});
