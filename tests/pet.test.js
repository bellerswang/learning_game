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
  assert.match(html, /data-food="apple"/);
  assert.match(html, /data-food="seeds"/);
  assert.match(html, />Apple</);
  assert.match(html, />Seeds</);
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

test('Paco V2 copies three new scene backgrounds and keeps V1 care actions', () => {
  const html = read('Parakeet_Pet/index.html');
  const js = read('Parakeet_Pet/pet.js');
  for (const asset of ['park-guell-bg.webp', 'paris-bg.webp', 'london-bg.webp']) {
    assert.equal(fs.existsSync(path.join(root, 'Parakeet_Pet/assets', asset)), true, asset);
    assert.match(html + js + read('shared/pet_state.js'), new RegExp(asset.replace('.', '\\.')));
  }
  assert.match(html, /Send Paco on a Trip!/);
  assert.match(html, /Travel/);
  assert.match(html, /Map/);
  assert.match(html, /Shop/);
  assert.match(html, /Stickers/);
  assert.match(html, /Traits/);
  assert.match(html, /Skip &amp; Buy|Skip & Buy/);
  assert.match(js, /Good try! Have another look!/);
  assert.match(js, /Let's look again!|Let’s look again!/);
  assert.match(read('shared/pet_rewards.js'), /travel_energy/);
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
  assert.equal(backup.schema, 'may-paco-backup-v2');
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

test('V2 set-union merge never loses unlocks across two devices', () => {
  const iphone = PetState.normalizeState({
    pet_name: 'Paco',
    coins: 18,
    intimacy_xp: 20,
    items: ['barcelona_hat', 'paris_beret'],
    unlocked_scenes: ['barcelona_balcony', 'park_guell'],
    postcards: ['bcn-park-guell', 'bcn-sagrada'],
    stickers: ['gaudi-dragon', 'paella'],
    decorations: ['flower_pot'],
    traits: { curious: 4, clever: 1, kind: 2 },
    travel_energy: 1,
    current_scene: 'park_guell',
    stage: 'little_explorer',
    equipped_accessory: 'paris_beret',
    updated_at: '2026-12-24T10:00:00.000Z'
  });
  const ipad = PetState.normalizeState({
    pet_name: 'Sunny',
    coins: 40,
    intimacy_xp: 55,
    items: ['barcelona_hat', 'london_umbrella'],
    unlocked_scenes: ['barcelona_balcony', 'paris'],
    postcards: ['paris-mona', 'paris-food'],
    stickers: ['baguette', 'eiffel-charm'],
    decorations: ['star_fairy_lights'],
    traits: { curious: 2, clever: 6, kind: 1 },
    travel_energy: 4,
    current_scene: 'paris',
    stage: 'world_traveler',
    equipped_accessory: 'london_umbrella',
    last_checkin_date: '2026-12-24',
    updated_at: '2026-12-24T12:00:00.000Z'
  });

  const merged = PetState.mergeStates(iphone, ipad);
  assert.equal(merged.pet_name, 'Sunny');
  assert.equal(merged.coins, 40);
  assert.equal(merged.intimacy_xp, 55);
  assert.equal(merged.intimacy_level, 3);
  assert.deepEqual(merged.items.slice().sort(), ['barcelona_hat', 'london_umbrella', 'paris_beret']);
  assert.deepEqual(merged.unlocked_scenes.slice().sort(), ['barcelona_balcony', 'paris', 'park_guell']);
  assert.deepEqual(merged.postcards.slice().sort(), ['bcn-park-guell', 'bcn-sagrada', 'paris-food', 'paris-mona']);
  assert.deepEqual(merged.stickers.slice().sort(), ['baguette', 'eiffel-charm', 'gaudi-dragon', 'paella']);
  assert.deepEqual(merged.decorations.slice().sort(), ['flower_pot', 'star_fairy_lights']);
  assert.deepEqual(merged.traits, { curious: 4, clever: 6, kind: 2 });
  assert.equal(merged.travel_energy, 4);
  assert.equal(merged.stage, 'world_traveler');
  assert.equal(merged.current_scene, 'paris');
  assert.equal(merged.equipped_accessory, 'london_umbrella');
});

test('older device cache cannot wipe a newer unlock set', () => {
  const stale = PetState.normalizeState({
    coins: 20,
    intimacy_xp: 0,
    items: ['barcelona_hat'],
    unlocked_scenes: ['barcelona_balcony'],
    postcards: [],
    stickers: [],
    decorations: [],
    traits: { curious: 0, clever: 0, kind: 0 },
    updated_at: '2026-12-24T18:00:00.000Z'
  });
  const rich = PetState.normalizeState({
    coins: 12,
    intimacy_xp: 80,
    items: ['barcelona_hat', 'paris_beret'],
    unlocked_scenes: ['barcelona_balcony', 'park_guell', 'paris', 'london'],
    postcards: ['bcn-park-guell', 'london-bus'],
    stickers: ['red-bus'],
    decorations: ['mini_kite'],
    traits: { curious: 9, clever: 3, kind: 7 },
    travel_energy: 2,
    updated_at: '2026-12-24T09:00:00.000Z'
  });
  const merged = PetState.mergeStates(stale, rich);
  assert.equal(merged.coins, 20);
  assert.equal(merged.intimacy_xp, 80);
  assert.equal(merged.intimacy_level, 4);
  assert.ok(merged.items.includes('paris_beret'));
  assert.ok(merged.unlocked_scenes.includes('london'));
  assert.ok(merged.postcards.includes('london-bus'));
  assert.ok(merged.stickers.includes('red-bus'));
  assert.ok(merged.decorations.includes('mini_kite'));
  assert.deepEqual(merged.traits, { curious: 9, clever: 3, kind: 7 });
  assert.equal(merged.stage, 'super_parakeet');
});

test('learning rounds award coins, travel energy, and additive traits with no daily cap', () => {
  const storage = PetState.memoryStorage();
  const store = PetState.createPetStore({ storage, fetch: async () => { throw new Error('offline'); } });
  PetRewards.setStore(store);

  const first = PetRewards.awardRound('word-match', 'Word Match round');
  assert.equal(first.coins, 30);
  assert.equal(first.travel_energy, 1);
  assert.equal(first.traits.curious, 1);
  assert.equal(first.traits.clever, 0);

  const second = PetRewards.awardRound('smart-blocks', 'Smart Blocks round');
  assert.equal(second.coins, 40);
  assert.equal(second.travel_energy, 2);
  assert.equal(second.traits.curious, 1);
  assert.equal(second.traits.clever, 1);

  PetRewards.awardRound('sentence-lab', 'Sentence Lab tile');
  PetRewards.awardRound('facts-portal', 'Facts story');
  const afterEnglish = store.load();
  assert.equal(afterEnglish.travel_energy, 4);
  assert.equal(afterEnglish.traits.curious, 3);

  PetRewards.awardRound('money-shop', 'Money Shop round');
  PetRewards.awardRound('time-monster', 'Time Monster stop');
  const afterMath = store.load();
  assert.equal(afterMath.travel_energy, 6);
  assert.equal(afterMath.traits.clever, 3);
  PetRewards.setStore(null);
});

test('travel spends 3 energy, never goes negative, and unlocks a city scene after 2 postcards', () => {
  let state = PetState.defaultState();
  assert.equal(PetState.canTravel(state), false);
  const blocked = PetState.sendOnTrip(state, { postcardId: 'bcn-park-guell' });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.state.travel_energy, 0);

  state = PetState.normalizeState({ ...state, travel_energy: 3 });
  const trip1 = PetState.sendOnTrip(state, { postcardId: 'bcn-park-guell' });
  assert.equal(trip1.ok, true);
  assert.equal(trip1.state.travel_energy, 0);
  assert.ok(trip1.state.postcards.includes('bcn-park-guell'));
  assert.equal(trip1.state.unlocked_scenes.includes('park_guell'), false);
  assert.ok(trip1.postcard);
  assert.equal(trip1.postcard.city, 'barcelona');
  assert.match(trip1.postcard.image, /Facts_Portal\/Park_Guell\/img\/card-1\.webp/);
  assert.ok(trip1.postcard.story);
  assert.ok(trip1.postcard.questions.length >= 1);
  assert.ok(trip1.postcard.factsUrl);

  state = PetState.normalizeState({ ...trip1.state, travel_energy: 2 });
  const stillBlocked = PetState.sendOnTrip(state);
  assert.equal(stillBlocked.ok, false);
  assert.equal(stillBlocked.state.travel_energy, 2);

  state = PetState.normalizeState({ ...trip1.state, travel_energy: 3 });
  const trip2 = PetState.sendOnTrip(state, { postcardId: 'bcn-sagrada' });
  assert.equal(trip2.ok, true);
  assert.equal(trip2.state.travel_energy, 0);
  assert.ok(trip2.state.unlocked_scenes.includes('park_guell'));
  assert.equal(trip2.unlockedScene, 'park_guell');

  const parisReady = PetState.normalizeState({
    ...trip2.state,
    travel_energy: 6,
    postcards: ['paris-mona']
  });
  const parisTrip = PetState.sendOnTrip(parisReady, { postcardId: 'paris-food' });
  assert.ok(parisTrip.state.unlocked_scenes.includes('paris'));

  const londonReady = PetState.normalizeState({
    ...parisTrip.state,
    travel_energy: 3,
    postcards: parisTrip.state.postcards.concat(['london-bus'])
  });
  const londonTrip = PetState.sendOnTrip(londonReady, { postcardId: 'london-ben' });
  assert.ok(londonTrip.state.unlocked_scenes.includes('london'));
  assert.match(londonTrip.postcard.image, /london-bg\.webp/);
});

test('shop checkout math is zero-punishment and decorations stay owned', () => {
  let state = PetState.normalizeState({ coins: 30, traits: { curious: 0, clever: 0, kind: 0 } });
  const snack = PetState.shopItem('churros');
  assert.equal(snack.price, 8);

  const challenge = PetState.makeCheckoutChallenge(snack, { kind: 'altogether', extraPrice: 5 });
  assert.equal(challenge.prompt.includes('altogether') || challenge.prompt.includes('Altogether'), true);
  assert.equal(challenge.answer, 13);

  const wrong = PetState.answerCheckout(state, snack, challenge, 9);
  assert.equal(wrong.ok, false);
  assert.equal(wrong.state.coins, 30);
  assert.match(wrong.hint, /Good try! Have another look!|Let's look again!|Let’s look again!/);

  const right = PetState.answerCheckout(state, snack, challenge, 13);
  assert.equal(right.ok, true);
  assert.equal(right.state.coins, 30 - 8 + 2);
  assert.equal(right.state.traits.clever, 1);
  assert.ok(right.state.items.includes('churros'));

  const change = PetState.makeCheckoutChallenge(PetState.shopItem('paris_beret'), { kind: 'change', paid: 20 });
  assert.equal(change.answer, 20 - PetState.shopItem('paris_beret').price);

  state = PetState.buyItem(right.state, 'flower_pot', { skipCheckout: true }).state;
  assert.ok(state.decorations.includes('flower_pot'));
  const placed = PetState.toggleDecoration(state, 'flower_pot');
  assert.equal(placed.decorations.includes('flower_pot'), true);
  const hidden = PetState.toggleDecoration(placed, 'flower_pot', { hide: true });
  assert.equal(PetState.isDecorationPlaced(hidden, 'flower_pot'), false);
  assert.ok(hidden.items.includes('flower_pot') || hidden.decorations.includes('flower_pot') || PetState.ownsDecoration(hidden, 'flower_pot'));
});

test('growth stages rise with intimacy and never drop', () => {
  assert.equal(PetState.stageFromLevel(1), 'baby_chick');
  assert.equal(PetState.stageFromLevel(2), 'little_explorer');
  assert.equal(PetState.stageFromLevel(3), 'world_traveler');
  assert.equal(PetState.stageFromLevel(4), 'super_parakeet');
  assert.equal(PetState.stageFromXp(0), 'baby_chick');
  assert.equal(PetState.stageFromXp(25), 'little_explorer');
  assert.equal(PetState.stageFromXp(50), 'world_traveler');
  assert.equal(PetState.stageFromXp(75), 'super_parakeet');
  assert.equal(PetState.stageTitle('baby_chick'), 'Baby Chick');
  assert.equal(PetState.stageTitle('super_parakeet'), 'Super Parakeet');

  const grown = PetState.normalizeState({ intimacy_xp: 80, stage: 'baby_chick' });
  assert.equal(grown.stage, 'super_parakeet');
  const merged = PetState.mergeStates(
    PetState.normalizeState({ intimacy_xp: 10, stage: 'baby_chick' }),
    PetState.normalizeState({ intimacy_xp: 50, stage: 'world_traveler' })
  );
  assert.equal(merged.stage, 'world_traveler');
});

test('V2 JSON backup export and restore keep every collection field', () => {
  const state = PetState.normalizeState({
    pet_name: 'Paco',
    coins: 44,
    intimacy_xp: 50,
    travel_energy: 5,
    current_scene: 'paris',
    unlocked_scenes: ['barcelona_balcony', 'paris'],
    postcards: ['paris-mona', 'paris-food'],
    stickers: ['baguette'],
    decorations: ['mini_kite'],
    items: ['barcelona_hat', 'paris_beret', 'mini_kite'],
    traits: { curious: 3, clever: 4, kind: 5 },
    equipped_accessory: 'paris_beret'
  });
  const backup = PetState.backupPayload(state, Date.parse('2026-12-24T00:00:00.000Z'));
  assert.equal(backup.schema, 'may-paco-backup-v2');
  assert.equal(backup.pet.travel_energy, 5);
  assert.equal(backup.pet.current_scene, 'paris');
  assert.deepEqual(backup.pet.unlocked_scenes.slice().sort(), ['barcelona_balcony', 'paris']);
  assert.deepEqual(backup.pet.postcards.slice().sort(), ['paris-food', 'paris-mona']);
  assert.deepEqual(backup.pet.traits, { curious: 3, clever: 4, kind: 5 });
  assert.equal(backup.pet.stage, 'world_traveler');
  assert.equal(backup.pet.equipped_accessory, 'paris_beret');

  const restored = PetState.validateBackup(backup);
  assert.equal(restored.ok, true);
  assert.equal(restored.state.travel_energy, 5);
  assert.ok(restored.state.postcards.includes('paris-mona'));

  const v1 = PetState.validateBackup({
    schema: 'may-paco-backup-v1',
    pet: { pet_id: 'may-paco', coins: 22, intimacy_xp: 5, items: ['barcelona_hat'] }
  });
  assert.equal(v1.ok, true);
  assert.equal(v1.state.coins, 22);
  assert.deepEqual(v1.state.unlocked_scenes, ['barcelona_balcony']);
  assert.equal(PetState.validateBackup({ schema: 'other', pet: state }).ok, false);
  assert.equal(PetState.validateBackup({ pet: { travel_energy: 'lots' } }).ok, false);
});

test('postcard catalog reuses Facts Portal art and London scene art', () => {
  const cards = PetState.POSTCARDS;
  assert.ok(cards.length >= 6);
  const barcelona = cards.filter((card) => card.city === 'barcelona');
  const paris = cards.filter((card) => card.city === 'paris');
  const london = cards.filter((card) => card.city === 'london');
  assert.ok(barcelona.length >= 2);
  assert.ok(paris.length >= 2);
  assert.ok(london.length >= 2);
  for (const card of barcelona) {
    assert.match(card.image, /Facts_Portal\//);
    assert.equal(fs.existsSync(path.join(root, 'Parakeet_Pet', card.image)), true, card.image);
  }
  for (const card of paris) {
    assert.equal(fs.existsSync(path.join(root, 'Parakeet_Pet', card.image)), true, card.image);
  }
  for (const card of london) {
    assert.match(card.image, /london-bg\.webp/);
  }
  assert.ok(PetState.STICKERS.some((item) => item.city === 'barcelona'));
  assert.ok(PetState.STICKERS.some((item) => item.city === 'paris'));
  assert.ok(PetState.STICKERS.some((item) => item.city === 'london'));
});

test('caring for Paco only adds Kind and never reduces traits', () => {
  const start = PetState.normalizeState({ traits: { curious: 2, clever: 2, kind: 1 } });
  const next = PetState.addTrait(start, 'kind', 1);
  assert.deepEqual(next.traits, { curious: 2, clever: 2, kind: 2 });
  const again = PetState.addTrait(next, 'kind', -4);
  assert.equal(again.traits.kind, 2);
});

test('postcard quiz coins are awarded only once per question', () => {
  let state = PetState.normalizeState({
    coins: 20,
    postcards: ['bcn-park-guell'],
    traits: { curious: 0, clever: 0, kind: 0 }
  });
  const first = PetState.answerPostcard(state, 'bcn-park-guell', 0, 'El Drac');
  assert.equal(first.ok, true);
  assert.equal(first.bonus, 4);
  assert.equal(first.state.coins, 24);
  assert.ok(first.state.answered_quizzes.includes('bcn-park-guell:0'));
  assert.ok(first.state.items.includes('quiz:bcn-park-guell:0'));

  const replay = PetState.answerPostcard(first.state, 'bcn-park-guell', 0, 'El Drac');
  assert.equal(replay.ok, true);
  assert.equal(replay.bonus, 0);
  assert.equal(replay.replay, true);
  assert.equal(replay.state.coins, 24);

  const merged = PetState.mergeStates(
    first.state,
    PetState.normalizeState({
      coins: 10,
      items: ['barcelona_hat', 'quiz:paris-mona:0'],
      answered_quizzes: ['paris-mona:0'],
      updated_at: '2026-12-24T18:00:00.000Z'
    })
  );
  assert.ok(merged.answered_quizzes.includes('bcn-park-guell:0'));
  assert.ok(merged.answered_quizzes.includes('paris-mona:0'));
  assert.ok(merged.items.includes('quiz:bcn-park-guell:0'));
  assert.ok(merged.items.includes('quiz:paris-mona:0'));
});

test('shop altogether checkout builds a real two-item or double-quantity sum', () => {
  const apple = PetState.shopItem('apple');
  const challenge = PetState.makeCheckoutChallenge(apple, { kind: 'altogether' });
  assert.match(challenge.prompt, /altogether/i);
  assert.notEqual(challenge.answer, apple.price);
  assert.ok(challenge.answer > apple.price);
  assert.equal(challenge.answer, challenge.price + challenge.extraPrice);

  const beret = PetState.makeCheckoutChallenge(PetState.shopItem('paris_beret'), { kind: 'altogether' });
  assert.notEqual(beret.answer, PetState.shopItem('paris_beret').price);
  assert.ok(beret.prompt.includes('paris') || beret.prompt.includes('Paris') || beret.prompt.includes('Beret') || beret.extraPrice > 0);
});

test('learning rounds grant intimacy XP and no longer dump every sticker at once', () => {
  const storage = PetState.memoryStorage();
  const store = PetState.createPetStore({ storage, fetch: async () => { throw new Error('offline'); } });
  PetRewards.setStore(store);
  const first = PetRewards.awardRound('word-match', 'Word Match round');
  assert.equal(first.intimacy_xp, 15);
  assert.equal(first.coins, 30);
  assert.equal(first.travel_energy, 1);
  assert.deepEqual(first.stickers, []);
  const second = PetRewards.awardRound('smart-blocks', 'Smart Blocks round');
  assert.equal(second.intimacy_xp, 30);
  assert.equal(second.intimacy_level, 2);
  PetRewards.setStore(null);
});

test('city trips drop stickers that match the postcard city', () => {
  let state = PetState.normalizeState({ travel_energy: 3, stickers: [] });
  const trip = PetState.sendOnTrip(state, { postcardId: 'paris-mona' });
  assert.equal(trip.ok, true);
  assert.equal(trip.postcard.city, 'paris');
  assert.ok(trip.state.stickers.length >= 1);
  trip.state.stickers.forEach((id) => {
    const sticker = PetState.STICKERS.find((item) => item.id === id);
    assert.equal(sticker.city, 'paris');
  });

  state = PetState.normalizeState({ ...trip.state, travel_energy: 3 });
  const london = PetState.sendOnTrip(state, { postcardId: 'london-bus' });
  london.state.stickers.forEach((id) => {
    const sticker = PetState.STICKERS.find((item) => item.id === id);
    assert.ok(sticker.city === 'paris' || sticker.city === 'london');
  });
  assert.ok(london.state.stickers.some((id) => PetState.STICKERS.find((item) => item.id === id).city === 'london'));
});

test('daily mini-quests reset by local date, stay gentle, and merge by set-union', () => {
  const day = PetState.localDateKey(new Date('2026-12-24T12:00:00'));
  let state = PetState.defaultState();
  assert.equal(PetState.dailyQuestState(state, new Date('2026-12-24T12:00:00')).complete, false);
  state = PetState.markDailyQuest(state, 'learn', new Date('2026-12-24T12:00:00'));
  state = PetState.markDailyQuest(state, 'postcard', new Date('2026-12-24T12:00:00'));
  state = PetState.markDailyQuest(state, 'care', new Date('2026-12-24T12:00:00'));
  const ready = PetState.dailyQuestState(state, new Date('2026-12-24T12:00:00'));
  assert.equal(ready.complete, true);
  const claimed = PetState.claimDailyQuests(state, new Date('2026-12-24T12:00:00'));
  assert.equal(claimed.ok, true);
  assert.equal(claimed.state.coins, 26);
  assert.equal(claimed.state.intimacy_xp, 8);
  const again = PetState.claimDailyQuests(claimed.state, new Date('2026-12-24T12:00:00'));
  assert.equal(again.ok, false);

  const nextDay = PetState.dailyQuestState(claimed.state, new Date('2026-12-25T09:00:00'));
  assert.equal(nextDay.complete, false);
  assert.equal(nextDay.claimed, false);

  const merged = PetState.mergeStates(
    claimed.state,
    PetState.markDailyQuest(PetState.defaultState(), 'learn', new Date('2026-12-24T12:00:00'))
  );
  assert.ok(merged.items.includes(`quest:${day}:learn`));
  assert.ok(merged.items.includes(`quest:${day}:claimed`));
});

test('late-game shop stories stay locked until all nine postcards are collected', () => {
  const locked = PetState.buyItem(PetState.normalizeState({ coins: 80 }), 'story_balcony_moon', { skipCheckout: true });
  assert.equal(locked.ok, false);
  const open = PetState.normalizeState({
    coins: 80,
    postcards: PetState.POSTCARDS.map((card) => card.id)
  });
  assert.equal(PetState.allPostcardsCollected(open), true);
  const bought = PetState.buyItem(open, 'story_balcony_moon', { skipCheckout: true });
  assert.equal(bought.ok, true);
  assert.ok(bought.state.unlocked_stories.includes('story_balcony_moon'));
  assert.ok(PetState.SHOP.some((item) => item.id === 'autumn_garland'));
  assert.ok(PetState.SHOP.some((item) => item.id === 'winter_snow_globe'));
  assert.ok(PetState.SHOP.some((item) => item.id === 'spring_blossom'));
});

test('daily feed cap rewards three snacks, then stays free with no XP or Kind', () => {
  const day = new Date('2026-12-24T12:00:00');
  let state = PetState.normalizeState({ coins: 20, intimacy_xp: 0, happiness: 80, traits: { curious: 0, clever: 0, kind: 0 } });
  for (let i = 0; i < 3; i += 1) {
    const fed = PetState.applyCare(state, 'feed', { food: i === 1 ? 'seeds' : 'apple', date: day });
    assert.equal(fed.ok, true);
    assert.equal(fed.rewarded, true);
    assert.equal(fed.coins_delta, -5);
    assert.equal(fed.xp_delta, 5);
    assert.equal(fed.kind_delta, 1);
    state = fed.state;
  }
  assert.equal(state.coins, 5);
  assert.equal(state.intimacy_xp, 15);
  assert.equal(state.traits.kind, 3);
  assert.equal(PetState.careCount(state, 'feed', day), 3);
  assert.equal(PetState.careHint(state, 'feed', day), 'Full!');

  const extra = PetState.applyCare(state, 'feed', { food: 'apple', date: day });
  assert.equal(extra.ok, true);
  assert.equal(extra.rewarded, false);
  assert.equal(extra.coins_delta, 0);
  assert.equal(extra.xp_delta, 0);
  assert.equal(extra.kind_delta, 0);
  assert.equal(extra.speech, 'I am nicely full for today!');
  assert.equal(extra.state.coins, 5);
  assert.equal(extra.state.intimacy_xp, 15);
  assert.equal(extra.state.traits.kind, 3);
  assert.equal(PetState.careCount(extra.state, 'feed', day), 3);

  const broke = PetState.normalizeState({ ...extra.state, coins: 0 });
  const freeWhenBroke = PetState.applyCare(broke, 'feed', { food: 'seeds', date: day });
  assert.equal(freeWhenBroke.ok, true);
  assert.equal(freeWhenBroke.rewarded, false);
  assert.equal(freeWhenBroke.state.coins, 0);
  assert.equal(freeWhenBroke.speech, 'I am nicely full for today!');
});

test('daily pet and play caps keep animation-ready extras with no XP or Kind', () => {
  const day = new Date('2026-12-24T15:00:00');
  let state = PetState.normalizeState({ intimacy_xp: 0, happiness: 70, traits: { curious: 0, clever: 0, kind: 0 } });
  for (let i = 0; i < 3; i += 1) {
    const pet = PetState.applyCare(state, 'pet', { date: day });
    assert.equal(pet.rewarded, true);
    assert.equal(pet.xp_delta, 4);
    assert.equal(pet.kind_delta, 1);
    state = pet.state;
  }
  assert.equal(state.intimacy_xp, 12);
  assert.equal(state.traits.kind, 3);
  assert.equal(PetState.careHint(state, 'pet', day), 'Cuddles!');
  const extraPet = PetState.applyCare(state, 'pet', { date: day });
  assert.equal(extraPet.ok, true);
  assert.equal(extraPet.rewarded, false);
  assert.equal(extraPet.xp_delta, 0);
  assert.equal(extraPet.kind_delta, 0);
  assert.equal(extraPet.state.intimacy_xp, 12);
  assert.equal(extraPet.state.traits.kind, 3);
  assert.match(extraPet.speech, /cuddle/i);

  for (let i = 0; i < 3; i += 1) {
    const played = PetState.applyCare(state, 'play', { date: day });
    assert.equal(played.rewarded, true);
    assert.equal(played.xp_delta, 6);
    state = played.state;
  }
  assert.equal(state.intimacy_xp, 30);
  assert.equal(state.traits.kind, 6);
  assert.equal(PetState.careHint(state, 'play', day), 'Playtime!');
  const extraPlay = PetState.applyCare(state, 'play', { date: day });
  assert.equal(extraPlay.ok, true);
  assert.equal(extraPlay.rewarded, false);
  assert.equal(extraPlay.xp_delta, 0);
  assert.equal(extraPlay.kind_delta, 0);
  assert.equal(extraPlay.sprite, 'excited');
  assert.equal(extraPlay.state.intimacy_xp, 30);
  assert.equal(extraPlay.state.traits.kind, 6);
});

test('daily care caps reset on the next local day and merge by set-union', () => {
  const today = new Date('2026-12-24T18:00:00');
  const tomorrow = new Date('2026-12-25T09:00:00');
  let iphone = PetState.defaultState();
  iphone = PetState.applyCare(iphone, 'feed', { food: 'apple', date: today }).state;
  iphone = PetState.applyCare(iphone, 'feed', { food: 'seeds', date: today }).state;
  iphone = PetState.applyCare(iphone, 'pet', { date: today }).state;

  let ipad = PetState.defaultState();
  ipad = PetState.applyCare(ipad, 'feed', { food: 'apple', date: today }).state;
  ipad = PetState.applyCare(ipad, 'play', { date: today }).state;
  ipad = PetState.applyCare(ipad, 'play', { date: today }).state;

  const merged = PetState.mergeStates(iphone, ipad);
  const day = PetState.localDateKey(today);
  assert.equal(PetState.careCount(merged, 'feed', today), 2);
  assert.equal(PetState.careCount(merged, 'pet', today), 1);
  assert.equal(PetState.careCount(merged, 'play', today), 2);
  assert.ok(merged.items.includes(`care:${day}:feed:1`));
  assert.ok(merged.items.includes(`care:${day}:feed:2`));
  assert.ok(merged.items.includes(`care:${day}:pet:1`));
  assert.ok(merged.items.includes(`care:${day}:play:1`));
  assert.ok(merged.items.includes(`care:${day}:play:2`));
  assert.equal(PetState.isMetaItem(`care:${day}:feed:1`), true);

  assert.equal(PetState.careCount(merged, 'feed', tomorrow), 0);
  assert.equal(PetState.remainingCare(merged, 'feed', tomorrow), 3);
  const nextFeed = PetState.applyCare(merged, 'feed', { food: 'apple', date: tomorrow });
  assert.equal(nextFeed.rewarded, true);
  assert.equal(nextFeed.coins_delta, -5);
  assert.equal(PetState.careCount(nextFeed.state, 'feed', tomorrow), 1);
  assert.equal(PetState.careCount(nextFeed.state, 'feed', today), 2);
});

test('Paco care buttons stay labelled with remaining rewards and idle motion CSS is present', () => {
  const html = read('Parakeet_Pet/index.html');
  const css = read('Parakeet_Pet/pet.css');
  const js = read('Parakeet_Pet/pet.js');
  assert.match(html, /Feed · 3\/3/);
  assert.match(html, /scene-ambient/);
  assert.match(html, /scene-fx/);
  assert.match(read('shared/pet_state.js'), /I am nicely full for today!/);
  assert.match(js, /applyCare/);
  assert.match(js, /prefers-reduced-motion/);
  assert.match(css, /idle-breathe/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /is-feeding/);
  assert.match(css, /is-petting/);
  assert.match(css, /is-playing/);
  assert.match(css, /is-dozing/);
});

test('V2 polish HUD, locked masks, and accessory art stay on the pet page', () => {
  const html = read('Parakeet_Pet/index.html');
  const css = read('Parakeet_Pet/pet.css');
  const js = read('Parakeet_Pet/pet.js');
  assert.match(html, /hud-capsule/);
  assert.match(html, /speech-tts/);
  assert.match(html, /Daily Mini-Quests/);
  assert.match(html, /id="sync-pill"/);
  assert.match(css, /aspect-ratio:\s*16\s*\/\s*10/);
  assert.match(css, /object-fit:\s*cover/);
  assert.match(css, /min-width:\s*768px/);
  assert.match(js, /Mystery postcard/);
  assert.match(js, /accessory-beret/);
  assert.doesNotMatch(js, /🫐/);
  assert.doesNotMatch(html, /🫐/);
});

test('Paco mobile audio, three tabs, and learning-game anchors stay kid-ready', () => {
  const html = read('Parakeet_Pet/index.html');
  const css = read('Parakeet_Pet/pet.css');
  const js = read('Parakeet_Pet/pet.js');
  assert.match(html, /Learn &amp; Quests/);
  assert.match(html, /Travel &amp; Album/);
  assert.match(html, /Parent \/ More/);
  assert.match(html, /id="tab-learn"/);
  assert.match(html, /id="tab-travel"/);
  assert.match(html, /id="tab-shop"/);
  assert.doesNotMatch(html, /id="tab-care"/);
  assert.doesNotMatch(html, /id="tab-map"/);
  assert.doesNotMatch(html, /id="tab-stickers"/);
  assert.doesNotMatch(html, /id="tab-traits"/);
  assert.match(html, /<a class="jump-card" href="\.\.\/Words_Stories\/word_match\/index\.html">/);
  assert.match(html, /Rename Paco/);
  assert.match(js, /AudioContext|webkitAudioContext/);
  assert.match(js, /voiceschanged/);
  assert.match(js, /utter\.rate = 0\.95/);
  assert.match(js, /utter\.pitch = 1\.08/);
  assert.match(js, /Serena/);
  assert.match(css, /pointer-events:\s*none/);
  assert.match(css, /touch-action:\s*manipulation/);
  assert.match(css, /-webkit-tap-highlight-color/);
  assert.match(css, /\.jump-card:active/);
});

test('food reactions stay distinct and still respect the daily feed cap', () => {
  const day = new Date('2026-12-24T12:00:00');
  const apple = PetState.foodReaction('apple', true);
  const churro = PetState.foodReaction('churro', true);
  const lemon = PetState.foodReaction('lemon', true);
  assert.equal(apple.speech, 'Crisp and sweet! Yum!');
  assert.equal(churro.speech, 'Barcelona churro! Best treat ever!');
  assert.equal(lemon.speech, 'Whoa! Super sour! Brrr!');
  assert.equal(apple.motion, 'crunch');
  assert.equal(churro.motion, 'spin');
  assert.equal(lemon.motion, 'sour');

  let state = PetState.normalizeState({ coins: 20, intimacy_xp: 0, happiness: 80, traits: { curious: 0, clever: 0, kind: 0 } });
  const fedApple = PetState.applyCare(state, 'feed', { food: 'apple', date: day });
  assert.equal(fedApple.speech, 'Crisp and sweet! Yum!');
  const fedChurro = PetState.applyCare(fedApple.state, 'feed', { food: 'churro', date: day });
  assert.equal(fedChurro.speech, 'Barcelona churro! Best treat ever!');
  const fedLemon = PetState.applyCare(fedChurro.state, 'feed', { food: 'lemon', date: day });
  assert.equal(fedLemon.speech, 'Whoa! Super sour! Brrr!');
  assert.equal(PetState.careCount(fedLemon.state, 'feed', day), 3);
  const extra = PetState.applyCare(fedLemon.state, 'feed', { food: 'lemon', date: day });
  assert.equal(extra.rewarded, false);
  assert.equal(extra.speech, 'I am nicely full for today!');
  assert.equal(extra.state.coins, fedLemon.state.coins);
});

test('travel packing leaves Paco away, then mailbox return never strands May', () => {
  let state = PetState.normalizeState({ travel_energy: 3, coins: 20 });
  const blocked = PetState.departOnTrip(PetState.normalizeState({ travel_energy: 1 }), { snack: 'apple', charm: 'clover' });
  assert.equal(blocked.ok, false);

  const packed = PetState.departOnTrip(state, {
    snack: 'churro',
    charm: 'compass',
    postcardId: 'bcn-park-guell',
    now: Date.parse('2026-12-24T12:00:00.000Z')
  });
  assert.equal(packed.ok, true);
  assert.equal(packed.state.travel_energy, 0);
  assert.equal(PetState.isTraveling(packed.state), true);
  assert.equal(packed.city, 'barcelona');
  assert.equal(packed.state.postcards.includes('bcn-park-guell'), false);
  assert.equal(PetState.canDepart(packed.state), false);

  const waiting = PetState.maybeArriveFromTrip(packed.state, Date.parse('2026-12-24T12:00:10.000Z'));
  assert.equal(waiting.arrived, false);
  assert.equal(PetState.isTraveling(waiting.state), true);

  const called = PetState.arriveFromTrip(packed.state);
  assert.equal(called.ok, true);
  assert.equal(PetState.isTraveling(called.state), false);
  assert.equal(PetState.hasUnreadMail(called.state), true);
  assert.ok(called.state.postcards.includes('bcn-park-guell'));
  assert.ok(called.postcard);

  const opened = PetState.openMailbox(called.state);
  assert.equal(opened.ok, true);
  assert.equal(PetState.hasUnreadMail(opened.state), false);
  assert.equal(opened.postcard.id, 'bcn-park-guell');

  const timed = PetState.departOnTrip(PetState.normalizeState({ ...opened.state, travel_energy: 3 }), {
    snack: 'apple',
    charm: 'mosaic',
    postcardId: 'bcn-sagrada',
    now: Date.parse('2026-12-24T13:00:00.000Z')
  });
  const auto = PetState.maybeArriveFromTrip(timed.state, Date.parse('2026-12-24T13:00:26.000Z'));
  assert.equal(auto.arrived, true);
  assert.equal(PetState.hasUnreadMail(auto.state), true);

  const storage = PetState.memoryStorage();
  const store = PetState.createPetStore({ storage, fetch: async () => { throw new Error('offline'); } });
  store.save(PetState.normalizeState({ travel_energy: 3, coins: 20 }));
  const flying = PetState.departOnTrip(store.load(), { snack: 'seeds', charm: 'clover', postcardId: 'paris-mona', now: Date.now() });
  store.save(flying.state);
  PetRewards.setStore(store);
  const afterGame = PetRewards.awardRound('word-match', 'Word Match round');
  assert.equal(PetState.isTraveling(afterGame), false);
  assert.equal(PetState.hasUnreadMail(afterGame), true);
  PetRewards.setStore(null);
});

test('hands-on play markup keeps drag food, rubbing, catch game, packing, and unstretched sprites', () => {
  const html = read('Parakeet_Pet/index.html');
  const css = read('Parakeet_Pet/pet.css');
  const js = read('Parakeet_Pet/pet.js');
  assert.match(html, /data-food="apple"/);
  assert.match(html, /data-food="churro"/);
  assert.match(html, /data-food="lemon"/);
  assert.match(html, /Pack Paco's Backpack/);
  assert.match(html, /Fly Away!/);
  assert.match(html, /Call Paco Home/);
  assert.match(html, /id="mail-box"/);
  assert.match(html, /id="catch-layer"/);
  assert.match(html, /id="game-exit"/);
  assert.match(js, /pointerdown/);
  assert.match(js, /startCatchGame/);
  assert.match(js, /Crisp and sweet! Yum!|foodReaction|applyCare/);
  assert.match(css, /\.pet-sprite[\s\S]*object-fit:\s*contain/);
  assert.match(css, /\.travel-flight img[\s\S]*object-fit:\s*contain/);
  assert.match(css, /aspect-ratio:\s*1\s*\/\s*1/);
  assert.match(css, /touch-action:\s*none/);
});

test('shop change checkout always pays more than the item price', () => {
  const snow = PetState.shopItem('winter_snow_globe');
  assert.equal(snow.price, 32);

  const generated = PetState.makeCheckoutChallenge(snow, { kind: 'change' });
  assert.ok(generated.paid > 32, `32-coin item paid ${generated.paid}`);
  assert.ok(generated.answer > 0);
  assert.equal(generated.answer, generated.paid - generated.price);
  assert.match(generated.prompt, new RegExp(`You pay ${generated.paid} coins`));

  const equalPaid = PetState.makeCheckoutChallenge(snow, { kind: 'change', paid: 32 });
  assert.ok(equalPaid.paid > 32);
  assert.ok(equalPaid.answer > 0);

  const tooSmall = PetState.makeCheckoutChallenge(snow, { kind: 'change', paid: 20 });
  assert.ok(tooSmall.paid > 32);
  assert.ok(tooSmall.answer > 0);

  const pricedItems = PetState.SHOP.concat(PetState.STORIES).filter((item) => item.price > 10);
  assert.ok(pricedItems.length >= 6);
  for (const item of pricedItems) {
    const challenge = PetState.makeCheckoutChallenge(item, { kind: 'change', paid: 20 });
    assert.ok(challenge.paid > item.price, `${item.id} paid ${challenge.paid} for price ${item.price}`);
    assert.ok(challenge.answer > 0, `${item.id} change ${challenge.answer}`);
    assert.notEqual(challenge.paid, item.price);
  }
});

test('reset helper restores the clean initial Paco state and overwrites cloud without merging', async () => {
  const rich = PetState.normalizeState({
    pet_name: 'Sunny',
    coins: 88,
    intimacy_xp: 90,
    happiness: 99,
    travel_energy: 7,
    current_scene: 'paris',
    unlocked_scenes: ['barcelona_balcony', 'park_guell', 'paris'],
    postcards: ['bcn-park-guell', 'paris-mona'],
    stickers: ['gaudi-dragon', 'mona-lisa'],
    decorations: ['flower_pot'],
    items: ['barcelona_hat', 'paris_beret', 'flower_pot', 'care:2026-12-24:feed:1', 'trip:away', 'mail:pending'],
    traits: { curious: 4, clever: 5, kind: 6 },
    last_checkin_date: '2026-12-24',
    equipped_accessory: 'paris_beret'
  });

  const clean = PetState.resetState(rich);
  assert.equal(clean.coins, 20);
  assert.equal(clean.intimacy_xp, 0);
  assert.equal(clean.intimacy_level, 1);
  assert.equal(clean.happiness, 80);
  assert.equal(clean.travel_energy, 0);
  assert.equal(clean.stage, 'baby_chick');
  assert.equal(clean.pet_name, 'Paco');
  assert.deepEqual(clean.postcards, []);
  assert.deepEqual(clean.stickers, []);
  assert.deepEqual(clean.decorations, []);
  assert.deepEqual(clean.unlocked_scenes, ['barcelona_balcony']);
  assert.equal(clean.current_scene, 'barcelona_balcony');
  assert.equal(PetState.isTraveling(clean), false);
  assert.equal(PetState.hasUnreadMail(clean), false);
  assert.equal(PetState.careCount(clean, 'feed', new Date('2026-12-24T12:00:00')), 0);
  assert.equal(clean.items.includes('paris_beret'), false);
  assert.equal(clean.last_checkin_date, null);

  const storage = PetState.memoryStorage();
  const patches = [];
  const store = PetState.createPetStore({
    storage,
    fetch: async (url, opts) => {
      const method = (opts && opts.method) || 'GET';
      if (method === 'PATCH' || method === 'POST') {
        const body = JSON.parse(opts.body);
        patches.push({ method, url: String(url), body });
        return { ok: true, json: async () => [body] };
      }
      return {
        ok: true,
        json: async () => [rich]
      };
    }
  });
  store.save(rich);
  const reset = await store.resetProgress();
  assert.equal(reset.coins, 20);
  assert.equal(store.load().coins, 20);
  assert.equal(store.load().intimacy_xp, 0);
  assert.deepEqual(store.load().postcards, []);
  assert.equal(PetState.isTraveling(store.load()), false);
  assert.ok(patches.length >= 1);
  const written = patches.map((entry) => entry.body).find((body) => body && Array.isArray(body.postcards) && body.coins === 20);
  assert.ok(written, 'reset must overwrite may_pet_state');
  assert.equal(written.pet_id, 'may-paco');
  assert.equal(written.coins, 20);
  assert.equal(written.intimacy_xp, 0);
  assert.equal(written.travel_energy, 0);
  assert.deepEqual(written.postcards, []);
  assert.deepEqual(written.stickers, []);
  assert.equal(written.items.includes('paris_beret'), false);
  assert.equal(written.items.includes('trip:away'), false);
  assert.equal(written.items.includes('mail:pending'), false);

  const mergedWouldKeep = PetState.mergeStates(reset, rich);
  assert.equal(mergedWouldKeep.coins, 88);
  assert.equal(store.load().coins, 20);
});

test('Paco UX keeps one food tray, clickable unavailable buttons, and a reset confirmation', () => {
  const html = read('Parakeet_Pet/index.html');
  const css = read('Parakeet_Pet/pet.css');
  const js = read('Parakeet_Pet/pet.js');

  assert.doesNotMatch(html, /id="snack-row"/);
  assert.doesNotMatch(html, /id="feed-apple"/);
  assert.doesNotMatch(html, /id="feed-seeds"/);
  assert.match(html, /id="food-tray"/);
  assert.match(html, /data-food="churro"/);
  assert.match(html, /data-food="lemon"/);
  assert.match(html, /Reset Data/);
  assert.match(html, /Confirm Reset/);
  assert.match(html, /id="reset-overlay"/);

  assert.match(js, /aria-disabled/);
  assert.match(js, /Paco is flying right now/);
  assert.match(js, /Collect 3 travel energy first|Collect 3 Travel Energy/);
  assert.match(css, /\[aria-disabled="true"\]/);
  assert.match(css, /opacity:\s*0\.[0-4]/);

  const feedFn = js.slice(js.indexOf('function feed('), js.indexOf('function petTickle('));
  assert.doesNotMatch(feedFn, /foodTray\.hidden = true/);
  const feedClick = js.slice(js.lastIndexOf("getElementById('feed-btn')"), js.lastIndexOf("getElementById('feed-btn')") + 420);
  assert.match(feedClick, /isTraveling/);

  const travelQuick = js.slice(js.lastIndexOf("getElementById('travel-quick')"), js.lastIndexOf("getElementById('travel-quick')") + 700);
  assert.match(travelQuick, /isTraveling/);
  const travelIdx = travelQuick.indexOf('isTraveling');
  const energyIdx = travelQuick.search(/canTravel|Travel Energy|travel energy/);
  assert.ok(travelIdx >= 0 && energyIdx >= 0 && travelIdx < energyIdx);

  assert.match(js, /catchGame\.moved|tapHop|hopToward/);
  assert.match(css, /is-playing-game[\s\S]{0,180}scene-identity|scene-identity[\s\S]{0,80}is-playing-game/);
  assert.match(css, /is-playing-game[\s\S]{0,220}pet-hit|catch-controls[\s\S]{0,220}bottom/);
});
