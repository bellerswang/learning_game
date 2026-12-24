(function (root) {
    'use strict';

    const PetState = root.PetState || (typeof require === 'function' ? require('./pet_state.js') : null);
    const ROUND_COINS = 10;
    const ROUND_ENERGY = 1;
    const ROUND_XP = 15;
    let store = null;
    let toastTimer = null;

    const CURIOUS_SOURCES = ['word-match', 'word_match', 'sentence-lab', 'sentence_lab', 'facts-portal', 'facts_portal'];
    const CLEVER_SOURCES = ['smart-blocks', 'smart_blocks', 'money-shop', 'money_shop', 'time-monster', 'time_monster'];

    function getStore() {
        if (!store && PetState) store = PetState.createPetStore();
        return store;
    }

    function setStore(next) {
        store = next || null;
        return store;
    }

    function traitForSource(source) {
        const key = String(source || '').toLowerCase();
        if (CURIOUS_SOURCES.includes(key)) return 'curious';
        if (CLEVER_SOURCES.includes(key)) return 'clever';
        return null;
    }

    function ensureToastStyles() {
        if (typeof document === 'undefined') return;
        if (document.getElementById('pet-reward-style')) return;
        const style = document.createElement('style');
        style.id = 'pet-reward-style';
        style.textContent = `
            #pet-reward-toast {
                position: fixed;
                left: 50%;
                bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
                transform: translateX(-50%) translateY(120%);
                z-index: 40;
                max-width: min(92vw, 22rem);
                padding: 0.7rem 1rem;
                border-radius: 999px;
                background: #253443;
                color: #fffefa;
                font: 700 1rem/1.3 "Fredoka", "PingFang SC", sans-serif;
                box-shadow: 0 10px 28px rgba(37, 52, 67, 0.18);
                opacity: 0;
                pointer-events: none;
                transition: transform 0.28s ease, opacity 0.28s ease;
            }
            #pet-reward-toast.is-visible {
                transform: translateX(-50%) translateY(0);
                opacity: 1;
            }
        `;
        document.head.appendChild(style);
    }

    function showToast(message) {
        if (typeof document === 'undefined' || !message) return;
        ensureToastStyles();
        let toast = document.getElementById('pet-reward-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'pet-reward-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
    }

    function awardCoins(options) {
        const opts = options || {};
        const amount = Math.max(0, Math.floor(Number(opts.amount) || 0));
        const petStore = getStore();
        if (!petStore || !amount) return petStore ? petStore.load() : null;

        let state = petStore.load();
        state.coins += amount;
        if (PetState && PetState.isTraveling && PetState.isTraveling(state)) {
            const home = PetState.arriveFromTrip(state);
            if (home && home.ok) state = home.state;
        }
        const saved = petStore.save(state);
        const label = opts.label ? ` · ${opts.label}` : '';
        showToast(`🦜 +${amount} coins for Paco!${label}`);
        petStore.syncPush(saved, {
            event_type: 'award_coins',
            source: opts.source || 'game',
            coins_delta: amount,
            xp_delta: 0,
            meta: { label: opts.label || '' }
        });
        return saved;
    }

    function awardRound(source, label) {
        const petStore = getStore();
        if (!petStore || !PetState) return petStore ? petStore.load() : null;
        let state = petStore.load();
        state.coins += ROUND_COINS;
        state.travel_energy = Math.max(0, (state.travel_energy || 0) + ROUND_ENERGY);
        state.intimacy_xp = Math.max(0, (state.intimacy_xp || 0) + ROUND_XP);
        state.intimacy_level = PetState.levelFromXp(state.intimacy_xp);
        const trait = traitForSource(source);
        if (trait) state.traits[trait] = (state.traits[trait] || 0) + 1;
        state = PetState.markDailyQuest(state, 'learn');
        if (PetState.isTraveling && PetState.isTraveling(state)) {
            const home = PetState.arriveFromTrip(state);
            if (home && home.ok) state = home.state;
        }
        const saved = petStore.save(state);
        const nice = label ? ` · ${label}` : '';
        showToast(`🦜 +${ROUND_COINS} coins for Paco! +1 Travel Energy · +${ROUND_XP} XP${nice}`);
        petStore.syncPush(saved, {
            event_type: 'award_round',
            source: source || 'game',
            coins_delta: ROUND_COINS,
            xp_delta: ROUND_XP,
            meta: { label: label || '', travel_energy: ROUND_ENERGY, trait: trait || '' }
        });
        return saved;
    }

    const api = {
        ROUND_COINS,
        ROUND_ENERGY,
        ROUND_XP,
        awardCoins,
        awardRound,
        showToast,
        getStore,
        setStore,
        traitForSource
    };

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    root.PetRewards = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
