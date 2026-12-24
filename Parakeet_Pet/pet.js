(function () {
    'use strict';

    const SPRITES = {
        happy: 'assets/happy.webp',
        eating: 'assets/eating.webp',
        sleepy: 'assets/sleepy.webp',
        hat: 'assets/hat.webp',
        excited: 'assets/excited.webp'
    };

    const store = window.PetState.createPetStore();
    const els = {
        name: document.getElementById('pet-name'),
        title: document.getElementById('shell-title'),
        level: document.getElementById('stat-level'),
        xp: document.getElementById('stat-xp'),
        xpFill: document.getElementById('xp-fill'),
        happy: document.getElementById('stat-happy'),
        coins: document.getElementById('stat-coins'),
        sync: document.getElementById('sync-pill'),
        sprite: document.getElementById('pet-sprite'),
        bubble: document.getElementById('speech-bubble'),
        mute: document.getElementById('mute-toggle'),
        checkin: document.getElementById('checkin-btn'),
        hat: document.getElementById('toggle-hat'),
        overlay: document.getElementById('rename-overlay'),
        renameForm: document.getElementById('rename-form'),
        renameInput: document.getElementById('rename-input'),
        backupStatus: document.getElementById('backup-status')
    };

    let sleepy = false;
    let spriteTimer = null;
    let busy = false;

    function speak(text) {
        if (store.isMuted() || !text) return;
        try {
            if (!('speechSynthesis' in window)) return;
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-GB';
            utter.rate = 0.88;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utter);
        } catch (_) { /* Voice is optional */ }
    }

    function idleSprite(state) {
        if (sleepy) return SPRITES.sleepy;
        return state.wearing_hat ? SPRITES.hat : SPRITES.happy;
    }

    function setSprite(src) {
        els.sprite.src = src;
        els.sprite.classList.remove('is-bouncing');
        void els.sprite.offsetWidth;
        els.sprite.classList.add('is-bouncing');
    }

    function say(text, sprite) {
        els.bubble.textContent = text;
        if (sprite) setSprite(sprite);
        speak(text);
        clearTimeout(spriteTimer);
        spriteTimer = setTimeout(() => {
            els.sprite.src = idleSprite(store.load());
        }, 2600);
    }

    function render(state, status) {
        const current = state || store.load();
        sleepy = window.PetState.isSleepy(current);
        els.name.textContent = current.pet_name;
        els.title.textContent = current.pet_name;
        els.level.textContent = `Level ${current.intimacy_level}`;
        const into = window.PetState.xpIntoLevel(current.intimacy_xp);
        els.xp.textContent = `${into} / ${window.PetState.XP_PER_LEVEL} XP`;
        els.xpFill.style.width = `${Math.round(window.PetState.xpProgress(current.intimacy_xp) * 100)}%`;
        els.happy.textContent = String(current.happiness);
        els.coins.textContent = String(current.coins);
        els.hat.textContent = current.wearing_hat ? '🎩 Take Hat Off' : '🎩 Mosaic Hat';
        const canCheck = window.PetState.canCheckIn(current);
        els.checkin.disabled = !canCheck;
        els.checkin.textContent = canCheck ? '🌞 Daily Check-in · +15 coins' : '🌞 Checked in today';
        const sync = status || store.getStatus();
        els.sync.textContent = sync === 'synced' ? '☁️ Synced' : sync === 'syncing' ? '☁️ Syncing…' : '📱 Offline saved';
        els.mute.setAttribute('aria-pressed', String(store.isMuted()));
        els.mute.textContent = store.isMuted() ? 'Sound off' : 'Sound on';
        if (!busy) els.sprite.src = idleSprite(current);
        if (sleepy && !busy) {
            els.bubble.textContent = 'I missed you! Tap me to wake up!';
        }
    }

    function persist(mutator, event, speech, sprite) {
        const state = store.load();
        mutator(state);
        state.happiness = Math.min(100, state.happiness);
        state.intimacy_level = window.PetState.levelFromXp(state.intimacy_xp);
        const saved = store.save(state);
        store.syncPush(saved, event);
        render(saved);
        if (speech) {
            busy = true;
            say(speech, sprite);
            setTimeout(() => { busy = false; }, 2600);
        }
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
            meta: {}
        }, 'Good morning! I am so glad you are here.', SPRITES.excited);
    }

    function guardAwake() {
        if (!sleepy) return true;
        wakeUp();
        return false;
    }

    function feed(kind) {
        if (!guardAwake()) return;
        const state = store.load();
        if (state.coins < window.PetState.FEED_COST) {
            say('Let us play a learning game to earn more coins. You can still pet me or play!', idleSprite(state));
            return;
        }
        persist((next) => {
            next.coins -= window.PetState.FEED_COST;
            next.happiness = Math.min(100, next.happiness + (kind === 'apple' ? 12 : 10));
            next.intimacy_xp += 5;
        }, {
            event_type: 'feed',
            source: kind,
            coins_delta: -window.PetState.FEED_COST,
            xp_delta: 5,
            meta: { food: kind }
        }, kind === 'apple' ? 'Yum! This apple is crunchy and sweet.' : 'Thank you! Seeds are my favourite snack.', SPRITES.eating);
    }

    function petTickle() {
        if (!guardAwake()) return;
        persist((state) => {
            state.happiness = Math.min(100, state.happiness + 8);
            state.intimacy_xp += 4;
        }, {
            event_type: 'pet',
            source: 'tickle',
            coins_delta: 0,
            xp_delta: 4,
            meta: {}
        }, 'That tickles! I feel so happy.', SPRITES.happy);
    }

    function play() {
        if (!guardAwake()) return;
        persist((state) => {
            state.happiness = Math.min(100, state.happiness + 10);
            state.intimacy_xp += 6;
        }, {
            event_type: 'play',
            source: 'pet',
            coins_delta: 0,
            xp_delta: 6,
            meta: {}
        }, 'Let us fly around the balcony!', SPRITES.excited);
    }

    function toggleHat() {
        if (!guardAwake()) return;
        const wearing = !store.load().wearing_hat;
        persist((state) => {
            state.wearing_hat = wearing;
            state.happiness = Math.min(100, state.happiness + 3);
            state.intimacy_xp += 2;
        }, {
            event_type: 'hat',
            source: 'barcelona_hat',
            coins_delta: 0,
            xp_delta: 2,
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
            meta: { date: window.PetState.localDateKey() }
        }, 'Welcome back! Here are today\'s coins.', SPRITES.excited);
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
                    meta: { schema: 'may-paco-backup-v1' }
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

    document.getElementById('feed-apple').addEventListener('click', () => feed('apple'));
    document.getElementById('feed-seeds').addEventListener('click', () => feed('seeds'));
    document.getElementById('pet-tickle').addEventListener('click', petTickle);
    document.getElementById('toggle-hat').addEventListener('click', toggleHat);
    document.getElementById('play-btn').addEventListener('click', play);
    document.getElementById('checkin-btn').addEventListener('click', checkIn);
    document.getElementById('pet-hit').addEventListener('click', () => {
        if (sleepy) wakeUp();
        else petTickle();
    });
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
    document.getElementById('import-backup').addEventListener('change', (event) => {
        restoreBackup(event.target.files && event.target.files[0]);
        event.target.value = '';
    });

    store.onChange(render);

    if (window.LearningShell) {
        window.LearningShell.init({
            title: store.load().pet_name,
            homeUrl: '../index.html'
        });
    }

    render();
    if (sleepy) {
        say('I missed you! Tap me to wake up!', SPRITES.sleepy);
    } else {
        say(`Hello! I am ${store.load().pet_name}. Come and play on the balcony.`, idleSprite(store.load()));
    }

    store.syncFromCloud().then((state) => {
        render(state, store.getStatus());
        sleepy = window.PetState.isSleepy(state);
        if (sleepy) say('I missed you! Tap me to wake up!', SPRITES.sleepy);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) store.syncFromCloud().then((state) => render(state, store.getStatus()));
    });
})();
