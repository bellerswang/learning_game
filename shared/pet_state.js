(function (root) {
    'use strict';

    const PET_ID = 'may-paco';
    const STORAGE_KEY = 'may-paco-state-v1';
    const MUTE_KEY = 'may-paco-muted';
    const RESET_KEY = 'may-paco-reset-pending';
    const XP_PER_LEVEL = 25;
    const FEED_COST = 5;
    const CHECKIN_COINS = 15;
    const TRAVEL_COST = 3;
    const ROUND_COINS = 10;
    const ROUND_XP = 15;
    const CHECKOUT_BONUS_COINS = 2;
    const POSTCARD_BONUS_COINS = 4;
    const QUEST_BONUS_COINS = 6;
    const QUEST_BONUS_XP = 8;
    const QUIZ_PREFIX = 'quiz:';
    const QUEST_PREFIX = 'quest:';
    const STORY_PREFIX = 'story:';
    const CARE_PREFIX = 'care:';
    const CARE_CAP = 3;
    const CARE_ACTIONS = ['feed', 'pet', 'play'];
    const TRIP_PREFIX = 'trip:';
    const MAIL_PREFIX = 'mail:';
    const TRAVEL_AWAY_MS = 25000;
    const SLEEP_AFTER_MS = 48 * 60 * 60 * 1000;
    const FOODS = {
        apple: { id: 'apple', title: 'Apple', emoji: '🍎', speech: 'Crisp and sweet! Yum!', extraSpeech: 'I am nicely full for today!', happiness: 12, motion: 'crunch', sfx: 'crunch' },
        seeds: { id: 'seeds', title: 'Seeds', emoji: '🌾', speech: 'Thank you! Seeds are my favourite snack.', extraSpeech: 'I am nicely full for today!', happiness: 10, motion: 'crunch', sfx: 'crunch' },
        churro: { id: 'churro', title: 'Churro', emoji: '🥨', speech: 'Barcelona churro! Best treat ever!', extraSpeech: 'I am nicely full for today!', happiness: 12, motion: 'spin', sfx: 'spin' },
        lemon: { id: 'lemon', title: 'Lemon', emoji: '🍋', speech: 'Whoa! Super sour! Brrr!', extraSpeech: 'I am nicely full for today!', happiness: 8, motion: 'sour', sfx: 'sour' }
    };
    const PACK_SNACKS = [
        { id: 'apple', title: 'Apple', emoji: '🍎' },
        { id: 'churro', title: 'Churro', emoji: '🥨' },
        { id: 'seeds', title: 'Seeds', emoji: '🌾' }
    ];
    const PACK_CHARMS = [
        { id: 'mosaic', title: 'Mosaic Tile', emoji: '🟦' },
        { id: 'compass', title: 'Tiny Compass', emoji: '🧭' },
        { id: 'clover', title: 'Clover', emoji: '🍀' }
    ];
    const CITY_TITLES = { barcelona: 'Barcelona', paris: 'Paris', london: 'London' };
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
        { id: 'paris_beret', kind: 'accessory', title: 'Paris Beret', price: 15, emoji: '🧢' },
        { id: 'london_umbrella', kind: 'accessory', title: 'London Umbrella', price: 15, emoji: '☂️' },
        { id: 'barcelona_melon', kind: 'snack', title: 'Barcelona Melon', price: 12, emoji: '🍈' },
        { id: 'paris_macaron', kind: 'snack', title: 'Paris Macaron', price: 12, emoji: '🍪' },
        { id: 'london_scone', kind: 'snack', title: 'London Scone', price: 12, emoji: '🫖' },
        { id: 'flower_pot', kind: 'decoration', title: 'Flower Pot', price: 12, emoji: '🪴', slot: 'left' },
        { id: 'star_fairy_lights', kind: 'decoration', title: 'Star Fairy Lights', price: 18, emoji: '✨', slot: 'top' },
        { id: 'mini_kite', kind: 'decoration', title: 'Mini Kite', price: 14, emoji: '🪁', slot: 'sky' },
        { id: 'autumn_garland', kind: 'decoration', title: 'Autumn Leaves Garland', price: 28, emoji: '🍂', slot: 'garland' },
        { id: 'winter_snow_globe', kind: 'decoration', title: 'Winter Snow Globe', price: 32, emoji: '❄️', slot: 'right' },
        { id: 'spring_blossom', kind: 'decoration', title: 'Spring Blossom Branch', price: 30, emoji: '🌸', slot: 'branch' }
    ];

    const STORIES = [
        {
            id: 'story_balcony_moon',
            title: 'Moon over the balcony',
            price: 20,
            emoji: '🌙',
            body: 'When the Barcelona sky turned violet, Paco stayed awake on the mosaic rail. The moon made the tiles glow like little lanterns. He whispered a goodnight song for May and tucked his beak under one warm wing.'
        },
        {
            id: 'story_guell_song',
            title: 'A song in Park Güell',
            price: 22,
            emoji: '🎶',
            body: 'In Park Güell, Paco found a quiet mosaic bench. He listened to the city hum, then sang a small bright song for the dragon lizard. The broken tiles sparkled as if they were clapping along.'
        },
        {
            id: 'story_seine_lights',
            title: 'Lights on the Seine',
            price: 24,
            emoji: '✨',
            body: 'By the Seine, Paris lights danced on the water. Paco watched a boat slip under the bridge and promised to bring May a story instead of a souvenir. The Eiffel Tower blinked once, as if it had heard him.'
        }
    ];

    const DAILY_QUESTS = [
        { id: 'learn', title: 'Complete 1 learning round', hint: 'Play any learning game.' },
        { id: 'postcard', title: 'Read 1 postcard', hint: 'Open a collected postcard.' },
        { id: 'care', title: 'Give Paco a snack or pet', hint: 'Feed or tickle Paco.' }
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
        return SHOP.find((item) => item.id === id) || STORIES.find((item) => item.id === id) || null;
    }

    function storyById(id) {
        return STORIES.find((item) => item.id === id) || null;
    }

    function quizKey(postcardId, questionIndex) {
        return `${postcardId}:${questionIndex}`;
    }

    function quizToken(postcardId, questionIndex) {
        return QUIZ_PREFIX + quizKey(postcardId, questionIndex);
    }

    function questToken(dateKey, questId) {
        return `${QUEST_PREFIX}${dateKey}:${questId}`;
    }

    function storyToken(storyId) {
        return STORY_PREFIX + storyId;
    }

    function careToken(dateKey, action, n) {
        return `${CARE_PREFIX}${dateKey}:${action}:${n}`;
    }

    function isMetaItem(id) {
        const value = String(id || '');
        return value.startsWith(QUIZ_PREFIX) || value.startsWith(QUEST_PREFIX) || value.startsWith(STORY_PREFIX) || value.startsWith(CARE_PREFIX) || value.startsWith(TRIP_PREFIX) || value.startsWith(MAIL_PREFIX);
    }

    function careActionKey(action) {
        const key = String(action || '');
        return CARE_ACTIONS.includes(key) ? key : '';
    }

    function careCount(state, action, date) {
        const key = careActionKey(action);
        if (!key) return 0;
        const prefix = `${CARE_PREFIX}${localDateKey(date)}:${key}:`;
        const items = state && state.items ? state.items : [];
        return items.filter((id) => String(id).startsWith(prefix)).length;
    }

    function remainingCare(state, action, date) {
        return Math.max(0, CARE_CAP - careCount(state, action, date));
    }

    function careHint(state, action, date) {
        const left = remainingCare(state, action, date);
        if (left > 0) return `${left}/${CARE_CAP}`;
        if (action === 'feed') return 'Full!';
        if (action === 'pet') return 'Cuddles!';
        return 'Playtime!';
    }

    function recordCareUse(state, action, date) {
        const next = normalizeState(state);
        const key = careActionKey(action);
        if (!key) return next;
        if (careCount(next, key, date) >= CARE_CAP) return next;
        const day = localDateKey(date);
        for (let n = 1; n <= CARE_CAP; n += 1) {
            const token = careToken(day, key, n);
            if (!next.items.includes(token)) {
                next.items.push(token);
                break;
            }
        }
        return normalizeState(next);
    }

    function applyCare(state, action, options) {
        const opts = options || {};
        const date = opts.date;
        const current = normalizeState(state);
        const key = careActionKey(action);
        const remaining = remainingCare(current, key, date);
        const rewarded = remaining > 0;
        const food = foodById(opts.food).id;

        if (!key) {
            return {
                ok: false,
                rewarded: false,
                state: current,
                remaining: 0,
                speech: '',
                sprite: 'happy',
                coins_delta: 0,
                xp_delta: 0,
                kind_delta: 0
            };
        }

        if (key === 'feed' && rewarded && current.coins < FEED_COST) {
            return {
                ok: false,
                rewarded: false,
                state: current,
                remaining,
                speech: 'Let us play a learning game to earn more coins. You can still pet me or play!',
                sprite: 'happy',
                coins_delta: 0,
                xp_delta: 0,
                kind_delta: 0
            };
        }

        if (rewarded) {
            const next = recordCareUse(current, key, date);
            if (key === 'feed') {
                next.coins -= FEED_COST;
                const treat = foodById(food);
                next.happiness = Math.min(100, next.happiness + treat.happiness);
                next.intimacy_xp += 5;
                next.traits.kind += 1;
                return {
                    ok: true,
                    rewarded: true,
                    state: normalizeState(next),
                    remaining: remainingCare(next, key, date),
                    speech: treat.speech,
                    sprite: 'eating',
                    motion: treat.motion,
                    sfx: treat.sfx,
                    food: treat.id,
                    coins_delta: -FEED_COST,
                    xp_delta: 5,
                    kind_delta: 1
                };
            }
            if (key === 'pet') {
                next.happiness = Math.min(100, next.happiness + 8);
                next.intimacy_xp += 4;
                next.traits.kind += 1;
                return {
                    ok: true,
                    rewarded: true,
                    state: normalizeState(next),
                    remaining: remainingCare(next, key, date),
                    speech: 'That tickles! I feel so happy.',
                    sprite: 'happy',
                    coins_delta: 0,
                    xp_delta: 4,
                    kind_delta: 1
                };
            }
            next.happiness = Math.min(100, next.happiness + 10);
            next.intimacy_xp += 6;
            next.traits.kind += 1;
            return {
                ok: true,
                rewarded: true,
                state: normalizeState(next),
                remaining: remainingCare(next, key, date),
                speech: 'Let us fly around the balcony!',
                sprite: 'excited',
                coins_delta: 0,
                xp_delta: 6,
                kind_delta: 1
            };
        }

        const extraSpeech = key === 'feed'
            ? 'I am nicely full for today!'
            : key === 'pet'
                ? 'I love these extra cuddles!'
                : 'I am still happy to play with you!';
        return {
            ok: true,
            rewarded: false,
            state: current,
            remaining: 0,
            speech: extraSpeech,
            sprite: key === 'play' ? 'excited' : key === 'feed' ? 'happy' : 'happy',
            motion: key === 'feed' ? foodById(food).motion : key === 'play' ? 'play' : 'pet',
            sfx: key === 'feed' ? foodById(food).sfx : key === 'play' ? 'chirp' : 'chime',
            food: key === 'feed' ? food : null,
            coins_delta: 0,
            xp_delta: 0,
            kind_delta: 0
        };
    }

    function foodById(id) {
        const key = String(id || '');
        return FOODS[key] || FOODS.apple;
    }

    function foodReaction(id, rewarded) {
        const treat = foodById(id);
        return {
            id: treat.id,
            title: treat.title,
            emoji: treat.emoji,
            speech: rewarded === false ? treat.extraSpeech : treat.speech,
            motion: treat.motion,
            sfx: treat.sfx,
            happiness: treat.happiness
        };
    }

    function shopOwnedIds(items) {
        return (items || []).filter((id) => !isMetaItem(id));
    }

    function answeredQuizzesFrom(items, extra) {
        const fromItems = (items || [])
            .filter((id) => String(id).startsWith(QUIZ_PREFIX))
            .map((id) => String(id).slice(QUIZ_PREFIX.length));
        return uniqueIds([].concat(fromItems, extra || []));
    }

    function storiesFrom(items, extra) {
        const fromItems = (items || [])
            .filter((id) => String(id).startsWith(STORY_PREFIX))
            .map((id) => String(id).slice(STORY_PREFIX.length));
        return uniqueIds([].concat(fromItems, extra || []));
    }

    function allPostcardsCollected(state) {
        return POSTCARDS.every((card) => (state.postcards || []).includes(card.id));
    }

    function nextCitySticker(state, city) {
        return STICKERS.find((item) => item.city === city && !(state.stickers || []).includes(item.id)) || null;
    }

    function nextAnyCitySticker(state) {
        const cities = ['barcelona', 'paris', 'london'];
        for (const city of cities) {
            const sticker = nextCitySticker(state, city);
            if (sticker) return sticker;
        }
        return null;
    }

    function dailyQuestState(state, date) {
        const day = localDateKey(date);
        const items = state && state.items ? state.items : [];
        const done = {};
        DAILY_QUESTS.forEach((quest) => {
            done[quest.id] = items.includes(questToken(day, quest.id));
        });
        const claimed = items.includes(questToken(day, 'claimed'));
        const complete = DAILY_QUESTS.every((quest) => done[quest.id]);
        return { date: day, done, claimed, complete, quests: DAILY_QUESTS };
    }

    function markDailyQuest(state, questId, date) {
        const next = normalizeState(state);
        const day = localDateKey(date);
        const token = questToken(day, questId);
        if (!next.items.includes(token)) next.items.push(token);
        return normalizeState(next);
    }

    function claimDailyQuests(state, date) {
        const current = normalizeState(state);
        const info = dailyQuestState(current, date);
        if (!info.complete || info.claimed) {
            return { ok: false, state: current, coins: 0, xp: 0 };
        }
        current.items.push(questToken(info.date, 'claimed'));
        current.coins += QUEST_BONUS_COINS;
        current.intimacy_xp += QUEST_BONUS_XP;
        return {
            ok: true,
            state: normalizeState(current),
            coins: QUEST_BONUS_COINS,
            xp: QUEST_BONUS_XP
        };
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

    function resetState(now) {
        const stamp = typeof now === 'number' || now instanceof Date ? now : undefined;
        return defaultState(stamp);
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
            equipped_accessory: null,
            answered_quizzes: [],
            unlocked_stories: []
        };
    }

    function normalizeState(raw, now) {
        const base = defaultState(now);
        if (!raw || typeof raw !== 'object') return base;
        const xp = clampInt(raw.intimacy_xp, 0, 1000000, 0);
        const name = String(raw.pet_name || 'Paco').trim().slice(0, 18) || 'Paco';
        const items = parseItems(raw.items);
        const extraQuizzes = parseList(raw.answered_quizzes, []);
        extraQuizzes.forEach((key) => {
            const token = String(key).startsWith(QUIZ_PREFIX) ? String(key) : QUIZ_PREFIX + key;
            if (!items.includes(token)) items.push(token);
        });
        const extraStories = parseList(raw.unlocked_stories, []);
        extraStories.forEach((id) => {
            const token = String(id).startsWith(STORY_PREFIX) ? String(id) : STORY_PREFIX + id;
            if (!items.includes(token)) items.push(token);
        });
        const reconciledItems = reconcileTravelItems(items);
        items.length = 0;
        reconciledItems.forEach((id) => items.push(id));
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
            equipped_accessory: raw.equipped_accessory ? String(raw.equipped_accessory) : null,
            answered_quizzes: answeredQuizzesFrom(items, extraQuizzes),
            unlocked_stories: storiesFrom(items, extraStories)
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
            items: reconcileTravelItems(unionIds(local.items, remote.items)),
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
            equipped_accessory: newer.equipped_accessory,
            answered_quizzes: unionIds(local.answered_quizzes, remote.answered_quizzes),
            unlocked_stories: unionIds(local.unlocked_stories, remote.unlocked_stories)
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
        return nextAnyCitySticker(state);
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
        let droppedSticker = null;
        if (postcard) {
            current.postcards = unionIds(current.postcards, [postcard.id]);
            if (postcard.sticker) current.stickers = unionIds(current.stickers, [postcard.sticker]);
            droppedSticker = nextCitySticker(current, postcard.city);
            if (droppedSticker) current.stickers = unionIds(current.stickers, [droppedSticker.id]);
            else if (postcard.sticker) droppedSticker = STICKERS.find((item) => item.id === postcard.sticker) || null;
        } else {
            current.coins += 5;
            droppedSticker = nextAnyCitySticker(current);
            if (droppedSticker) current.stickers = unionIds(current.stickers, [droppedSticker.id]);
        }
        current.unlocked_scenes = unlockedScenesFor(current);
        const unlockedScene = current.unlocked_scenes.find((id) => !beforeScenes.includes(id)) || null;
        return {
            ok: true,
            state: normalizeState(current),
            postcard,
            unlockedScene,
            sticker: droppedSticker,
            duplicate: !postcard
        };
    }

    function itemValue(items, prefix) {
        const hit = (items || []).find((id) => String(id).startsWith(prefix));
        return hit ? String(hit).slice(prefix.length) : '';
    }

    function stripPrefixed(items, prefixes) {
        return (items || []).filter((id) => !prefixes.some((prefix) => String(id).startsWith(prefix)));
    }

    function cityTitle(city) {
        return CITY_TITLES[city] || 'a sunny city';
    }

    function tripInfo(state) {
        const items = (state && state.items) || [];
        const away = items.includes(`${TRIP_PREFIX}away`);
        const started = Number(itemValue(items, `${TRIP_PREFIX}started:`)) || 0;
        const city = itemValue(items, `${TRIP_PREFIX}city:`) || 'barcelona';
        return {
            away,
            started,
            city,
            cityTitle: cityTitle(city),
            snack: itemValue(items, `${TRIP_PREFIX}snack:`) || '',
            charm: itemValue(items, `${TRIP_PREFIX}charm:`) || '',
            postcardId: itemValue(items, `${TRIP_PREFIX}card:`) || ''
        };
    }

    function mailInfo(state) {
        const items = (state && state.items) || [];
        const pending = items.includes(`${MAIL_PREFIX}pending`);
        const postcardId = itemValue(items, `${MAIL_PREFIX}card:`) || '';
        return {
            pending,
            postcardId,
            postcard: postcardId ? postcardById(postcardId) : null,
            stickerId: itemValue(items, `${MAIL_PREFIX}sticker:`) || '',
            unlockedScene: itemValue(items, `${MAIL_PREFIX}unlock:`) || '',
            duplicate: items.includes(`${MAIL_PREFIX}dup`)
        };
    }

    function isTraveling(state) {
        return tripInfo(state).away;
    }

    function hasUnreadMail(state) {
        return mailInfo(state).pending;
    }

    function canDepart(state) {
        const current = normalizeState(state);
        return current.travel_energy >= TRAVEL_COST && !isTraveling(current) && !hasUnreadMail(current);
    }

    function nextTripCity(state) {
        const postcard = pickPostcard(normalizeState(state));
        return postcard ? postcard.city : 'barcelona';
    }

    function packSnack(id) {
        return PACK_SNACKS.find((item) => item.id === id) || PACK_SNACKS[0];
    }

    function packCharm(id) {
        return PACK_CHARMS.find((item) => item.id === id) || PACK_CHARMS[0];
    }

    function departOnTrip(state, options) {
        const opts = options || {};
        const current = normalizeState(state);
        if (isTraveling(current)) {
            return { ok: false, state: current, error: 'Paco is already flying' };
        }
        if (hasUnreadMail(current)) {
            return { ok: false, state: current, error: 'Open the mailbox first' };
        }
        if (current.travel_energy < TRAVEL_COST) {
            return { ok: false, state: current, error: 'Need 3 Travel Energy' };
        }
        const snack = packSnack(opts.snack);
        const charm = packCharm(opts.charm);
        const postcard = pickPostcard(current, opts.postcardId);
        const city = postcard ? postcard.city : nextTripCity(current);
        const started = opts.now == null ? Date.now() : Number(opts.now);
        current.travel_energy = Math.max(0, current.travel_energy - TRAVEL_COST);
        current.items = stripPrefixed(current.items, [TRIP_PREFIX, MAIL_PREFIX]);
        current.items.push(`${TRIP_PREFIX}away`);
        current.items.push(`${TRIP_PREFIX}started:${started}`);
        current.items.push(`${TRIP_PREFIX}city:${city}`);
        current.items.push(`${TRIP_PREFIX}snack:${snack.id}`);
        current.items.push(`${TRIP_PREFIX}charm:${charm.id}`);
        if (postcard) current.items.push(`${TRIP_PREFIX}card:${postcard.id}`);
        return {
            ok: true,
            state: normalizeState(current),
            city,
            cityTitle: cityTitle(city),
            snack,
            charm,
            postcard,
            started
        };
    }

    function grantTripRewards(state, postcardId) {
        const current = normalizeState(state);
        const beforeScenes = current.unlocked_scenes.slice();
        const postcard = pickPostcard(current, postcardId);
        let droppedSticker = null;
        if (postcard) {
            current.postcards = unionIds(current.postcards, [postcard.id]);
            if (postcard.sticker) current.stickers = unionIds(current.stickers, [postcard.sticker]);
            droppedSticker = nextCitySticker(current, postcard.city);
            if (droppedSticker) current.stickers = unionIds(current.stickers, [droppedSticker.id]);
            else if (postcard.sticker) droppedSticker = STICKERS.find((item) => item.id === postcard.sticker) || null;
        } else {
            current.coins += 5;
            droppedSticker = nextAnyCitySticker(current);
            if (droppedSticker) current.stickers = unionIds(current.stickers, [droppedSticker.id]);
        }
        current.unlocked_scenes = unlockedScenesFor(current);
        const unlockedScene = current.unlocked_scenes.find((id) => !beforeScenes.includes(id)) || null;
        return {
            state: current,
            postcard,
            unlockedScene,
            sticker: droppedSticker,
            duplicate: !postcard
        };
    }

    function arriveFromTrip(state, options) {
        const opts = options || {};
        const current = normalizeState(state);
        if (hasUnreadMail(current) && !isTraveling(current)) {
            const mail = mailInfo(current);
            return {
                ok: true,
                alreadyHome: true,
                state: current,
                postcard: mail.postcard,
                unlockedScene: mail.unlockedScene || null,
                sticker: mail.stickerId ? STICKERS.find((item) => item.id === mail.stickerId) || null : null,
                duplicate: mail.duplicate
            };
        }
        if (!isTraveling(current) && !opts.force) {
            return { ok: false, state: current, error: 'Paco is already home' };
        }
        const trip = tripInfo(current);
        const granted = grantTripRewards(current, trip.postcardId || opts.postcardId);
        granted.state.items = stripPrefixed(granted.state.items, [TRIP_PREFIX, MAIL_PREFIX]);
        granted.state.items.push(`${MAIL_PREFIX}pending`);
        if (granted.postcard) granted.state.items.push(`${MAIL_PREFIX}card:${granted.postcard.id}`);
        if (granted.sticker) granted.state.items.push(`${MAIL_PREFIX}sticker:${granted.sticker.id}`);
        if (granted.unlockedScene) granted.state.items.push(`${MAIL_PREFIX}unlock:${granted.unlockedScene}`);
        if (granted.duplicate) granted.state.items.push(`${MAIL_PREFIX}dup`);
        return {
            ok: true,
            alreadyHome: false,
            state: normalizeState(granted.state),
            postcard: granted.postcard,
            unlockedScene: granted.unlockedScene,
            sticker: granted.sticker,
            duplicate: granted.duplicate,
            city: trip.city,
            cityTitle: trip.cityTitle
        };
    }

    function maybeArriveFromTrip(state, now) {
        const current = normalizeState(state);
        if (!isTraveling(current)) return { ok: false, arrived: false, state: current };
        const trip = tripInfo(current);
        const stamp = now == null ? Date.now() : Number(now);
        if (trip.started && stamp - trip.started < TRAVEL_AWAY_MS) {
            return { ok: true, arrived: false, state: current, remainingMs: TRAVEL_AWAY_MS - (stamp - trip.started) };
        }
        const arrived = arriveFromTrip(current);
        return { ...arrived, arrived: true };
    }

    function openMailbox(state) {
        const current = normalizeState(state);
        const mail = mailInfo(current);
        if (!mail.pending) {
            return { ok: false, state: current, error: 'No postcard yet' };
        }
        current.items = stripPrefixed(current.items, [MAIL_PREFIX]);
        return {
            ok: true,
            state: normalizeState(current),
            postcard: mail.postcard,
            unlockedScene: mail.unlockedScene || null,
            sticker: mail.stickerId ? STICKERS.find((item) => item.id === mail.stickerId) || null : null,
            duplicate: mail.duplicate
        };
    }

    function reconcileTravelItems(items) {
        const list = uniqueIds(items);
        const pending = list.includes(`${MAIL_PREFIX}pending`);
        if (pending) return stripPrefixed(list, [TRIP_PREFIX]);
        return list;
    }

    function companionView(state, now) {
        const current = normalizeState(state, now);
        const trip = tripInfo(current);
        const mail = mailInfo(current);
        const sleepy = isSleepy(current, now);
        let sprite = 'happy.webp';
        if (trip.away) sprite = 'excited.webp';
        else if (sleepy) sprite = 'sleepy.webp';
        else if (current.wearing_hat || current.equipped_accessory === 'barcelona_hat') sprite = 'hat.webp';
        return {
            name: current.pet_name,
            coins: current.coins,
            energy: Math.min(3, Math.max(0, current.travel_energy)),
            energyLabel: `${Math.min(3, Math.max(0, current.travel_energy))}/3`,
            sprite,
            spriteSrc: `Parakeet_Pet/assets/${sprite}`,
            wearingHat: Boolean(current.wearing_hat || current.equipped_accessory === 'barcelona_hat'),
            wearingBeret: current.equipped_accessory === 'paris_beret',
            traveling: trip.away,
            unreadMail: mail.pending,
            sleepy,
            cityTitle: trip.cityTitle
        };
    }

    function paidForChange(price, requested) {
        const cost = Math.max(0, Math.floor(Number(price) || 0));
        const asked = Math.floor(Number(requested) || 0);
        if (asked > cost) return asked;
        let paid = cost < 20 ? 20 : Math.ceil((cost + 1) / 10) * 10;
        if (paid <= cost) paid = cost + 10;
        return paid;
    }

    function makeCheckoutChallenge(item, options) {
        const opts = options || {};
        const shop = typeof item === 'string' ? shopItem(item) : item;
        const price = shop ? shop.price : 0;
        if (opts.kind === 'change') {
            const paid = paidForChange(price, opts.paid);
            return {
                kind: 'change',
                paid,
                price,
                answer: paid - price,
                prompt: `You pay ${paid} coins — how much change?`
            };
        }
        let extraPrice = Math.max(0, Math.floor(Number(opts.extraPrice) || 0));
        let partner = opts.partnerId ? shopItem(opts.partnerId) : null;
        let quantity = Math.max(1, Math.floor(Number(opts.quantity) || 0));
        if (!extraPrice && !partner && quantity < 2) {
            const snacks = SHOP.filter((entry) => entry.kind === 'snack' && (!shop || entry.id !== shop.id));
            if (shop && shop.kind === 'snack' && shop.price <= 8) {
                quantity = 2;
            } else if (snacks.length) {
                partner = snacks[(shop && shop.id ? shop.id.length : 0) % snacks.length];
            } else {
                quantity = 2;
            }
        }
        if (quantity >= 2 && shop) {
            extraPrice = price * (quantity - 1);
            const total = price * quantity;
            return {
                kind: 'altogether',
                extraPrice,
                price,
                quantity,
                partner: null,
                answer: total,
                prompt: `${quantity} × ${shop.title} (${price} coins each). How much altogether?`
            };
        }
        if (partner) extraPrice = partner.price;
        const total = price + extraPrice;
        const partnerTitle = partner ? partner.title : 'a snack';
        return {
            kind: 'altogether',
            extraPrice,
            price,
            quantity: 1,
            partner: partner,
            answer: total,
            prompt: `${shop ? shop.title : 'This item'} is ${price} coins and ${partnerTitle} is ${extraPrice} coins. How much altogether?`
        };
    }

    function grantShopItem(state, item) {
        const next = normalizeState(state);
        if (!item) return next;
        if (!next.items.includes(item.id)) next.items.push(item.id);
        if (item.kind === 'decoration' && !next.decorations.includes(item.id)) {
            next.decorations.push(item.id);
        }
        if (item.body || storyById(item.id)) {
            const token = storyToken(item.id);
            if (!next.items.includes(token)) next.items.push(token);
            next.unlocked_stories = storiesFrom(next.items, next.unlocked_stories);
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
        if (storyById(item.id) && !allPostcardsCollected(current)) {
            return { ok: false, state: current, error: 'Collect every postcard to unlock stories' };
        }
        const storyOwned = storyById(item.id) && current.unlocked_stories.includes(item.id);
        if (item.kind !== 'snack' && (current.items.includes(item.id) || storyOwned) && item.price > 0) {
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
        const key = quizKey(postcardId, questionIndex);
        const already = (current.answered_quizzes || []).includes(key);
        let bonus = 0;
        if (!already) {
            current.coins += POSTCARD_BONUS_COINS;
            current.traits.curious += 1;
            current.items = unionIds(current.items, [quizToken(postcardId, questionIndex)]);
            current.answered_quizzes = unionIds(current.answered_quizzes, [key]);
            bonus = POSTCARD_BONUS_COINS;
        }
        if (card.sticker) current.stickers = unionIds(current.stickers, [card.sticker]);
        return { ok: true, state: normalizeState(current), bonus, replay: already };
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

        function resetPending() {
            try { return Boolean(storage.getItem(RESET_KEY)); } catch (_) { return false; }
        }

        function markResetPending(stamp) {
            try { storage.setItem(RESET_KEY, stamp || nowIso()); } catch (_) { /* ignore */ }
        }

        function clearResetPending() {
            try { storage.removeItem(RESET_KEY); } catch (_) { /* ignore */ }
        }

        async function resetProgress() {
            const clean = save(resetState());
            markResetPending(clean.updated_at);
            setStatus('syncing');
            try {
                await pushState(clean);
                await pushEvent({
                    event_type: 'reset',
                    source: 'parent',
                    coins_delta: 0,
                    xp_delta: 0,
                    meta: { reset: true }
                });
                clearResetPending();
                setStatus('synced');
            } catch (_) {
                setStatus('offline');
            }
            return load();
        }

        async function syncFromCloud() {
            setStatus('syncing');
            try {
                if (resetPending()) {
                    const clean = load();
                    await pushState(clean);
                    clearResetPending();
                    setStatus('synced');
                    return clean;
                }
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
            resetProgress,
            onChange,
            getStatus() { return syncStatus; }
        };
    }

    const api = {
        PET_ID,
        STORAGE_KEY,
        MUTE_KEY,
        RESET_KEY,
        XP_PER_LEVEL,
        FEED_COST,
        CHECKIN_COINS,
        TRAVEL_COST,
        ROUND_COINS,
        ROUND_XP,
        CHECKOUT_BONUS_COINS,
        POSTCARD_BONUS_COINS,
        QUEST_BONUS_COINS,
        QUEST_BONUS_XP,
        QUIZ_PREFIX,
        QUEST_PREFIX,
        STORY_PREFIX,
        CARE_PREFIX,
        CARE_CAP,
        TRIP_PREFIX,
        MAIL_PREFIX,
        TRAVEL_AWAY_MS,
        FOODS,
        PACK_SNACKS,
        PACK_CHARMS,
        SLEEP_AFTER_MS,
        SUPABASE_URL,
        SUPABASE_KEY,
        SCENES,
        POSTCARDS,
        STICKERS,
        SHOP,
        STORIES,
        DAILY_QUESTS,
        DEFAULT_TRAITS,
        defaultState,
        resetState,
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
        nextCitySticker,
        nextAnyCitySticker,
        canTravel,
        sendOnTrip,
        foodById,
        foodReaction,
        tripInfo,
        mailInfo,
        isTraveling,
        hasUnreadMail,
        canDepart,
        nextTripCity,
        departOnTrip,
        arriveFromTrip,
        maybeArriveFromTrip,
        openMailbox,
        companionView,
        postcardById,
        shopItem,
        storyById,
        sceneById,
        quizKey,
        isMetaItem,
        shopOwnedIds,
        allPostcardsCollected,
        dailyQuestState,
        markDailyQuest,
        claimDailyQuests,
        careCount,
        remainingCare,
        careHint,
        applyCare,
        cityPostcardCount,
        paidForChange,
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
