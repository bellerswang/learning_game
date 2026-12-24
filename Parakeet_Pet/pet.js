(function () {
    'use strict';

    const SPRITES = {
        happy: 'assets/happy.webp',
        eating: 'assets/eating.webp',
        sleepy: 'assets/sleepy.webp',
        hat: 'assets/hat.webp',
        excited: 'assets/excited.webp'
    };

    const SCENE_COPY = {
        barcelona_balcony: { eyebrow: "May's Barcelona balcony", alt: 'Sunny Barcelona balcony with mosaic tiles' },
        park_guell: { eyebrow: "May's Park Güell terrace", alt: 'Park Güell mosaic plaza' },
        paris: { eyebrow: "May's Paris café balcony", alt: 'Paris Seine-side café with the Eiffel Tower' },
        london: { eyebrow: "May's London park balcony", alt: 'London park lawn with Big Ben' }
    };

    const SCENE_ASSETS = ['assets/room-bg.webp', 'assets/park-guell-bg.webp', 'assets/paris-bg.webp', 'assets/london-bg.webp'];

    const store = window.PetState.createPetStore();
    const els = {
        name: document.getElementById('pet-name'),
        title: document.getElementById('shell-title'),
        eyebrow: document.getElementById('scene-eyebrow'),
        stageBadge: document.getElementById('stage-badge'),
        stageCopy: document.getElementById('stage-copy'),
        level: document.getElementById('stat-level'),
        xp: document.getElementById('stat-xp'),
        xpFill: document.getElementById('xp-fill'),
        happy: document.getElementById('stat-happy'),
        happyFill: document.getElementById('happy-fill'),
        coins: document.getElementById('stat-coins'),
        energy: document.getElementById('stat-energy'),
        energyMeter: document.getElementById('energy-meter'),
        sync: document.getElementById('sync-pill'),
        stageBg: document.getElementById('stage-bg'),
        decor: document.getElementById('scene-decor'),
        unlockBanner: document.getElementById('unlock-banner'),
        sprite: document.getElementById('pet-sprite'),
        stage: document.querySelector('.stage-card'),
        fx: document.getElementById('scene-fx'),
        mood: document.getElementById('mood-float'),
        feedBtn: document.getElementById('feed-btn'),
        petTickle: document.getElementById('pet-tickle'),
        playBtn: document.getElementById('play-btn'),
        accessory: document.getElementById('accessory-badge'),
        beret: document.getElementById('accessory-beret'),
        umbrella: document.getElementById('accessory-umbrella'),
        bubble: document.getElementById('speech-bubble'),
        mute: document.getElementById('mute-toggle'),
        checkin: document.getElementById('checkin-btn'),
        checkinPill: document.getElementById('checkin-pill'),
        travelQuick: document.getElementById('travel-quick'),
        hat: document.getElementById('toggle-hat'),
        overlay: document.getElementById('rename-overlay'),
        renameForm: document.getElementById('rename-form'),
        renameInput: document.getElementById('rename-input'),
        backupStatus: document.getElementById('backup-status'),
        tripBtn: document.getElementById('trip-btn'),
        tripHint: document.getElementById('trip-hint'),
        postcardAlbum: document.getElementById('postcard-album'),
        mapGrid: document.getElementById('map-grid'),
        shopGrid: document.getElementById('shop-grid'),
        ownedAccessories: document.getElementById('owned-accessories'),
        ownedDecorations: document.getElementById('owned-decorations'),
        ownedStories: document.getElementById('owned-stories'),
        stickerAlbum: document.getElementById('sticker-album'),
        traitList: document.getElementById('trait-list'),
        postcardOverlay: document.getElementById('postcard-overlay'),
        postcardArt: document.getElementById('postcard-art'),
        postcardTitle: document.getElementById('postcard-title'),
        postcardStory: document.getElementById('postcard-story'),
        postcardQuestions: document.getElementById('postcard-questions'),
        postcardHint: document.getElementById('postcard-hint'),
        postcardFacts: document.getElementById('postcard-facts'),
        checkoutOverlay: document.getElementById('checkout-overlay'),
        checkoutForm: document.getElementById('checkout-form'),
        checkoutItem: document.getElementById('checkout-item'),
        checkoutPrompt: document.getElementById('checkout-prompt'),
        checkoutInput: document.getElementById('checkout-input'),
        checkoutHint: document.getElementById('checkout-hint'),
        travelFlight: document.getElementById('travel-flight'),
        foodTray: document.getElementById('food-tray'),
        resetBtn: document.getElementById('reset-data'),
        resetOverlay: document.getElementById('reset-overlay'),
        resetTitle: document.getElementById('reset-title'),
        resetCopy: document.getElementById('reset-copy'),
        resetCancel: document.getElementById('reset-cancel'),
        resetNext: document.getElementById('reset-next'),
        resetConfirm: document.getElementById('reset-confirm'),
        petHit: document.getElementById('pet-hit'),
        awayNote: document.getElementById('away-note'),
        callHome: document.getElementById('call-home'),
        mailBox: document.getElementById('mail-box'),
        packOverlay: document.getElementById('pack-overlay'),
        packSnacks: document.getElementById('pack-snacks'),
        packCharms: document.getElementById('pack-charms'),
        packFly: document.getElementById('pack-fly'),
        catchLayer: document.getElementById('catch-layer'),
        catchScore: document.getElementById('catch-score'),
        gameExit: document.getElementById('game-exit'),
        gameLeft: document.getElementById('game-left'),
        gameRight: document.getElementById('game-right'),
        questList: document.getElementById('quest-list'),
        questClaim: document.getElementById('quest-claim'),
        popups: document.getElementById('reward-popups'),
        storyOverlay: document.getElementById('story-overlay'),
        storyTitle: document.getElementById('story-title'),
        storyBody: document.getElementById('story-body')
    };

    let sleepy = false;
    let spriteTimer = null;
    let busy = false;
    let activeTab = 'learn';
    let checkoutState = null;
    let openPostcardId = null;
    let lastStats = null;
    let idleTimer = null;
    let zzzTimer = null;
    let audioCtx = null;
    let cachedVoices = [];
    let packedSnack = 'apple';
    let packedCharm = 'mosaic';
    let awayTimer = null;
    let catchGame = null;
    let dragFood = null;
    let rubStroke = 0;
    let rubLast = null;
    let rubbed = false;
    let petX = 50;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const IDLE_MOVES = ['is-tilting', 'is-hopping', 'is-fluttering', 'mood'];
    const MOOD_ICONS = ['♪', '✨', '💛'];
    const PREFERRED_VOICES = [
        'Serena',
        'Daniel',
        'Martha',
        'Arthur',
        'Kate',
        'Google UK English Female',
        'Google UK English Male'
    ];

    function unlockAudio() {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            if (!audioCtx) audioCtx = new AC();
            if (audioCtx.state === 'suspended') audioCtx.resume();
        } catch (_) { /* Audio is optional */ }
    }

    function tone(ctx, freq, start, dur, type, gainValue) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(gainValue || 0.12, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
    }

    function playSfx(kind) {
        if (store.isMuted()) return;
        try {
            unlockAudio();
            if (!audioCtx) return;
            const now = audioCtx.currentTime;
            if (kind === 'chirp') {
                tone(audioCtx, 1480, now, 0.09, 'triangle', 0.11);
                tone(audioCtx, 1960, now + 0.1, 0.12, 'triangle', 0.1);
            } else if (kind === 'crunch') {
                tone(audioCtx, 420, now, 0.05, 'square', 0.05);
                tone(audioCtx, 280, now + 0.05, 0.06, 'square', 0.045);
                tone(audioCtx, 510, now + 0.11, 0.05, 'triangle', 0.06);
            } else if (kind === 'chime') {
                tone(audioCtx, 784, now, 0.22, 'sine', 0.09);
                tone(audioCtx, 1174, now + 0.08, 0.28, 'sine', 0.07);
            } else if (kind === 'coin') {
                tone(audioCtx, 1318, now, 0.08, 'square', 0.06);
                tone(audioCtx, 1760, now + 0.07, 0.12, 'triangle', 0.08);
            } else if (kind === 'melody') {
                tone(audioCtx, 523, now, 0.12, 'triangle', 0.09);
                tone(audioCtx, 659, now + 0.12, 0.12, 'triangle', 0.09);
                tone(audioCtx, 784, now + 0.24, 0.12, 'triangle', 0.1);
                tone(audioCtx, 1046, now + 0.36, 0.2, 'triangle', 0.1);
            } else if (kind === 'spin') {
                tone(audioCtx, 660, now, 0.08, 'triangle', 0.08);
                tone(audioCtx, 880, now + 0.08, 0.08, 'triangle', 0.08);
                tone(audioCtx, 1174, now + 0.16, 0.14, 'sine', 0.09);
            } else if (kind === 'sour') {
                tone(audioCtx, 310, now, 0.08, 'square', 0.05);
                tone(audioCtx, 246, now + 0.08, 0.1, 'square', 0.05);
                tone(audioCtx, 196, now + 0.18, 0.16, 'triangle', 0.06);
            } else if (kind === 'catch') {
                tone(audioCtx, 988, now, 0.07, 'triangle', 0.08);
                tone(audioCtx, 1318, now + 0.06, 0.1, 'sine', 0.07);
            }
        } catch (_) { /* Sound is optional */ }
    }

    function refreshVoices() {
        try {
            if (!('speechSynthesis' in window)) return;
            cachedVoices = window.speechSynthesis.getVoices() || [];
        } catch (_) {
            cachedVoices = [];
        }
    }

    function pickVoice() {
        const voices = cachedVoices.length ? cachedVoices : [];
        for (let i = 0; i < PREFERRED_VOICES.length; i += 1) {
            const wanted = PREFERRED_VOICES[i].toLowerCase();
            const match = voices.find((voice) => String(voice.name || '').toLowerCase().includes(wanted));
            if (match) return match;
        }
        return voices.find((voice) => /^en-GB/i.test(voice.lang))
            || voices.find((voice) => /^en[-_]?GB/i.test(voice.lang))
            || voices.find((voice) => /^en/i.test(voice.lang))
            || null;
    }

    function speak(text) {
        if (store.isMuted() || !text) return;
        try {
            if (!('speechSynthesis' in window)) return;
            refreshVoices();
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-GB';
            utter.rate = 0.95;
            utter.pitch = 1.08;
            const voice = pickVoice();
            if (voice) utter.voice = voice;
            window.speechSynthesis.speak(utter);
        } catch (_) { /* Voice is optional */ }
    }

    function idleSprite(state) {
        if (sleepy) return SPRITES.sleepy;
        if (state.wearing_hat || state.equipped_accessory === 'barcelona_hat') return SPRITES.hat;
        return SPRITES.happy;
    }

    function clearMotionClasses() {
        els.sprite.classList.remove(
            'is-bouncing',
            'is-feeding',
            'is-petting',
            'is-playing',
            'is-tilting',
            'is-hopping',
            'is-fluttering',
            'is-dozing',
            'is-spinning',
            'is-sour',
            'is-swaying',
            'is-catching',
            'is-flying'
        );
    }

    function setSprite(src, motion) {
        els.sprite.src = src;
        clearMotionClasses();
        void els.sprite.offsetWidth;
        els.sprite.classList.add(motion || 'is-bouncing');
    }

    function say(text, sprite, motion) {
        els.bubble.textContent = text;
        if (sprite) setSprite(sprite, motion);
        speak(text);
        clearTimeout(spriteTimer);
        spriteTimer = setTimeout(() => {
            clearMotionClasses();
            els.sprite.src = idleSprite(store.load());
            syncIdlePose();
        }, 2600);
    }

    function isEvening(now) {
        const hour = (now instanceof Date ? now : new Date()).getHours();
        return hour >= 19 || hour < 7;
    }

    function syncIdlePose() {
        const dozing = sleepy || isEvening();
        els.sprite.classList.toggle('is-dozing', dozing && !busy);
        if (els.stage) els.stage.classList.toggle('is-evening', isEvening());
        if (dozing) startZzz();
        else stopZzz();
    }

    function spawnParticle(glyph, left, top) {
        if (reduceMotion || !els.fx || !glyph) return;
        const node = document.createElement('span');
        node.className = 'scene-particle';
        node.textContent = glyph;
        node.style.left = left;
        node.style.top = top;
        els.fx.appendChild(node);
        setTimeout(() => node.remove(), 1200);
    }

    function playCareFx(action) {
        if (action === 'feed') {
            setSprite(els.sprite.src, 'is-feeding');
            spawnParticle('💛', '42%', '38%');
            spawnParticle('💛', '58%', '34%');
            spawnParticle('•', '48%', '52%');
            spawnParticle('•', '54%', '56%');
        } else if (action === 'pet') {
            setSprite(els.sprite.src, 'is-petting');
            spawnParticle('♪', '40%', '30%');
            spawnParticle('💛', '60%', '28%');
        } else if (action === 'play') {
            setSprite(els.sprite.src, 'is-playing');
            spawnParticle('✨', '50%', '24%');
        }
    }

    function showMood(icon) {
        if (!els.mood || reduceMotion) return;
        els.mood.hidden = false;
        els.mood.textContent = icon;
        clearTimeout(showMood.timer);
        showMood.timer = setTimeout(() => { els.mood.hidden = true; }, 1400);
    }

    function playIdleMicro() {
        if (busy || reduceMotion || document.hidden) return;
        const pick = IDLE_MOVES[Math.floor(Math.random() * IDLE_MOVES.length)];
        if (pick === 'mood') {
            showMood(MOOD_ICONS[Math.floor(Math.random() * MOOD_ICONS.length)]);
            return;
        }
        if (sleepy) {
            spawnParticle('Zzz', '62%', '18%');
            return;
        }
        clearMotionClasses();
        void els.sprite.offsetWidth;
        els.sprite.classList.add(pick);
        setTimeout(() => {
            els.sprite.classList.remove(pick);
            syncIdlePose();
        }, 900);
    }

    function scheduleIdle() {
        clearTimeout(idleTimer);
        const wait = 4000 + Math.random() * 3000;
        idleTimer = setTimeout(() => {
            playIdleMicro();
            scheduleIdle();
        }, wait);
    }

    function startZzz() {
        if (reduceMotion || zzzTimer) return;
        zzzTimer = setInterval(() => {
            if (!document.hidden) spawnParticle('Zzz', `${58 + Math.random() * 10}%`, `${14 + Math.random() * 8}%`);
        }, 2200);
    }

    function stopZzz() {
        clearInterval(zzzTimer);
        zzzTimer = null;
    }

    function renderCareHints(state) {
        const feedHint = window.PetState.careHint(state, 'feed');
        const petHint = window.PetState.careHint(state, 'pet');
        const playHint = window.PetState.careHint(state, 'play');
        const feedFull = feedHint === 'Full!';
        if (els.feedBtn) els.feedBtn.textContent = feedFull ? '🍎 Feed · Full!' : `🍎 Feed · ${feedHint}`;
        if (els.petTickle) els.petTickle.textContent = petHint === 'Cuddles!' ? '💚 Pet / Tickle · Cuddles!' : `💚 Pet / Tickle · ${petHint}`;
        if (els.playBtn) els.playBtn.textContent = playHint === 'Playtime!' ? '✨ Play · Playtime!' : `✨ Play · ${playHint}`;
        [els.feedBtn, els.petTickle, els.playBtn].forEach((btn) => {
            if (btn) btn.disabled = false;
        });
        document.querySelectorAll('.food-item').forEach((btn) => {
            btn.disabled = false;
        });
    }

    function floatReward(text) {
        if (!text || !els.popups) return;
        const node = document.createElement('div');
        node.className = 'reward-float';
        node.textContent = text;
        els.popups.appendChild(node);
        setTimeout(() => node.remove(), 1200);
    }

    function noteRewards(state) {
        if (!lastStats) {
            lastStats = { coins: state.coins, energy: state.travel_energy, xp: state.intimacy_xp };
            return;
        }
        if (state.coins > lastStats.coins) {
            floatReward(`+${state.coins - lastStats.coins} 🪙`);
            playSfx('coin');
        }
        if (state.travel_energy > lastStats.energy) floatReward(`+${state.travel_energy - lastStats.energy} ⚡`);
        if (state.intimacy_xp > lastStats.xp) floatReward(`+${state.intimacy_xp - lastStats.xp} XP`);
        if (window.PetState.levelFromXp(state.intimacy_xp) > window.PetState.levelFromXp(lastStats.xp)) {
            playSfx('melody');
        }
        lastStats = { coins: state.coins, energy: state.travel_energy, xp: state.intimacy_xp };
    }

    function stageSpeech(state) {
        const title = window.PetState.stageTitle(state.stage);
        if (state.stage === 'super_parakeet') return `I am a ${title}! Shall we fly somewhere new?`;
        if (state.stage === 'world_traveler') return `I am a ${title}. I love collecting postcards with you.`;
        if (state.stage === 'little_explorer') return `I am a ${title}. Learning games help me grow.`;
        return `Hello! I am ${state.pet_name}. Come and play on the balcony.`;
    }

    function showTab(name) {
        activeTab = name;
        document.querySelectorAll('.tab-btn').forEach((btn) => {
            btn.classList.toggle('is-active', btn.getAttribute('data-tab') === name);
        });
        document.querySelectorAll('.tab-panel').forEach((panel) => {
            panel.hidden = panel.getAttribute('data-panel') !== name;
        });
    }

    function renderDecor(state) {
        els.decor.innerHTML = '';
        window.PetState.SHOP.filter((item) => item.kind === 'decoration').forEach((item) => {
            if (!window.PetState.isDecorationPlaced(state, item.id)) return;
            const chip = document.createElement('span');
            chip.className = 'decor-item';
            chip.dataset.slot = item.slot || 'left';
            chip.textContent = item.slot === 'top' ? '✨ ✨ ✨ ✨ ✨' : item.emoji;
            chip.title = item.title;
            els.decor.appendChild(chip);
        });
    }

    function renderAccessory(state) {
        const id = state.equipped_accessory;
        els.beret.hidden = id !== 'paris_beret';
        els.umbrella.hidden = id !== 'london_umbrella';
        els.accessory.hidden = true;
        els.accessory.textContent = '';
    }

    function renderQuests(state) {
        const info = window.PetState.dailyQuestState(state);
        els.questList.innerHTML = '';
        info.quests.forEach((quest) => {
            const row = document.createElement('div');
            row.className = 'quest-item' + (info.done[quest.id] ? ' is-done' : '');
            row.innerHTML = `<span>${info.done[quest.id] ? '✅' : '⭐'} ${quest.title}</span><small>${quest.hint}</small>`;
            els.questList.appendChild(row);
        });
        const questReady = info.complete && !info.claimed;
        els.questClaim.disabled = false;
        els.questClaim.setAttribute('aria-disabled', questReady ? 'false' : 'true');
        els.questClaim.textContent = info.claimed ? 'Quest bonus collected' : 'Collect quest bonus';
    }

    function renderTravel(state) {
        const traveling = window.PetState.isTraveling(state);
        const ready = window.PetState.canDepart(state);
        els.tripBtn.disabled = false;
        els.tripBtn.setAttribute('aria-disabled', ready ? 'false' : 'true');
        els.tripBtn.classList.toggle('is-ready', ready);
        if (els.travelQuick) {
            els.travelQuick.classList.toggle('is-ready', ready);
            els.travelQuick.setAttribute('aria-disabled', traveling || !ready ? 'true' : 'false');
        }
        els.tripHint.textContent = traveling
            ? 'Paco is flying right now…'
            : ready
                ? 'Paco has enough Travel Energy for a trip!'
                : `Paco has ${state.travel_energy} Travel Energy. Collect 3 to fly.`;
        els.postcardAlbum.innerHTML = '';
        window.PetState.POSTCARDS.forEach((card) => {
            const owned = state.postcards.includes(card.id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'postcard-card' + (owned ? '' : ' is-mystery');
            btn.disabled = !owned;
            btn.innerHTML = `<img src="${card.image}" alt="${owned ? card.title : 'Mystery postcard'}" width="900" height="675"><span>${owned ? card.title : 'Mystery postcard'}</span>`;
            if (!owned) {
                const mask = document.createElement('span');
                mask.className = 'mystery-mask';
                mask.textContent = '?';
                btn.appendChild(mask);
            } else {
                btn.addEventListener('click', () => openPostcard(card.id));
            }
            els.postcardAlbum.appendChild(btn);
        });
    }

    function renderMap(state) {
        els.mapGrid.innerHTML = '';
        window.PetState.SCENES.forEach((scene) => {
            const unlocked = state.unlocked_scenes.includes(scene.id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'map-card' + (unlocked ? '' : ' is-locked');
            btn.disabled = !unlocked;
            btn.innerHTML = `<img src="${scene.image}" alt="${unlocked ? scene.title : 'Locked scene'}" width="1024" height="640"><span>${unlocked ? scene.title : 'Locked · collect 2 postcards'}</span>`;
            if (!unlocked) {
                const mask = document.createElement('span');
                mask.className = 'mystery-mask';
                mask.textContent = '?';
                btn.appendChild(mask);
            } else {
                btn.addEventListener('click', () => flyToScene(scene.id));
            }
            els.mapGrid.appendChild(btn);
        });
    }

    function shopEntries(state) {
        const items = window.PetState.SHOP.slice();
        if (window.PetState.allPostcardsCollected(state)) {
            window.PetState.STORIES.forEach((story) => {
                items.push({ ...story, kind: 'story' });
            });
        }
        return items;
    }

    function renderShop(state) {
        els.shopGrid.innerHTML = '';
        shopEntries(state).forEach((item) => {
            const owned = item.kind !== 'snack' && (
                state.items.includes(item.id) ||
                item.price === 0 ||
                (item.kind === 'story' && state.unlocked_stories.includes(item.id))
            );
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'shop-card';
            btn.innerHTML = `<span>${item.emoji} ${item.title}</span><span>${owned ? 'Owned' : item.price + ' coins'}</span>`;
            btn.addEventListener('click', () => startCheckout(item.id));
            els.shopGrid.appendChild(btn);
        });

        els.ownedAccessories.innerHTML = '<p>Wear an accessory</p>';
        window.PetState.SHOP.filter((item) => item.kind === 'accessory' && state.items.includes(item.id)).forEach((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'care-btn';
            btn.textContent = state.equipped_accessory === item.id ? `Take off ${item.title}` : `Wear ${item.title}`;
            btn.addEventListener('click', () => wearAccessory(item.id));
            els.ownedAccessories.appendChild(btn);
        });

        els.ownedDecorations.innerHTML = '<p>Place decorations</p>';
        window.PetState.SHOP.filter((item) => item.kind === 'decoration' && window.PetState.ownsDecoration(state, item.id)).forEach((item) => {
            const placed = window.PetState.isDecorationPlaced(state, item.id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'care-btn';
            btn.textContent = placed ? `Put away ${item.title}` : `Place ${item.title}`;
            btn.addEventListener('click', () => toggleDecor(item.id, placed));
            els.ownedDecorations.appendChild(btn);
        });

        els.ownedStories.innerHTML = '<p>Bonus mini-stories</p>';
        if (!window.PetState.allPostcardsCollected(state)) {
            const note = document.createElement('p');
            note.textContent = 'Collect all 9 postcards to unlock bonus mini-stories in the shop.';
            els.ownedStories.appendChild(note);
        }
        window.PetState.STORIES.filter((story) => state.unlocked_stories.includes(story.id)).forEach((story) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'care-btn';
            btn.textContent = `Read ${story.title}`;
            btn.addEventListener('click', () => openStory(story.id));
            els.ownedStories.appendChild(btn);
        });
    }

    function renderStickers(state) {
        const cities = [
            ['barcelona', 'Barcelona'],
            ['paris', 'Paris'],
            ['london', 'London']
        ];
        els.stickerAlbum.innerHTML = '';
        cities.forEach(([id, label]) => {
            const group = window.PetState.STICKERS.filter((item) => item.city === id);
            const owned = group.filter((item) => state.stickers.includes(item.id)).length;
            const block = document.createElement('section');
            block.className = 'city-block';
            block.innerHTML = `<h3>${label} · ${owned} / ${group.length}</h3>`;
            const grid = document.createElement('div');
            grid.className = 'sticker-grid';
            group.forEach((item) => {
                const card = document.createElement('article');
                const unlocked = state.stickers.includes(item.id);
                card.className = 'sticker-card' + (unlocked ? '' : ' is-locked');
                card.innerHTML = `<strong>${unlocked ? item.emoji : '❔'}</strong><span>${unlocked ? item.title : 'Keep travelling'}</span>`;
                grid.appendChild(card);
            });
            block.appendChild(grid);
            els.stickerAlbum.appendChild(block);
        });
    }

    function renderTraits(state) {
        const title = window.PetState.stageTitle(state.stage);
        els.stageCopy.textContent = `Paco is a ${title}. Traits only go up as you learn and care.`;
        const rows = [
            ['curious', 'Curious', 'English and Facts games'],
            ['clever', 'Clever', 'Maths games and shop checkout'],
            ['kind', 'Kind', 'Feeding, petting, playing, check-in']
        ];
        els.traitList.innerHTML = '';
        rows.forEach(([key, label, hint]) => {
            const value = state.traits[key] || 0;
            const card = document.createElement('article');
            card.className = 'trait-card';
            card.innerHTML = `<strong>${label} · ${value}</strong><div class="trait-track" aria-hidden="true"><i style="width:${Math.min(100, value * 8)}%"></i></div><small>${hint}</small>`;
            els.traitList.appendChild(card);
        });
    }

    function renderEnergy(state) {
        const filled = Math.min(3, Math.max(0, state.travel_energy));
        els.energy.textContent = String(state.travel_energy);
        els.energyMeter.classList.toggle('is-full', state.travel_energy >= 3);
        els.energyMeter.querySelectorAll('.energy-slots i').forEach((slot, index) => {
            slot.classList.toggle('is-on', index < filled);
        });
    }

    function render(state, status) {
        const current = state || store.load();
        sleepy = window.PetState.isSleepy(current);
        const scene = window.PetState.sceneById(current.current_scene);
        const copy = SCENE_COPY[scene.id] || SCENE_COPY.barcelona_balcony;
        els.name.textContent = current.pet_name;
        els.title.textContent = current.pet_name;
        els.eyebrow.textContent = copy.eyebrow;
        els.stageBadge.textContent = window.PetState.stageTitle(current.stage);
        els.stageBadge.dataset.stage = current.stage;
        els.level.textContent = `Lv ${current.intimacy_level}`;
        const into = window.PetState.xpIntoLevel(current.intimacy_xp);
        els.xp.textContent = `${into} / ${window.PetState.XP_PER_LEVEL} XP`;
        els.xpFill.style.width = `${Math.round(window.PetState.xpProgress(current.intimacy_xp) * 100)}%`;
        els.happy.textContent = String(current.happiness);
        els.happyFill.style.width = `${current.happiness}%`;
        els.coins.textContent = String(current.coins);
        renderEnergy(current);
        els.stageBg.src = scene.image;
        els.stageBg.alt = copy.alt;
        els.hat.textContent = current.wearing_hat ? '🎩 Take Hat Off' : '🎩 Mosaic Hat';
        const canCheck = window.PetState.canCheckIn(current);
        els.checkin.disabled = !canCheck;
        els.checkin.textContent = canCheck ? '🌞 Daily Check-in · +15 coins' : '🌞 Checked in today';
        if (els.checkinPill) els.checkinPill.hidden = !canCheck;
        const sync = status || store.getStatus();
        els.sync.textContent = sync === 'synced' ? '☁️ Synced' : sync === 'syncing' ? '☁️ Syncing…' : '📱 Offline saved';
        els.mute.setAttribute('aria-pressed', String(store.isMuted()));
        els.mute.textContent = store.isMuted() ? 'Sound off' : 'Sound on';
        const traveling = window.PetState.isTraveling(current);
        const unread = window.PetState.hasUnreadMail(current);
        if (els.stage) {
            els.stage.classList.toggle('is-traveling', traveling);
            els.stage.classList.toggle('is-playing-game', Boolean(catchGame));
        }
        if (els.petHit) {
            els.petHit.classList.toggle('is-away', traveling);
            els.petHit.hidden = traveling;
            if (!catchGame) els.petHit.style.left = '50%';
        }
        if (els.awayNote) {
            els.awayNote.hidden = !traveling;
            if (traveling) {
                const trip = window.PetState.tripInfo(current);
                els.awayNote.textContent = `Paco is flying to ${trip.cityTitle}! Play 1 learning game or wait a moment for a surprise!`;
            }
        }
        if (els.callHome) els.callHome.hidden = !traveling;
        if (els.mailBox) els.mailBox.hidden = !unread;
        if (traveling && els.foodTray) els.foodTray.hidden = true;
        if (!busy && !traveling) els.sprite.src = idleSprite(current);
        if (traveling && !busy) {
            els.bubble.textContent = `Paco is flying to ${window.PetState.tripInfo(current).cityTitle}! Play 1 learning game or wait a moment for a surprise!`;
        } else if (unread && !busy) {
            els.bubble.textContent = 'A glowing mailbox! Tap 📬 for Paco\'s postcard.';
        } else if (sleepy && !busy) {
            els.bubble.textContent = 'I missed you! Tap me to wake up!';
        }
        renderCareHints(current);
        syncIdlePose();
        noteRewards(current);
        renderDecor(current);
        renderAccessory(current);
        renderTravel(current);
        renderMap(current);
        renderShop(current);
        renderStickers(current);
        renderTraits(current);
        renderQuests(current);
        showTab(activeTab);
    }

    function persist(mutator, event, speech, sprite, motion) {
        const state = store.load();
        mutator(state);
        state.happiness = Math.min(100, state.happiness);
        state.intimacy_level = window.PetState.levelFromXp(state.intimacy_xp);
        if (event && event.kind_care) {
            state.traits = state.traits || { curious: 0, clever: 0, kind: 0 };
            state.traits.kind += 1;
        }
        const saved = store.save(state);
        store.syncPush(saved, event);
        render(saved);
        if (speech) {
            busy = true;
            say(speech, sprite, motion);
            setTimeout(() => { busy = false; syncIdlePose(); }, 2600);
        }
        return saved;
    }

    function spriteFromKey(key, state) {
        if (key === 'eating') return SPRITES.eating;
        if (key === 'excited') return SPRITES.excited;
        if (key === 'sleepy') return SPRITES.sleepy;
        if (key === 'hat') return SPRITES.hat;
        return idleSprite(state || store.load());
    }

    function finishCare(result, action, source) {
        const saved = store.save(result.state);
        store.syncPush(saved, {
            event_type: action === 'pet' ? 'pet' : action,
            source: source || (action === 'pet' ? 'tickle' : 'pet'),
            coins_delta: result.coins_delta,
            xp_delta: result.xp_delta,
            meta: { rewarded: Boolean(result.rewarded), remaining: result.remaining, food: source || null }
        });
        busy = true;
        render(saved);
        const motionMap = { crunch: 'is-feeding', spin: 'is-spinning', sour: 'is-sour', play: 'is-playing', pet: 'is-swaying' };
        const motion = motionMap[result.motion] || (action === 'feed' ? 'is-feeding' : action === 'play' ? 'is-playing' : 'is-swaying');
        say(result.speech, spriteFromKey(result.sprite, saved), motion);
        playCareFx(action);
        setTimeout(() => { busy = false; syncIdlePose(); }, 2600);
        return saved;
    }

    function wakeUp() {
        sleepy = false;
        persist((state) => {
            state.happiness = Math.min(100, state.happiness + 6);
            state.intimacy_xp += 2;
        }, {
            event_type: 'wake',
            source: 'pet',
            coins_delta: 0,
            xp_delta: 2,
            kind_care: true,
            meta: {}
        }, 'Good morning! I am so glad you are here.', SPRITES.excited);
    }

    function guardAwake() {
        if (!sleepy) return true;
        wakeUp();
        return false;
    }

    function markCareQuest() {
        const marked = window.PetState.markDailyQuest(store.load(), 'care');
        store.save(marked);
    }

    function guardHome() {
        if (window.PetState.isTraveling(store.load())) {
            say('Paco is flying right now…', idleSprite(store.load()));
            return false;
        }
        return true;
    }

    function feed(kind) {
        if (!guardAwake() || !guardHome()) return;
        const result = window.PetState.applyCare(store.load(), 'feed', { food: kind });
        if (!result.ok) {
            say(result.speech, idleSprite(store.load()));
            return;
        }
        playSfx(result.sfx || 'crunch');
        finishCare(result, 'feed', kind);
        markCareQuest();
        render();
        if (els.foodTray) els.foodTray.hidden = false;
    }

    function petTickle(fromRub) {
        if (!guardAwake() || !guardHome()) return;
        const result = window.PetState.applyCare(store.load(), 'pet');
        playSfx('chime');
        finishCare(result, 'pet', fromRub ? 'rub' : 'tickle');
        markCareQuest();
        render();
    }

    function play() {
        if (!guardAwake() || !guardHome()) return;
        startCatchGame();
    }

    function toggleHat() {
        if (!guardAwake()) return;
        const wearing = !store.load().wearing_hat;
        persist((state) => {
            state.wearing_hat = wearing;
            state.equipped_accessory = wearing ? 'barcelona_hat' : null;
            state.happiness = Math.min(100, state.happiness + 3);
            state.intimacy_xp += 2;
        }, {
            event_type: 'hat',
            source: 'barcelona_hat',
            coins_delta: 0,
            xp_delta: 2,
            kind_care: true,
            meta: { wearing_hat: wearing }
        }, wearing ? 'Look at my Barcelona mosaic hat!' : 'Hat off! The sun feels warm.', wearing ? SPRITES.hat : SPRITES.happy);
    }

    function checkIn() {
        if (!guardAwake()) return;
        const state = store.load();
        if (!window.PetState.canCheckIn(state)) {
            say('You already checked in today. Come back tomorrow for more coins!', idleSprite(state));
            return;
        }
        persist((next) => {
            next.coins += window.PetState.CHECKIN_COINS;
            next.intimacy_xp += 3;
            next.happiness = Math.min(100, next.happiness + 5);
            next.last_checkin_date = window.PetState.localDateKey();
        }, {
            event_type: 'checkin',
            source: 'daily',
            coins_delta: window.PetState.CHECKIN_COINS,
            xp_delta: 3,
            kind_care: true,
            meta: { date: window.PetState.localDateKey() }
        }, 'Welcome back! Here are today\'s coins.', SPRITES.excited);
    }

    function flyToScene(sceneId) {
        const state = store.load();
        if (!state.unlocked_scenes.includes(sceneId)) return;
        const saved = store.save(window.PetState.setScene(state, sceneId));
        store.syncPush(saved, {
            event_type: 'scene',
            source: 'map',
            coins_delta: 0,
            xp_delta: 0,
            meta: { scene: sceneId }
        });
        render(saved);
        const scene = window.PetState.sceneById(sceneId);
        say(`Let us visit ${scene.title}!`, SPRITES.excited);
    }

    function openPostcard(id) {
        const card = window.PetState.postcardById(id);
        if (!card) return;
        openPostcardId = id;
        const marked = window.PetState.markDailyQuest(store.load(), 'postcard');
        store.save(marked);
        store.syncPush(marked, {
            event_type: 'postcard_read',
            source: 'travel',
            coins_delta: 0,
            xp_delta: 0,
            meta: { postcard: id }
        });
        els.postcardArt.src = card.image;
        els.postcardArt.alt = card.title;
        els.postcardTitle.textContent = card.title;
        els.postcardStory.textContent = card.story;
        els.postcardHint.textContent = '';
        els.postcardQuestions.innerHTML = '';
        card.questions.forEach((question, index) => {
            const wrap = document.createElement('div');
            wrap.innerHTML = `<p>${question.prompt}</p>`;
            const row = document.createElement('div');
            row.className = 'choice-row';
            question.choices.forEach((choice) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice-btn';
                btn.textContent = choice;
                btn.addEventListener('click', () => answerPostcardQuestion(index, choice));
                row.appendChild(btn);
            });
            wrap.appendChild(row);
            els.postcardQuestions.appendChild(wrap);
        });
        if (card.factsUrl) {
            els.postcardFacts.hidden = false;
            els.postcardFacts.href = card.factsUrl;
        } else {
            els.postcardFacts.hidden = true;
        }
        els.postcardOverlay.hidden = false;
        speak(card.story);
        render();
    }

    function answerPostcardQuestion(index, choice) {
        const result = window.PetState.answerPostcard(store.load(), openPostcardId, index, choice);
        if (!result.ok) {
            els.postcardHint.textContent = 'Good try! Have another look!';
            speak('Good try! Have another look!');
            return;
        }
        const saved = store.save(result.state);
        store.syncPush(saved, {
            event_type: 'postcard_quiz',
            source: 'travel',
            coins_delta: result.bonus,
            xp_delta: 0,
            meta: { postcard: openPostcardId, replay: Boolean(result.replay) }
        });
        render(saved);
        els.postcardHint.textContent = result.bonus
            ? `Yes! Paco found a bonus sticker and +${result.bonus} coins.`
            : 'Yes! Well read. You already earned the coins for this question.';
        speak('Yes! Well read.');
    }

    function renderPackChoices() {
        if (!els.packSnacks || !els.packCharms) return;
        els.packSnacks.innerHTML = '';
        window.PetState.PACK_SNACKS.forEach((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pack-choice' + (packedSnack === item.id ? ' is-picked' : '');
            btn.innerHTML = `<span>${item.emoji}</span>${item.title}`;
            btn.addEventListener('click', () => {
                packedSnack = item.id;
                renderPackChoices();
            });
            els.packSnacks.appendChild(btn);
        });
        els.packCharms.innerHTML = '';
        window.PetState.PACK_CHARMS.forEach((item) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pack-choice' + (packedCharm === item.id ? ' is-picked' : '');
            btn.innerHTML = `<span>${item.emoji}</span>${item.title}`;
            btn.addEventListener('click', () => {
                packedCharm = item.id;
                renderPackChoices();
            });
            els.packCharms.appendChild(btn);
        });
    }

    function openPackSheet() {
        packedSnack = packedSnack || 'apple';
        packedCharm = packedCharm || 'mosaic';
        renderPackChoices();
        if (els.packOverlay) els.packOverlay.hidden = false;
    }

    function closePackSheet() {
        if (els.packOverlay) els.packOverlay.hidden = true;
    }

    function scheduleAwayReturn() {
        clearTimeout(awayTimer);
        const state = store.load();
        if (!window.PetState.isTraveling(state)) return;
        const check = window.PetState.maybeArriveFromTrip(state);
        if (check.arrived) {
            welcomeHome(check);
            return;
        }
        awayTimer = setTimeout(() => {
            const next = window.PetState.maybeArriveFromTrip(store.load());
            if (next.arrived) welcomeHome(next);
            else scheduleAwayReturn();
        }, Math.max(400, check.remainingMs || 1000));
    }

    function welcomeHome(result) {
        const saved = store.save(result.state);
        store.syncPush(saved, {
            event_type: 'travel_return',
            source: 'trip',
            coins_delta: result.duplicate ? 5 : 0,
            xp_delta: 0,
            meta: { postcard: result.postcard ? result.postcard.id : null, unlocked: result.unlockedScene }
        });
        busy = false;
        render(saved);
        playSfx('melody');
        say('I am home! Open the glowing mailbox for a surprise!', SPRITES.excited);
    }

    function bringPacoHome() {
        const result = window.PetState.arriveFromTrip(store.load());
        if (!result.ok) return;
        welcomeHome(result);
    }

    function revealMailbox() {
        const opened = window.PetState.openMailbox(store.load());
        if (!opened.ok) return;
        const saved = store.save(opened.state);
        store.syncPush(saved, {
            event_type: 'mailbox',
            source: 'trip',
            coins_delta: 0,
            xp_delta: 0,
            meta: { postcard: opened.postcard ? opened.postcard.id : null }
        });
        render(saved);
        if (opened.unlockedScene) {
            const scene = window.PetState.sceneById(opened.unlockedScene);
            els.unlockBanner.hidden = false;
            els.unlockBanner.textContent = `Hooray! ${scene.title} is unlocked!`;
            say(`A new scene! We can visit ${scene.title} now.`, SPRITES.excited);
        } else if (opened.postcard) {
            say('I brought you a postcard!', SPRITES.excited);
        } else {
            say('I already have every postcard, so I brought bonus coins!', SPRITES.excited);
        }
        if (opened.postcard) openPostcard(opened.postcard.id);
    }

    function sendTrip() {
        if (!guardAwake()) return;
        const state = store.load();
        if (window.PetState.isTraveling(state)) {
            say('Paco is flying right now… Call him home whenever you like!', idleSprite(state));
            return;
        }
        if (window.PetState.hasUnreadMail(state)) {
            say('Open the glowing mailbox first!', idleSprite(state));
            return;
        }
        if (!window.PetState.canTravel(state)) {
            say('Collect 3 travel energy first!', idleSprite(state));
            showTab('travel');
            return;
        }
        openPackSheet();
    }

    function flyAwayPacked() {
        const result = window.PetState.departOnTrip(store.load(), { snack: packedSnack, charm: packedCharm });
        if (!result.ok) {
            say(result.error === 'Need 3 Travel Energy'
                ? 'Play a learning game to collect 3 Travel Energy, then I can fly!'
                : 'Let us wait a moment, then try again!', idleSprite(store.load()));
            closePackSheet();
            return;
        }
        closePackSheet();
        busy = true;
        playSfx('melody');
        els.travelFlight.hidden = false;
        els.sprite.classList.add('is-flying');
        const saved = store.save(result.state);
        store.syncPush(saved, {
            event_type: 'travel',
            source: 'trip',
            coins_delta: 0,
            xp_delta: 0,
            meta: { city: result.city, snack: packedSnack, charm: packedCharm }
        });
        setTimeout(() => {
            els.travelFlight.hidden = true;
            els.sprite.classList.remove('is-flying');
            busy = false;
            render(saved);
            say(`Paco is flying to ${result.cityTitle}! Play 1 learning game or wait a moment for a surprise!`, SPRITES.excited);
            scheduleAwayReturn();
        }, 1100);
    }

    function startCheckout(itemId) {
        const item = window.PetState.shopItem(itemId);
        const state = store.load();
        if (!item) return;
        if (item.kind === 'story' || item.body) {
            if (state.unlocked_stories.includes(item.id)) {
                openStory(item.id);
                return;
            }
        }
        if (item.price === 0 || (item.kind !== 'snack' && item.kind !== 'story' && !item.body && state.items.includes(item.id))) {
            if (item.kind === 'accessory') wearAccessory(item.id);
            if (item.kind === 'decoration') toggleDecor(item.id, window.PetState.isDecorationPlaced(state, item.id));
            return;
        }
        if (state.coins < item.price) {
            say('Let us play a learning game to earn more coins. You can still pet me or play!', idleSprite(state));
            return;
        }
        const kind = item.price <= 10 ? 'altogether' : 'change';
        const challenge = window.PetState.makeCheckoutChallenge(item, kind === 'change' ? { kind: 'change' } : { kind: 'altogether' });
        checkoutState = { item, challenge };
        els.checkoutItem.textContent = `${item.emoji} ${item.title} · ${item.price} coins`;
        els.checkoutPrompt.textContent = challenge.prompt;
        els.checkoutInput.value = '';
        els.checkoutHint.textContent = 'You can Skip & Buy if you like.';
        els.checkoutOverlay.hidden = false;
        els.checkoutInput.focus();
    }

    function finishPurchase(result, speech) {
        if (!result.ok) {
            els.checkoutHint.textContent = result.error || 'Let us play a learning game to earn more coins.';
            return;
        }
        const saved = store.save(result.state);
        store.syncPush(saved, {
            event_type: 'shop',
            source: result.item.id,
            coins_delta: -result.item.price + (result.bonus || 0),
            xp_delta: 0,
            meta: { item: result.item.id, bonus: result.bonus || 0 }
        });
        els.checkoutOverlay.hidden = true;
        checkoutState = null;
        render(saved);
        say(speech || `Thank you! I love my ${result.item.title}.`, result.item.kind === 'snack' ? SPRITES.eating : SPRITES.excited);
        if (result.item.body) openStory(result.item.id);
    }

    function submitCheckout(event) {
        event.preventDefault();
        if (!checkoutState) return;
        const given = Number(els.checkoutInput.value);
        const result = window.PetState.answerCheckout(store.load(), checkoutState.item, checkoutState.challenge, given);
        if (!result.ok) {
            els.checkoutHint.textContent = "Let's look again!";
            speak("Let's look again!");
            return;
        }
        finishPurchase(result, 'Clever maths! Here is a little bonus.');
    }

    function skipCheckout() {
        if (!checkoutState) return;
        const result = window.PetState.buyItem(store.load(), checkoutState.item.id, { skipCheckout: true });
        finishPurchase(result);
    }

    function wearAccessory(id) {
        const state = store.load();
        const nextId = state.equipped_accessory === id ? null : id;
        const saved = store.save(window.PetState.equipAccessory(state, nextId));
        store.syncPush(saved, {
            event_type: 'accessory',
            source: id,
            coins_delta: 0,
            xp_delta: 0,
            meta: { equipped_accessory: nextId }
        });
        render(saved);
        say(nextId ? 'Look at my new accessory!' : 'Accessory off!', idleSprite(saved));
    }

    function toggleDecor(id, placed) {
        const saved = store.save(window.PetState.toggleDecoration(store.load(), id, placed ? { hide: true } : { show: true }));
        store.syncPush(saved, {
            event_type: 'decoration',
            source: id,
            coins_delta: 0,
            xp_delta: 0,
            meta: { placed: !placed }
        });
        render(saved);
    }

    function openStory(id) {
        const story = window.PetState.storyById(id);
        if (!story) return;
        els.storyTitle.textContent = story.title;
        els.storyBody.textContent = story.body;
        els.storyOverlay.hidden = false;
        speak(story.body);
    }

    function claimQuests() {
        const result = window.PetState.claimDailyQuests(store.load());
        if (!result.ok) {
            const info = window.PetState.dailyQuestState(store.load());
            if (info.claimed) {
                say('You already collected today\'s quest bonus. Come back tomorrow!', idleSprite(store.load()));
                return;
            }
            const left = info.quests.filter((quest) => !info.done[quest.id]).length;
            say(`Finish ${left} more daily quest${left === 1 ? '' : 's'} to collect the bonus. Missing a day is okay!`, idleSprite(store.load()));
            return;
        }
        const saved = store.save(result.state);
        store.syncPush(saved, {
            event_type: 'daily_quests',
            source: 'quests',
            coins_delta: result.coins,
            xp_delta: result.xp,
            meta: { date: window.PetState.localDateKey() }
        });
        render(saved);
        say('Lovely day! Here is a small quest bonus.', SPRITES.excited);
    }

    function openRename() {
        els.overlay.hidden = false;
        els.renameInput.value = store.load().pet_name;
        els.renameInput.focus();
    }

    function closeRename() {
        els.overlay.hidden = true;
    }

    function saveRename(event) {
        event.preventDefault();
        const name = String(els.renameInput.value || '').trim().slice(0, 18) || 'Paco';
        persist((state) => { state.pet_name = name; }, {
            event_type: 'rename',
            source: 'pet',
            coins_delta: 0,
            xp_delta: 0,
            meta: { pet_name: name }
        }, `Hello! My name is ${name}.`, idleSprite(store.load()));
        closeRename();
    }

    function exportBackup() {
        const payload = window.PetState.backupPayload(store.load());
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const day = window.PetState.localDateKey();
        a.href = url;
        a.download = `paco-backup-${day}.json`;
        a.click();
        URL.revokeObjectURL(url);
        els.backupStatus.textContent = 'Backup downloaded.';
    }

    function closeReset() {
        if (els.resetOverlay) els.resetOverlay.hidden = true;
        if (els.resetNext) els.resetNext.hidden = false;
        if (els.resetConfirm) els.resetConfirm.hidden = true;
        if (els.resetTitle) els.resetTitle.textContent = "Reset Paco's progress?";
        if (els.resetCopy) els.resetCopy.textContent = 'This starts Paco again with 20 coins, Level 1, and an empty album.';
    }

    function openReset() {
        closeReset();
        if (els.resetOverlay) els.resetOverlay.hidden = false;
    }

    function armReset() {
        if (els.resetTitle) els.resetTitle.textContent = 'Please confirm reset';
        if (els.resetCopy) els.resetCopy.textContent = 'This cannot be undone. Tap Confirm Reset only if a grown-up wants to start again.';
        if (els.resetNext) els.resetNext.hidden = true;
        if (els.resetConfirm) els.resetConfirm.hidden = false;
    }

    async function confirmReset() {
        closeReset();
        const saved = await store.resetProgress();
        lastStats = null;
        render(saved);
        if (els.backupStatus) els.backupStatus.textContent = 'Paco is back to the beginning: 20 coins, Level 1.';
        say('All fresh! I am Paco, ready to play again.', idleSprite(saved));
    }

    function restoreBackup(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const parsed = JSON.parse(String(reader.result || ''));
                const result = window.PetState.validateBackup(parsed);
                if (!result.ok) {
                    els.backupStatus.textContent = result.error;
                    return;
                }
                const saved = store.save(result.state);
                store.syncPush(saved, {
                    event_type: 'restore',
                    source: 'parent',
                    coins_delta: 0,
                    xp_delta: 0,
                    meta: { schema: parsed.schema || 'may-paco-backup-v2' }
                });
                render(saved);
                els.backupStatus.textContent = 'Backup restored.';
                say(`Welcome back! I am ${saved.pet_name}.`, idleSprite(saved));
            } catch (_) {
                els.backupStatus.textContent = 'That file could not be read as JSON.';
            }
        };
        reader.readAsText(file);
    }

    function pointOnPaco(clientX, clientY) {
        if (!els.petHit || els.petHit.hidden) return false;
        const rect = els.petHit.getBoundingClientRect();
        return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    }

    function spawnRubFx(clientX, clientY) {
        if (!els.stage) return;
        const rect = els.stage.getBoundingClientRect();
        const left = `${Math.max(4, Math.min(92, ((clientX - rect.left) / rect.width) * 100))}%`;
        const top = `${Math.max(4, Math.min(92, ((clientY - rect.top) / rect.height) * 100))}%`;
        spawnParticle(Math.random() > 0.5 ? '💛' : '♪', left, top);
    }

    function startFoodDrag(food, event) {
        dragFood = {
            food,
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            moved: false
        };
        const ghost = document.createElement('div');
        ghost.className = 'food-ghost';
        ghost.id = 'food-ghost';
        ghost.textContent = window.PetState.foodById(food).emoji;
        ghost.style.left = `${event.clientX}px`;
        ghost.style.top = `${event.clientY}px`;
        document.body.appendChild(ghost);
    }

    function moveFoodDrag(event) {
        if (!dragFood || event.pointerId !== dragFood.pointerId) return;
        const dx = event.clientX - dragFood.startX;
        const dy = event.clientY - dragFood.startY;
        if (Math.hypot(dx, dy) > 8) dragFood.moved = true;
        const ghost = document.getElementById('food-ghost');
        if (ghost) {
            ghost.style.left = `${event.clientX}px`;
            ghost.style.top = `${event.clientY}px`;
        }
    }

    function endFoodDrag(event) {
        if (!dragFood || (event.pointerId != null && event.pointerId !== dragFood.pointerId)) return;
        const food = dragFood.food;
        const moved = dragFood.moved;
        const hit = pointOnPaco(event.clientX, event.clientY);
        dragFood = null;
        const ghost = document.getElementById('food-ghost');
        if (ghost) ghost.remove();
        if (moved && hit) feed(food);
        else if (!moved) feed(food);
    }

    function bindFoodItem(btn) {
        if (!btn) return;
        btn.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            btn.setPointerCapture(event.pointerId);
            startFoodDrag(btn.getAttribute('data-food'), event);
        });
        btn.addEventListener('pointermove', moveFoodDrag);
        btn.addEventListener('pointerup', endFoodDrag);
        btn.addEventListener('pointercancel', endFoodDrag);
    }

    function hopPaco(dir) {
        petX = Math.max(18, Math.min(82, petX + dir * 16));
        if (els.petHit) els.petHit.style.left = `${petX}%`;
        els.sprite.classList.remove('is-catching');
        void els.sprite.offsetWidth;
        els.sprite.classList.add('is-catching');
    }

    function hopToward(clientX) {
        if (!els.catchLayer) return;
        const rect = els.catchLayer.getBoundingClientRect();
        hopPaco(clientX < rect.left + rect.width / 2 ? -1 : 1);
    }

    function spawnCatchDrop() {
        if (!catchGame || !els.catchLayer) return;
        const drop = document.createElement('span');
        drop.className = 'catch-drop';
        drop.textContent = Math.random() > 0.45 ? '⭐' : '🍓';
        drop.style.left = `${12 + Math.random() * 76}%`;
        els.catchLayer.appendChild(drop);
        setTimeout(() => drop.remove(), 2800);
    }

    function tickCatchGame() {
        if (!catchGame || !els.stage || !els.petHit) return;
        const bird = els.petHit.getBoundingClientRect();
        els.catchLayer.querySelectorAll('.catch-drop').forEach((drop) => {
            const box = drop.getBoundingClientRect();
            const overlap = box.left < bird.right && box.right > bird.left && box.top < bird.bottom && box.bottom > bird.top;
            if (overlap) {
                drop.remove();
                catchGame.score += 1;
                if (els.catchScore) els.catchScore.textContent = `⭐ ${catchGame.score}`;
                playSfx('catch');
            }
        });
        const left = Math.max(0, Math.ceil((catchGame.endsAt - Date.now()) / 1000));
        if (els.catchScore) els.catchScore.textContent = `⭐ ${catchGame.score} · ${left}s`;
        if (Date.now() >= catchGame.endsAt) finishCatchGame(true);
    }

    function startCatchGame() {
        if (catchGame) return;
        catchGame = { score: 0, endsAt: Date.now() + 15000, spawn: null, tick: null, dragX: null, startX: null, startY: null, moved: false };
        petX = 50;
        if (els.catchLayer) els.catchLayer.hidden = false;
        if (els.stage) els.stage.classList.add('is-playing-game');
        if (els.catchScore) els.catchScore.textContent = '⭐ 0 · 15s';
        playSfx('chirp');
        say('Catch the stars and berries! Drag or tap left and right.', SPRITES.excited, 'is-playing');
        catchGame.spawn = setInterval(spawnCatchDrop, 700);
        catchGame.tick = setInterval(tickCatchGame, 80);
        spawnCatchDrop();
    }

    function stopCatchTimers() {
        if (!catchGame) return;
        clearInterval(catchGame.spawn);
        clearInterval(catchGame.tick);
    }

    function finishCatchGame(completed) {
        if (!catchGame) return;
        stopCatchTimers();
        const score = catchGame.score;
        catchGame = null;
        if (els.catchLayer) {
            els.catchLayer.hidden = true;
            els.catchLayer.querySelectorAll('.catch-drop').forEach((drop) => drop.remove());
        }
        if (els.stage) els.stage.classList.remove('is-playing-game');
        if (els.petHit) els.petHit.style.left = '50%';
        petX = 50;
        if (!completed) {
            say('Come back and play whenever you like!', idleSprite(store.load()));
            return;
        }
        const result = window.PetState.applyCare(store.load(), 'play');
        playSfx('melody');
        finishCare(result, 'play', 'catch');
        say(result.rewarded
            ? `You caught ${score} treats! Lovely hopping, May!`
            : `You caught ${score} treats! I am still happy to play with you!`, SPRITES.excited, 'is-playing');
    }

    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => showTab(btn.getAttribute('data-tab')));
    });
    document.getElementById('feed-btn').addEventListener('click', () => {
        if (window.PetState.isTraveling(store.load())) {
            if (els.foodTray) els.foodTray.hidden = true;
            say('Paco is flying right now…', idleSprite(store.load()));
            return;
        }
        if (!els.foodTray) return;
        els.foodTray.hidden = !els.foodTray.hidden;
    });
    document.querySelectorAll('.food-item').forEach(bindFoodItem);
    els.petTickle.addEventListener('click', () => petTickle(false));
    document.getElementById('toggle-hat').addEventListener('click', toggleHat);
    els.playBtn.addEventListener('click', play);
    document.getElementById('checkin-btn').addEventListener('click', checkIn);
    if (els.checkinPill) els.checkinPill.addEventListener('click', checkIn);
    document.getElementById('travel-quick').addEventListener('click', () => {
        showTab('travel');
        const state = store.load();
        if (window.PetState.isTraveling(state)) {
            say('Paco is flying right now…', idleSprite(state));
            return;
        }
        if (window.PetState.hasUnreadMail(state)) {
            say('Open the glowing mailbox first!', idleSprite(state));
            return;
        }
        if (window.PetState.canTravel(state)) sendTrip();
        else say('Collect 3 travel energy first!', idleSprite(state));
    });
    document.getElementById('pet-hit').addEventListener('click', () => {
        if (rubbed) {
            rubbed = false;
            return;
        }
        playSfx('chirp');
        if (sleepy) wakeUp();
        else petTickle(false);
    });
    if (els.petHit) {
        els.petHit.addEventListener('pointerdown', (event) => {
            rubStroke = 0;
            rubLast = { x: event.clientX, y: event.clientY };
            rubbed = false;
            try { els.petHit.setPointerCapture(event.pointerId); } catch (_) { /* optional */ }
        });
        const onRubMove = (event) => {
            if (!rubLast || catchGame) return;
            const dist = Math.hypot(event.clientX - rubLast.x, event.clientY - rubLast.y);
            rubStroke += dist;
            rubLast = { x: event.clientX, y: event.clientY };
            if (dist > 2) spawnRubFx(event.clientX, event.clientY);
            if (rubStroke > 36 && !rubbed) {
                rubbed = true;
                petTickle(true);
            }
        };
        els.petHit.addEventListener('pointermove', onRubMove);
        document.addEventListener('pointermove', onRubMove);
        els.petHit.addEventListener('pointerup', () => { rubLast = null; });
        document.addEventListener('pointerup', () => { rubLast = null; });
        els.petHit.addEventListener('pointercancel', () => { rubLast = null; });
    }
    if (els.catchLayer) {
        els.catchLayer.addEventListener('pointerdown', (event) => {
            if (!catchGame) return;
            if (event.target.closest('button')) return;
            catchGame.dragX = event.clientX;
            catchGame.startX = event.clientX;
            catchGame.startY = event.clientY;
            catchGame.moved = false;
        });
        els.catchLayer.addEventListener('pointermove', (event) => {
            if (!catchGame || catchGame.dragX == null) return;
            const dx = event.clientX - catchGame.dragX;
            const travel = Math.hypot(event.clientX - (catchGame.startX || event.clientX), event.clientY - (catchGame.startY || event.clientY));
            if (travel > 18) catchGame.moved = true;
            if (Math.abs(dx) > 18) {
                hopPaco(dx > 0 ? 1 : -1);
                catchGame.dragX = event.clientX;
                catchGame.moved = true;
            }
        });
        els.catchLayer.addEventListener('pointerup', (event) => {
            if (!catchGame) return;
            const dragged = catchGame.moved;
            catchGame.dragX = null;
            catchGame.moved = false;
            if (dragged || event.target.closest('button')) return;
            hopToward(event.clientX);
        });
    }
    if (els.gameExit) els.gameExit.addEventListener('click', () => finishCatchGame(false));
    if (els.gameLeft) els.gameLeft.addEventListener('click', () => hopPaco(-1));
    if (els.gameRight) els.gameRight.addEventListener('click', () => hopPaco(1));
    if (els.callHome) els.callHome.addEventListener('click', bringPacoHome);
    if (els.mailBox) els.mailBox.addEventListener('click', revealMailbox);
    if (els.packFly) els.packFly.addEventListener('click', flyAwayPacked);
    document.getElementById('pack-cancel') && document.getElementById('pack-cancel').addEventListener('click', closePackSheet);
    if (els.packOverlay) {
        els.packOverlay.addEventListener('click', (event) => {
            if (event.target === els.packOverlay) closePackSheet();
        });
    }
    document.getElementById('speech-tts').addEventListener('click', () => speak(els.bubble.textContent));
    document.getElementById('rename-btn').addEventListener('click', openRename);
    document.getElementById('rename-cancel').addEventListener('click', closeRename);
    els.renameForm.addEventListener('submit', saveRename);
    els.overlay.addEventListener('click', (event) => {
        if (event.target === els.overlay) closeRename();
    });
    els.mute.addEventListener('click', () => {
        store.setMuted(!store.isMuted());
        if (store.isMuted() && window.speechSynthesis) window.speechSynthesis.cancel();
        render();
    });
    document.getElementById('export-backup').addEventListener('click', exportBackup);
    if (els.resetBtn) els.resetBtn.addEventListener('click', openReset);
    if (els.resetCancel) els.resetCancel.addEventListener('click', closeReset);
    if (els.resetNext) els.resetNext.addEventListener('click', armReset);
    if (els.resetConfirm) els.resetConfirm.addEventListener('click', () => { confirmReset(); });
    if (els.resetOverlay) {
        els.resetOverlay.addEventListener('click', (event) => {
            if (event.target === els.resetOverlay) closeReset();
        });
    }
    document.getElementById('import-backup').addEventListener('change', (event) => {
        restoreBackup(event.target.files && event.target.files[0]);
        event.target.value = '';
    });
    els.tripBtn.addEventListener('click', sendTrip);
    document.getElementById('postcard-speak').addEventListener('click', () => speak(els.postcardStory.textContent));
    document.getElementById('postcard-close').addEventListener('click', () => { els.postcardOverlay.hidden = true; });
    document.getElementById('story-speak').addEventListener('click', () => speak(els.storyBody.textContent));
    document.getElementById('story-close').addEventListener('click', () => { els.storyOverlay.hidden = true; });
    els.checkoutForm.addEventListener('submit', submitCheckout);
    document.getElementById('checkout-skip').addEventListener('click', skipCheckout);
    document.getElementById('checkout-cancel').addEventListener('click', () => { els.checkoutOverlay.hidden = true; });
    els.questClaim.addEventListener('click', claimQuests);

    ['pointerdown', 'touchstart', 'click'].forEach((type) => {
        document.addEventListener(type, unlockAudio, { passive: true });
    });
    refreshVoices();
    if (window.speechSynthesis) {
        window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    }

    store.onChange(render);

    if (window.LearningShell) {
        window.LearningShell.init({
            title: store.load().pet_name,
            homeUrl: '../index.html'
        });
    }

    render();
    const boot = window.PetState.maybeArriveFromTrip(store.load());
    if (boot.arrived) welcomeHome(boot);
    else if (window.PetState.isTraveling(store.load())) scheduleAwayReturn();
    else if (sleepy) {
        say('I missed you! Tap me to wake up!', SPRITES.sleepy);
    } else {
        say(stageSpeech(store.load()), idleSprite(store.load()));
    }

    store.syncFromCloud().then((state) => {
        const arrived = window.PetState.maybeArriveFromTrip(state);
        if (arrived.arrived) {
            welcomeHome(arrived);
            return;
        }
        render(state, store.getStatus());
        sleepy = window.PetState.isSleepy(state);
        if (window.PetState.isTraveling(state)) scheduleAwayReturn();
        else if (sleepy) say('I missed you! Tap me to wake up!', SPRITES.sleepy);
        syncIdlePose();
    });

    scheduleIdle();
    syncIdlePose();

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            store.syncFromCloud().then((state) => {
                const arrived = window.PetState.maybeArriveFromTrip(state);
                if (arrived.arrived) welcomeHome(arrived);
                else {
                    render(state, store.getStatus());
                    if (window.PetState.isTraveling(state)) scheduleAwayReturn();
                }
            });
        }
    });

    SCENE_ASSETS.forEach((src) => {
        const img = new Image();
        img.src = src;
    });
})();
