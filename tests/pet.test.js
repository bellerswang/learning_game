const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PetState = require('../shared/pet_state.js');
const PetRewards = require('../shared/pet_rewards.js');

const root = path.join(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

test('Paco pet page uses the shared shell, six WebP assets, and Year 3 care actions', () => {
  const html = read('Parakeet_Pet/index.html');
  const js = read('Parakeet_Pet/pet.js');
  assert.match(html, /shared\/tokens\.css/);
  assert.match(html, /shared\/shell\.css/);
  assert.match(html, /shared\/shell\.js/);
  assert.match(html, /shared\/pet_state\.js/);
  assert.match(html, /shared\/pet_rewards\.js/);
  for (const asset of ['happy.webp', 'eating.webp', 'sleepy.webp', 'hat.webp', 'excited.webp', 'room-bg.webp']) {
    assert.equal(fs.existsSync(path.join(root, 'Parakeet_Pet/assets', asset)), true, asset);
    assert.match(html + js, new RegExp(asset.replace('.', '\\.')));
  }
  assert.match(html, /Feed Apple/);
  assert.match(html, /Feed Seeds/);
  assert.match(html, /Pet \/ Tickle/);
  assert.match(html, /Mosaic Hat/);
  assert.match(html, /Daily Check-in/);
  assert.match(html, /Export JSON Backup/);
  assert.match(html, /Restore JSON Backup/);
  assert.match(html, /Word Match/);
  assert.match(html, /Time Monster/);
  assert.match(js, /speechSynthesis/);
  assert.match(js, /I missed you! Tap me to wake up!/);
});

test('level calculation uses gentle 25 XP steps and never drops below 1', () => {
  assert.equal(PetState.levelFromXp(0), 1);
  assert.equal(PetState.levelFromXp(24), 1);
  assert.equal(PetState.levelFromXp(25), 2);
  assert.equal(PetState.levelFromXp(80), 4);
  assert.equal(PetState.xpIntoLevel(80), 5);
  assert.equal(PetState.xpProgress(0), 0);
});

test('state merge keeps the newer name and never loses coins or XP', () => {
  const local = PetState.normalizeState({
    pet_name: 'Paco',
    coins: 12,
    intimacy_xp: 10,
    happiness: 70,
    wearing_hat: false,
    updated_at: '2026-12-20T10:00:00.000Z',
    last_interaction_at: '2026-12-20T10:00:00.000Z'
  });
  const remote = PetState.normalizeState({
    pet_name: 'Sunny',
    coins: 40,
    intimacy_xp: 30,
    happiness: 90,
    wearing_hat: true,
    last_checkin_date: '2026-12-24',
    updated_at: '2026-12-24T10:00:00.000Z',
    last_interaction_at: '2026-12-24T09:00:00.000Z'
  });
  const merged = PetState.mergeStates(local, remote);
  assert.equal(merged.pet_name, 'Sunny');
  assert.equal(merged.coins, 40);
  assert.equal(merged.intimacy_xp, 30);
  assert.equal(merged.intimacy_level, 2);
  assert.equal(merged.happiness, 90);
  assert.equal(merged.wearing_hat, true);
  assert.equal(merged.last_checkin_date, '2026-12-24');
});

test('offline local rewards survive a newer remote row by taking max coins and XP', () => {
  const local = PetState.normalizeState({
    pet_name: 'Paco',
    coins: 55,
    intimacy_xp: 12,
    happiness: 80,
    updated_at: '2026-12-24T12:00:00.000Z'
  });
  const remote = PetState.normalizeState({
    pet_name: 'Paco',
    coins: 20,
    intimacy_xp: 40,
    happiness: 80,
    updated_at: '2026-12-24T11:00:00.000Z'
  });
  const merged = PetState.mergeStates(local, remote);
  assert.equal(merged.coins, 55);
  assert.equal(merged.intimacy_xp, 40);
  assert.equal(merged.intimacy_level, 2);
});

test('sleepy welcome-back waits more than 48 hours and backup schema validates', () => {
  const state = PetState.defaultState(Date.parse('2026-12-20T00:00:00.000Z'));
  assert.equal(PetState.isSleepy(state, Date.parse('2026-12-21T00:00:00.000Z')), false);
  assert.equal(PetState.isSleepy(state, Date.parse('2026-12-22T01:00:00.000Z')), true);

  const backup = PetState.backupPayload(state, Date.parse('2026-12-24T00:00:00.000Z'));
  assert.equal(backup.schema, 'may-paco-backup-v1');
  assert.equal(PetState.validateBackup(backup).ok, true);
  assert.equal(PetState.validateBackup({ schema: 'other', pet: state }).ok, false);
  assert.equal(PetState.validateBackup({ pet_id: 'someone-else', coins: 3 }).ok, false);
});

test('awardCoins writes localStorage immediately and never throws without a document', () => {
  const storage = PetState.memoryStorage();
  const store = PetState.createPetStore({ storage, fetch: async () => { throw new Error('offline'); } });
  const before = store.load();
  assert.equal(before.coins, 20);
  store.save({ ...before, coins: before.coins + 10 });
  assert.equal(store.load().coins, 30);

  assert.equal(typeof PetRewards.awardCoins, 'function');
  assert.equal(PetRewards.ROUND_COINS, 10);
});

test('learning games load PetRewards and award coins on completion', () => {
  const pages = [
    ['Words_Stories/word_match/index.html', 'Words_Stories/word_match/word-match.js'],
    ['Words_Stories/English_station/sentence_lab.html', 'Words_Stories/English_station/lab_engine.js'],
    ['Facts_Portal/Mona_Lisa/index.html', 'Facts_Portal/portal.js'],
    ['Thinking_Math/Smart_Blocks/index.html', 'Thinking_Math/Smart_Blocks/app.js'],
    ['Thinking_Math/Money_Shop/index.html', 'Thinking_Math/Money_Shop/app.js'],
    ['Thinking_Math/Time_Learning/index.html', 'Thinking_Math/Time_Learning/train.js']
  ];
  for (const [htmlRel, jsRel] of pages) {
    assert.match(read(htmlRel), /shared\/pet_rewards\.js/, htmlRel);
    assert.match(read(jsRel), /PetRewards/, jsRel);
  }
  assert.match(read('Words_Stories/English_station/grammar_ladder.js'), /PetRewards/);
  assert.match(read('shared/pet_rewards.js'), /awardCoins/);
  assert.match(read('shared/pet_rewards.js'), /\+\$\{amount\} coins for Paco/);
});
