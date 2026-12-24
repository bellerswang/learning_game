(function (root) {
    'use strict';

    const PET_ID = 'may-paco';
    const STORAGE_KEY = 'may-paco-state-v1';
    const MUTE_KEY = 'may-paco-muted';
    const XP_PER_LEVEL = 25;
    const FEED_COST = 5;
    const CHECKIN_COINS = 15;
    const TRAVEL_COST = 3;
    const ROUND_COINS = 10;
    const CHECKOUT_BONUS_COINS = 2;
    const POSTCARD_BONUS_COINS = 4;
    const SLEEP_AFTER_MS = 48 * 60 * 60 * 1000;
    const SUPABASE_URL = 'https://bcvtxmlzdqqmwmxntqoi.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_QuPDnIuCaC9-dGv6TrT_qA_yV_HjfGS';
    const DEFAULT_ITEMS = ['barcelona_hat'];
    const DEFAULT_SCENES = ['barcelona_balcony'];
    const DEFAULT_TRAITS = { curious: 0, clever: 0, kind: 0 };
    const BACKUP_SCHEMAS = ['may-paco-backup-v1', 'may-paco-backup-v2'];

    const SCENES = [
        { id: 'barcelona_balcony', city: 'barcelona', title: 'Barcelona Balcony', image: 'assets/room-bg.webp', unlockCity: null, unlockCount: 0 },
        { id: 'park_guell', city: 'barcelona', title: 'Park Güell', image: 'assets/park-guell-bg.webp', unlockCity: 'barcelona', unlockCount: 2 },
        { id: 'paris', city: 'paris', title: 'Paris', image: 'assets/paris-bg.webp', unlockCity: 'paris', unlockCount: 2 },
        { id: 'london', city: 'london', title: 'London', image: 'assets/london-bg.webp', unlockCity: 'london', unlockCount: 2 }
    ];

    const POSTCARDS = [
        {
            id: 'bcn-park-guell',
            city: 'barcelona',
            title: 'Park Güell dragon',
            image: '../Facts_Portal/Park_Guell/img/card-1.webp',
            factsUrl: '../Facts_Portal/Park_Guell/index.html',
            sticker: 'gaudi-dragon',
            story: 'Paco flew to Park Güell in Barcelona. He saw a colourful mosaic lizard called El Drac. The broken tiles shone in the sun. Paco chirped, "What a bright park!"',
            questions: [
                { prompt: 'What is the mosaic lizard called?', choices: ['El Drac', 'Big Ben', 'A red bus'], answer: 'El Drac' },
                { prompt: 'Where is Park Güell?', choices: ['Barcelona', 'London', 'Paris'], answer: 'Barcelona' }
            ]
        },
        {
            id: 'bcn-sagrada',
            city: 'barcelona',
            title: 'Sagrada Família towers',
            image: '../Facts_Portal/Sagrada_Familia/img/card-1.webp',
            factsUrl: '../Facts_Portal/Sagrada_Familia/index.html',
            sticker: 'sagrada',
            story: 'Paco visited the Sagrada Família. The tall towers looked like trees reaching up to the sky. Rainbow glass made the stone glow. Paco felt tiny and happy.',
            questions: [
                { prompt: 'What do the towers look like?', choices: ['Trees', 'Boats', 'Buses'], answer: 'Trees' }
            ]
        },
        {
            id: 'bcn-sant-pau',
            city: 'barcelona',
            title: 'Sant Pau gardens',
            image: '../Facts_Portal/Sant_Pau/img/card-1.webp',
            factsUrl: '../Facts_Portal/Sant_Pau/index.html',
            sticker: 'sant-pau',
            story: 'Paco found Sant Pau, a fairytale hospital with healing gardens. The buildings sparkled like a storybook castle. He rested under a warm Barcelona sky.',
            questions: [
                { prompt: 'What kind of place is Sant Pau?', choices: ['A fairytale hospital', 'A railway station', 'A football stadium'], answer: 'A fairytale hospital' }
            ]
        },
        {
            id: 'bcn-paella',
            city: 'barcelona',
            title: 'Paella by the village',
            image: '../Facts_Portal/Barcelona_Village_Food/img/paella.webp',
            factsUrl: '../Facts_Portal/Barcelona_Village_Food/index.html',
            sticker: 'paella',
            story: 'In the Spanish Village, Paco smelled warm paella. Rice, vegetables and sunshine filled the square. He sent May a tasty postcard from Barcelona.',
            questions: [
                { prompt: 'What food did Paco smell?', choices: ['Paella', 'Porridge', 'Ice lollies'], answer: 'Paella' }
            ]
        },
        {
            id: 'paris-mona',
            city: 'paris',
            title: 'Mona Lisa smile',
            image: '../Facts_Portal/Mona_Lisa/mona-lisa.webp',
            factsUrl: '../Facts_Portal/Mona_Lisa/index.html',
            sticker: 'mona-lisa',
            story: 'Paco flew to Paris and visited the Louvre. He looked at the Mona Lisa and her famous smile. The painting was quiet and gentle. Paco whispered, "Hello, Paris!"',
            questions: [
                { prompt: 'Where did Paco see the Mona Lisa?', choices: ['The Louvre in Paris', 'A beach in Spain', 'A park in London'], answer: 'The Louvre in Paris' },
                { prompt: 'What is famous about the painting?', choices: ['Her smile', 'A red bus', 'A mosaic dragon'], answer: 'Her smile' }
            ]
        },
        {
            id: 'paris-food',
            city: 'paris',
            title: 'A Paris taste',
            image: '../Facts_Portal/French_Food/assets/escargots.webp',
            factsUrl: '../Facts_Portal/French_Food/index.html',
            sticker: 'baguette',
            story: 'In Paris, Paco tried a tiny taste of French food. He saw escargots on a plate and smelled fresh bread. Paris felt busy, pretty and kind.',
            questions: [
                { prompt: 'Which city was Paco visiting?', choices: ['Paris', 'Barcelona', 'London'], answer: 'Paris' }
            ]
        },
        {
            id: 'paris-arc',
            city: 'paris',
            title: 'Eiffel Tower balcony',
            image: 'assets/paris-bg.webp',
            factsUrl: '../Facts_Portal/Arc_de_Triomphe/index.html',
            sticker: 'eiffel-charm',
            story: 'Paco stood on a Paris balcony and saw the Eiffel Tower. Later he flew past the Arc de Triomphe, a giant stone arch. He waved his wing at the city lights.',
            questions: [
                { prompt: 'What tower did Paco see?', choices: ['The Eiffel Tower', 'Big Ben', 'Sagrada Família'], answer: 'The Eiffel Tower' }
            ]
        },
        {
            id: 'london-bus',
            city: 'london',
            title: 'London red bus',
            image: 'assets/london-bg.webp',
            factsUrl: null,
            sticker: 'red-bus',
            story: 'Paco landed in a London park. A bright red bus rolled past the trees. He hopped on a balcony rail and watched the city go by.',
            questions: [
                { prompt: 'What colour was the London bus?', choices: ['Red', 'Green', 'Purple'], answer: 'Red' },
                { prompt: 'Where did Paco land?', choices: ['A London park', 'Park Güell', 'The Louvre'], answer: 'A London park' }
            ]
        },
        {
            id: 'london-ben',
            city: 'london',
            title: 'Big Ben chimes',
            image: 'assets/london-bg.webp',
            factsUrl: null,
            sticker: 'big-ben',
            story: 'Paco heard Big Ben chime across London. The clock tower stood tall beside the river. He counted the bongs and sent May a cloudy, cheerful postcard.',
            questions: [
                { prompt: 'What did Paco hear in London?', choices: ['Big Ben chime', 'A Spanish guitar', 'A Paris metro'], answer: 'Big Ben chime' }
            ]
        }
    ];

    const STICKERS = [
        { id: 'gaudi-dragon', city: 'barcelona', title: 'Gaudí Mosaic Dragon', emoji: '🐉' },
        { id: 'paella', city: 'barcelona', title: 'Paella', emoji: '🥘' },
        { id: 'sagrada', city: 'barcelona', title: 'Sagrada Towers', emoji: '⛪' },
        { id: 'sant-pau', city: 'barcelona', title: 'Sant Pau', emoji: '🏥' },
        { id: 'churros', city: 'barcelona', title: 'Churros', emoji: '🥖' },
        { id: 'baguette', city: 'paris', title: 'Baguette', emoji: '🥖' },
        { id: 'eiffel-charm', city: 'paris', title: 'Eiffel Charm', emoji: '🗼' },
        { id: 'mona-lisa', city: 'paris', title: 'Mona Lisa', emoji: '🖼️' },
        { id: 'red-bus', city: 'london', title: 'Red Bus', emoji: '🚌' },
        { id: 'big-ben', city: 'london', title: 'Big Ben', emoji: '🕰️' },
        { id: 'london-rain', city: 'london', title: 'London Raindrop', emoji: '☔' }
    ];

    const SHOP = [
        { id: 'apple', kind: 'snack', title: 'Apple', price: 5, emoji: '🍎' },
        { id: 'sunflower_seeds', kind: 'snack', title: 'Sunflower Seeds', price: 5, emoji: '🌾' },
        { id: 'churros', kind: 'snack', title: 'Churros', price: 8, emoji: '🥖' },
        { id: 'croissant', kind: 'snack', title: 'Croissant', price: 8, emoji: '🥐' },
        { id: 'barcelona_hat', kind: 'accessory', title: 'Barcelona Mosaic Hat', price: 0, emoji: '🎩' },
        { id: 'paris_beret', kind: 'accessory', title: 'Paris Beret', price: 15, emoji: '🫐' },
        { id: 'london_umbrella', kind: 'accessory', title: 'London Umbrella', price: 15, emoji: '☂️' },
        { id: 'flower_pot', kind: 'decoration', title: 'Flower Pot', price: 12, emoji: '🪴' },
        { id: 'star_fairy_lights', kind: 'decoration', title: 'Star Fairy Lights', price: 18, emoji: '✨' },
        { id: 'mini_kite', kind: 'decoration', title: 'Mini Kite', price: 14, emoji: '🪁' }
    ];

    const STAGE_TITLES = {
        baby_chick: 'Baby Chick',
        little_explorer: 'Little Explorer',
        world_traveler: 'World Traveler',
        super_parakeet: 'Super Parakeet'
    };

    function nowIso(now) {
        return new Date(now == null ? Date.now() : now).toISOString();
    }

    function localDateKey(date) {
        const d = date instanceof Date ? date : new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function clampInt(value, min, max, fallback) {
        const n = Number(value);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(min, Math.min(max, Math.round(n)));
    }

    function levelFromXp(xp) {
        const safe = Math.max(0, Math.floor(Number(xp) || 0));
        return 1 + Math.floor(safe / XP_PER_LEVEL);
    }

    function xpIntoLevel(xp) {
        return Math.max(0, Math.floor(Number(xp) || 0)) % XP_PER_LEVEL;
    }

    function xpProgress(xp) {
        return xpIntoLevel(xp) / XP_PER_LEVEL;
    }

    function stageFromLevel(level) {
        const n = Math.max(1, Math.floor(Number(level) || 1));
        if (n >= 4) return 'super_parakeet';
        if (n >= 3) return 'world_traveler';
        if (n >= 2) return 'little_explorer';
        return 'baby_chick';
    }

    function stageFromXp(xp) {
        return stageFromLevel(levelFromXp(xp));
    }

    function stageTitle(stage) {
        return STAGE_TITLES[stage] || STAGE_TITLES.baby_chick;
    }

    function uniqueIds(list) {
        const out = [];
        (list || []).forEach((item) => {
            const id = item && typeof item === 'object' ? String(item.id || '') : String(item || '');
            if (id && !out.includes(id)) out.push(id);
        });
        return out;
    }

    function unionIds(a, b) {
        return uniqueIds([].concat(a || [], b || []));
    }

    function parseList(value, fallback) {
        if (Array.isArray(value)) return uniqueIds(value);
        if (typeof value === 'string') {
            try {
                const parsed = JSON.parse(value);
                return Array.isArray(parsed) ? uniqueIds(parsed) : (fallback || []).slice();
            } catch (_) {
                return (fallback || []).slice();
            }
        }
        return (fallback || []).slice();
    }

    function parseItems(value) {
        const items = parseList(value, DEFAULT_ITEMS);
        DEFAULT_ITEMS.forEach((id) => {
            if (!items.includes(id)) items.unshift(id);
        });
        return items;
    }

    function parseTraits(value) {
        let raw = value;
        if (typeof raw === 'string') {
            try { raw = JSON.parse(raw); } catch (_) { raw = null; }
        }
        const src = raw && typeof raw === 'object' ? raw : {};
        return {
            curious: clampInt(src.curious, 0, 1000000, 0),
            clever: clampInt(src.clever, 0, 1000000, 0),
            kind: clampInt(src.kind, 0, 1000000, 0)
        };
    }

    function maxTraits(a, b) {
        const left = parseTraits(a);
        const right = parseTraits(b);
        return {
            curious: Math.max(left.curious, right.curious),
            clever: Math.max(left.clever, right.clever),
            kind: Math.max(left.kind, right.kind)
        };
    }

    function postcardById(id) {
        return POSTCARDS.find((card) => card.id === id) || null;
    }

    function shopItem(id) {
        return SHOP.find((item) => item.id === id) || null;
    }

    function sceneById(id) {
        return SCENES.find((scene) => scene.id === id) || SCENES[0];
    }

    function cityPostcardCount(state, city) {
        return (state.postcards || []).filter((id) => {
            const card = postcardById(id);
            return card && card.city === city;
        }).length;
    }

    function unlockedScenesFor(state) {
        const unlocked = uniqueIds(state.unlocked_scenes || DEFAULT_SCENES);
        if (!unlocked.includes('barcelona_balcony')) unlocked.unshift('barcelona_balcony');
        SCENES.forEach((scene) => {
            if (!scene.unlockCity) return;
            if (cityPostcardCount(state, scene.unlockCity) >= scene.unlockCount && !unlocked.includes(scene.id)) {
                unlocked.push(scene.id);
            }
        });
        return unlocked;
    }

    function defaultState(now) {
        const stamp = nowIso(now);
        return {
            pet_id: PET_ID,
            pet_name: 'Paco',
            coins: 20,
            intimacy_xp: 0,
            intimacy_level: 1,
            happiness: 80,
            wearing_hat: false,
            items: DEFAULT_ITEMS.slice(),
            last_checkin_date: null,
            last_interaction_at: stamp,
            updated_at: stamp,
            travel_energy: 0,
            current_scene: 'barcelona_balcony',
            unlocked_scenes: DEFAULT_SCENES.slice(),
            postcards: [],
            stickers: [],
            decorations: [],
            traits: { curious: 0, clever: 0, kind: 0 },
            stage: 'baby_chick',
            equipped_accessory: null
        };
    }

    function normalizeState(raw, now) {
        const base = defaultState(now);
        if (!raw || typeof raw !== 'object') return base;
        const xp = clampInt(raw.intimacy_xp, 0, 1000000, 0);
        const name = String(raw.pet_name || 'Paco').trim().slice(0, 18) || 'Paco';
        const items = parseItems(raw.items);
        const postcards = parseList(raw.postcards, []);
        const stickers = parseList(raw.stickers, []);
        const decorations = parseList(raw.decorations, []);
        const draft = {
            pet_id: PET_ID,
            pet_name: name,
            coins: clampInt(raw.coins, 0, 1000000, 20),
            intimacy_xp: xp,
            intimacy_level: levelFromXp(xp),
            happiness: clampInt(raw.happiness, 0, 100, 80),
            wearing_hat: Boolean(raw.wearing_hat),
            items,
            last_checkin_date: raw.last_checkin_date ? String(raw.last_checkin_date).slice(0, 10) : null,
            last_interaction_at: raw.last_interaction_at || base.last_interaction_at,
            updated_at: raw.updated_at || base.updated_at,
            travel_energy: clampInt(raw.travel_energy, 0, 1000000, 0),
            current_scene: raw.current_scene ? String(raw.current_scene) : 'barcelona_balcony',
            unlocked_scenes: parseList(raw.unlocked_scenes, DEFAULT_SCENES),
            postcards,
            stickers,
            decorations,
            traits: parseTraits(raw.traits),
            stage: 'baby_chick',
            equipped_accessory: raw.equipped_accessory ? String(raw.equipped_accessory) : null
        };
        draft.unlocked_scenes = unlockedScenesFor(draft);
        if (!draft.unlocked_scenes.includes(draft.current_scene)) {
            draft.current_scene = 'barcelona_balcony';
        }
        draft.stage = stageFromLevel(draft.intimacy_level);
        if (draft.equipped_accessory === 'barcelona_hat') draft.wearing_hat = true;
        if (draft.wearing_hat && !draft.equipped_accessory) draft.equipped_accessory = 'barcelona_hat';
        if (draft.equipped_accessory && !draft.items.includes(draft.equipped_accessory) && draft.equipped_accessory !== 'barcelona_hat') {
            draft.equipped_accessory = draft.wearing_hat ? 'barcelona_hat' : null;
        }
        return draft;
    }

    function laterStamp(a, b) {
        const ta = Date.parse(a);
        const tb = Date.parse(b);
        if (!Number.isFinite(ta)) return b || a || null;
        if (!Number.isFinite(tb)) return a;
        return tb > ta ? b : a;
    }

    function laterDate(a, b) {
        if (!a) return b || null;
        if (!b) return a;
        return String(b) > String(a) ? b : a;
    }

    function mergeStates(localRaw, remoteRaw, now) {
        if (!remoteRaw && !localRaw) return defaultState(now);
        if (!remoteRaw) return normalizeState(localRaw, now);
        if (!localRaw) return normalizeState(remoteRaw, now);

        const local = normalizeState(localRaw, now);
        const remote = normalizeState(remoteRaw, now);
        const localTime = Date.parse(local.updated_at) || 0;
        const remoteTime = Date.parse(remote.updated_at) || 0;
        const newer = remoteTime > localTime ? remote : local;
        const xp = Math.max(local.intimacy_xp, remote.intimacy_xp);
        const unlocked = unionIds(local.unlocked_scenes, remote.unlocked_scenes);
        const postcards = unionIds(local.postcards, remote.postcards);
        const mergedDraft = {
            pet_id: PET_ID,
            pet_name: newer.pet_name,
            coins: Math.max(local.coins, remote.coins),
            intimacy_xp: xp,
            intimacy_level: levelFromXp(xp),
            happiness: Math.max(local.happiness, remote.happiness),
            wearing_hat: newer.wearing_hat,
            items: unionIds(local.items, remote.items),
            last_checkin_date: laterDate(local.last_checkin_date, remote.last_checkin_date),
            last_interaction_at: laterStamp(local.last_interaction_at, remote.last_interaction_at),
            updated_at: laterStamp(local.updated_at, remote.updated_at),
            travel_energy: Math.max(local.travel_energy, remote.travel_energy),
            current_scene: newer.current_scene,
            unlocked_scenes: unlocked,
            postcards,
            stickers: unionIds(local.stickers, remote.stickers),
            decorations: unionIds(local.decorations, remote.decorations),
            traits: maxTraits(local.traits, remote.traits),
            equipped_accessory: newer.equipped_accessory
        };
        return normalizeState(mergedDraft, now);
    }

    function isSleepy(state, now) {
        const stamp = Date.parse(state && state.last_interaction_at);
        if (!Number.isFinite(stamp)) return false;
        return (now == null ? Date.now() : now) - stamp > SLEEP_AFTER_MS;
    }

    function canCheckIn(state, date) {
        return !state || state.last_checkin_date !== localDateKey(date);
    }

    function addTrait(state, trait, amount) {
        const next = normalizeState(state);
        const key = String(trait || '');
        if (!Object.prototype.hasOwnProperty.call(next.traits, key)) return next;
        const delta = Math.max(0, Math.floor(Number(amount) || 0));
        next.traits[key] += delta;
        return next;
    }

    function grantSticker(state, stickerId) {
        const next = normalizeState(state);
        if (stickerId && !next.stickers.includes(stickerId)) next.stickers.push(stickerId);
        return next;
    }

    function nextLearningSticker(state) {
        return STICKERS.find((item) => !(state.stickers || []).includes(item.id)) || null;
    }

    function canTravel(state) {
        return normalizeState(state).travel_energy >= TRAVEL_COST;
    }

    function pickPostcard(state, preferredId) {
        if (preferredId && postcardById(preferredId) && !(state.postcards || []).includes(preferredId)) {
            return postcardById(preferredId);
        }
        return POSTCARDS.find((card) => !(state.postcards || []).includes(card.id)) || null;
    }

    function sendOnTrip(state, options) {
        const opts = options || {};
        const current = normalizeState(state);
        if (current.travel_energy < TRAVEL_COST) {
            return { ok: false, state: current, error: 'Need 3 Travel Energy', postcard: null, unlockedScene: null };
        }
        const beforeScenes = current.unlocked_scenes.slice();
        current.travel_energy = Math.max(0, current.travel_energy - TRAVEL_COST);
        const postcard = pickPostcard(current, opts.postcardId);
        if (postcard) {
            current.postcards = unionIds(current.postcards, [postcard.id]);
            if (postcard.sticker) current.stickers = unionIds(current.stickers, [postcard.sticker]);
        } else {
            current.coins += 5;
        }
        current.unlocked_scenes = unlockedScenesFor(current);
        const unlockedScene = current.unlocked_scenes.find((id) => !beforeScenes.includes(id)) || null;
        return {
            ok: true,
            state: normalizeState(current),
            postcard,
            unlockedScene,
            duplicate: !postcard
        };
    }

    function makeCheckoutChallenge(item, options) {
        const opts = options || {};
        const shop = typeof item === 'string' ? shopItem(item) : item;
        const price = shop ? shop.price : 0;
        if (opts.kind === 'change') {
            const paid = Math.max(price, Math.floor(Number(opts.paid) || 20));
            return {
                kind: 'change',
                paid,
                price,
                answer: paid - price,
                prompt: `You pay ${paid} coins — how much change?`
            };
        }
        const extraPrice = Math.max(0, Math.floor(Number(opts.extraPrice) || 0));
        const total = price + extraPrice;
        return {
            kind: 'altogether',
            extraPrice,
            price,
            answer: total,
            prompt: extraPrice ? `How much altogether? ${price} + ${extraPrice}` : 'How much altogether?'
        };
    }

    function grantShopItem(state, item) {
        const next = normalizeState(state);
        if (!item) return next;
        if (!next.items.includes(item.id)) next.items.push(item.id);
        if (item.kind === 'decoration' && !next.decorations.includes(item.id)) {
            next.decorations.push(item.id);
        }
        if (item.kind === 'snack') {
            next.happiness = Math.min(100, next.happiness + 8);
            next.intimacy_xp += 3;
            next.traits.kind += 1;
        }
        return normalizeState(next);
    }

    function buyItem(state, itemId, options) {
        const opts = options || {};
        const current = normalizeState(state);
        const item = shopItem(itemId);
        if (!item) return { ok: false, state: current, error: 'Unknown item' };
        if (item.price > 0 && current.coins < item.price) {
            return { ok: false, state: current, error: 'Need more coins' };
        }
        if (item.kind !== 'snack' && current.items.includes(item.id) && item.price > 0) {
            return { ok: false, state: current, error: 'Already owned' };
        }
        current.coins -= item.price;
        const granted = grantShopItem(current, item);
        return { ok: true, state: granted, item, skipped: Boolean(opts.skipCheckout) };
    }

    function answerCheckout(state, item, challenge, given) {
        const current = normalizeState(state);
        const shop = typeof item === 'string' ? shopItem(item) : item;
        const expected = challenge && Number(challenge.answer);
        if (Number(given) !== expected) {
            return {
                ok: false,
                state: current,
                hint: "Good try! Have another look!"
            };
        }
        const bought = buyItem(current, shop.id, { skipCheckout: false });
        if (!bought.ok) return bought;
        bought.state.coins += CHECKOUT_BONUS_COINS;
        bought.state = addTrait(bought.state, 'clever', 1);
        bought.bonus = CHECKOUT_BONUS_COINS;
        return bought;
    }

    function ownsDecoration(state, id) {
        const current = normalizeState(state);
        return current.items.includes(id) || current.decorations.includes(id);
    }

    function isDecorationPlaced(state, id) {
        return normalizeState(state).decorations.includes(id);
    }

    function toggleDecoration(state, id, options) {
        const opts = options || {};
        const next = normalizeState(state);
        if (!ownsDecoration(next, id)) return next;
        if (!next.items.includes(id)) next.items.push(id);
        const placed = next.decorations.includes(id);
        if (opts.hide === true) {
            next.decorations = next.decorations.filter((item) => item !== id);
        } else if (opts.show === true || !placed) {
            if (!next.decorations.includes(id)) next.decorations.push(id);
        } else if (opts.toggle) {
            next.decorations = next.decorations.filter((item) => item !== id);
        }
        return normalizeState(next);
    }

    function answerPostcard(state, postcardId, questionIndex, given) {
        const current = normalizeState(state);
        const card = postcardById(postcardId);
        const question = card && card.questions[questionIndex];
        if (!question) return { ok: false, state: current, hint: 'Good try! Have another look!' };
        if (String(given) !== String(question.answer)) {
            return { ok: false, state: current, hint: 'Good try! Have another look!' };
        }
        current.coins += POSTCARD_BONUS_COINS;
        current.traits.curious += 1;
        if (card.sticker) current.stickers = unionIds(current.stickers, [card.sticker]);
        return { ok: true, state: normalizeState(current), bonus: POSTCARD_BONUS_COINS };
    }

    function equipAccessory(state, accessoryId) {
        const next = normalizeState(state);
        if (!accessoryId) {
            next.equipped_accessory = null;
            next.wearing_hat = false;
            return next;
        }
        if (!next.items.includes(accessoryId) && accessoryId !== 'barcelona_hat') return next;
        next.equipped_accessory = accessoryId;
        next.wearing_hat = accessoryId === 'barcelona_hat';
        return next;
    }

    function setScene(state, sceneId) {
        const next = normalizeState(state);
        if (next.unlocked_scenes.includes(sceneId)) next.current_scene = sceneId;
        return next;
    }

    function backupPayload(state, now) {
        const clean = normalizeState(state, now);
        return {
            schema: 'may-paco-backup-v2',
            exported_at: nowIso(now),
            pet: clean
        };
    }

    function validateBackup(data, now) {
        if (!data || typeof data !== 'object') {
            return { ok: false, error: 'This file is not a Paco backup.' };
        }
        const pet = data.pet && typeof data.pet === 'object' ? data.pet : data;
        if (data.schema && !BACKUP_SCHEMAS.includes(data.schema)) {
            return { ok: false, error: 'This backup uses a different schema.' };
        }
        if (pet.pet_id && pet.pet_id !== PET_ID) {
            return { ok: false, error: 'This backup is not for Paco.' };
        }
        if (pet.coins != null && !Number.isFinite(Number(pet.coins))) {
            return { ok: false, error: 'Coins must be a number.' };
        }
        if (pet.intimacy_xp != null && !Number.isFinite(Number(pet.intimacy_xp))) {
            return { ok: false, error: 'Intimacy XP must be a number.' };
        }
        if (pet.travel_energy != null && !Number.isFinite(Number(pet.travel_energy))) {
            return { ok: false, error: 'Travel Energy must be a number.' };
        }
        if (pet.traits != null && typeof pet.traits !== 'object') {
            return { ok: false, error: 'Traits must be an object.' };
        }
        return { ok: true, state: normalizeState(pet, now) };
    }

    function memoryStorage() {
        const map = new Map();
        return {
            getItem(key) { return map.has(key) ? map.get(key) : null; },
            setItem(key, value) { map.set(key, String(value)); },
            removeItem(key) { map.delete(key); }
        };
    }

    function resolveStorage(storage) {
        if (storage) return storage;
        try {
            if (typeof localStorage !== 'undefined') return localStorage;
        } catch (_) { /* private mode */ }
        return memoryStorage();
    }

    function headers(extra) {
        return Object.assign({
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            Accept: 'application/json'
        }, extra || {});
    }

    function cloudBody(state) {
        const body = normalizeState(state);
        return {
            pet_id: body.pet_id,
            pet_name: body.pet_name,
            coins: body.coins,
            intimacy_xp: body.intimacy_xp,
            intimacy_level: body.intimacy_level,
            happiness: body.happiness,
            wearing_hat: body.wearing_hat,
            items: body.items,
            last_checkin_date: body.last_checkin_date,
            last_interaction_at: body.last_interaction_at,
            updated_at: body.updated_at,
            travel_energy: body.travel_energy,
            current_scene: body.current_scene,
            unlocked_scenes: body.unlocked_scenes,
            postcards: body.postcards,
            stickers: body.stickers,
            decorations: body.decorations,
            traits: body.traits,
            stage: body.stage,
            equipped_accessory: body.equipped_accessory
        };
    }

    function sameSyncShape(a, b) {
        if (!a || !b) return false;
        const keys = ['coins', 'intimacy_xp', 'travel_energy', 'current_scene', 'stage', 'equipped_accessory', 'pet_name'];
        if (keys.some((key) => a[key] !== b[key])) return false;
        const lists = ['items', 'unlocked_scenes', 'postcards', 'stickers', 'decorations'];
        if (lists.some((key) => JSON.stringify(a[key] || []) !== JSON.stringify(b[key] || []))) return false;
        return JSON.stringify(a.traits || {}) === JSON.stringify(b.traits || {});
    }

    function createPetStore(options) {
        const opts = options || {};
        const storage = resolveStorage(opts.storage);
        const fetchImpl = opts.fetch || (typeof fetch === 'function' ? fetch.bind(root) : null);
        let syncStatus = 'idle';
        let pushChain = Promise.resolve();
        const listeners = [];

        function emit() {
            const snapshot = load();
            listeners.forEach((fn) => {
                try { fn(snapshot, syncStatus); } catch (_) { /* ignore listener errors */ }
            });
        }

        function setStatus(next) {
            syncStatus = next;
            emit();
        }

        function load() {
            try {
                const raw = storage.getItem(STORAGE_KEY);
                if (!raw) return defaultState();
                return normalizeState(JSON.parse(raw));
            } catch (_) {
                return defaultState();
            }
        }

        function save(next, meta) {
            const state = normalizeState(next);
            state.updated_at = nowIso();
            if (!meta || meta.touch !== false) {
                state.last_interaction_at = state.updated_at;
            }
            storage.setItem(STORAGE_KEY, JSON.stringify(state));
            emit();
            return state;
        }

        function saveLocalOnly(next) {
            const state = normalizeState(next);
            storage.setItem(STORAGE_KEY, JSON.stringify(state));
            emit();
            return state;
        }

        function isMuted() {
            try { return storage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; }
        }

        function setMuted(muted) {
            try { storage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) { /* ignore */ }
            return Boolean(muted);
        }

        async function fetchRemote() {
            if (!fetchImpl) throw new Error('offline');
            const url = `${SUPABASE_URL}/rest/v1/may_pet_state?pet_id=eq.${PET_ID}&select=*`;
            const res = await fetchImpl(url, { headers: headers() });
            if (!res.ok) throw new Error(`state ${res.status}`);
            const rows = await res.json();
            return Array.isArray(rows) && rows[0] ? normalizeState(rows[0]) : null;
        }

        async function pushState(state) {
            if (!fetchImpl) throw new Error('offline');
            const body = cloudBody(state);
            const res = await fetchImpl(`${SUPABASE_URL}/rest/v1/may_pet_state?pet_id=eq.${PET_ID}`, {
                method: 'PATCH',
                headers: headers({
                    'Content-Type': 'application/json',
                    Prefer: 'return=representation'
                }),
                body: JSON.stringify(body)
            });
            if (!res.ok) throw new Error(`patch ${res.status}`);
            const rows = await res.json().catch(() => []);
            if (Array.isArray(rows) && rows.length) return normalizeState(rows[0]);

            const insert = await fetchImpl(`${SUPABASE_URL}/rest/v1/may_pet_state`, {
                method: 'POST',
                headers: headers({
                    'Content-Type': 'application/json',
                    Prefer: 'resolution=merge-duplicates,return=representation'
                }),
                body: JSON.stringify(body)
            });
            if (!insert.ok) throw new Error(`upsert ${insert.status}`);
            return body;
        }

        async function pushEvent(event) {
            if (!fetchImpl) throw new Error('offline');
            const payload = {
                pet_id: PET_ID,
                event_type: event.event_type || 'update',
                source: event.source || 'pet',
                coins_delta: Number(event.coins_delta) || 0,
                xp_delta: Number(event.xp_delta) || 0,
                meta: event.meta && typeof event.meta === 'object' ? event.meta : {}
            };
            const res = await fetchImpl(`${SUPABASE_URL}/rest/v1/may_pet_events`, {
                method: 'POST',
                headers: headers({
                    'Content-Type': 'application/json',
                    Prefer: 'return=minimal'
                }),
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`event ${res.status}`);
            return true;
        }

        function syncPush(state, event) {
            setStatus('syncing');
            const run = pushChain.then(async () => {
                await pushState(load());
                if (event) await pushEvent(event);
                setStatus('synced');
                return true;
            }).catch(() => {
                setStatus('offline');
                return false;
            });
            pushChain = run.then(() => undefined, () => undefined);
            return run;
        }

        async function syncFromCloud() {
            setStatus('syncing');
            try {
                const remote = await fetchRemote();
                const merged = mergeStates(load(), remote);
                saveLocalOnly(merged);
                if (!remote || !sameSyncShape(merged, remote)) {
                    await pushState(merged);
                }
                setStatus('synced');
                return merged;
            } catch (_) {
                setStatus('offline');
                return load();
            }
        }

        function onChange(fn) {
            if (typeof fn === 'function') listeners.push(fn);
            return () => {
                const i = listeners.indexOf(fn);
                if (i >= 0) listeners.splice(i, 1);
            };
        }

        return {
            load,
            save,
            saveLocalOnly,
            isMuted,
            setMuted,
            fetchRemote,
            pushState,
            pushEvent,
            syncPush,
            syncFromCloud,
            onChange,
            getStatus() { return syncStatus; }
        };
    }

    const api = {
        PET_ID,
        STORAGE_KEY,
        MUTE_KEY,
        XP_PER_LEVEL,
        FEED_COST,
        CHECKIN_COINS,
        TRAVEL_COST,
        ROUND_COINS,
        CHECKOUT_BONUS_COINS,
        POSTCARD_BONUS_COINS,
        SLEEP_AFTER_MS,
        SUPABASE_URL,
        SUPABASE_KEY,
        SCENES,
        POSTCARDS,
        STICKERS,
        SHOP,
        DEFAULT_TRAITS,
        defaultState,
        normalizeState,
        mergeStates,
        levelFromXp,
        xpIntoLevel,
        xpProgress,
        stageFromLevel,
        stageFromXp,
        stageTitle,
        isSleepy,
        canCheckIn,
        localDateKey,
        backupPayload,
        validateBackup,
        createPetStore,
        memoryStorage,
        unionIds,
        addTrait,
        grantSticker,
        nextLearningSticker,
        canTravel,
        sendOnTrip,
        postcardById,
        shopItem,
        sceneById,
        cityPostcardCount,
        makeCheckoutChallenge,
        buyItem,
        answerCheckout,
        ownsDecoration,
        isDecorationPlaced,
        toggleDecoration,
        answerPostcard,
        equipAccessory,
        setScene,
        parseTraits
    };

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    root.PetState = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
