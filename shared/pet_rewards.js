(function (root) {
    'use strict';

    const PetState = root.PetState || (typeof require === 'function' ? require('./pet_state.js') : null);
    const ROUND_COINS = 10;
    let store = null;
    let toastTimer = null;

    function getStore() {
        if (!store && PetState) store = PetState.createPetStore();
        return store;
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

        const state = petStore.load();
        state.coins += amount;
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
        return awardCoins({
            amount: ROUND_COINS,
            source: source || 'game',
            label: label || 'Great work'
        });
    }

    const api = {
        ROUND_COINS,
        awardCoins,
        awardRound,
        showToast,
        getStore
    };

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    root.PetRewards = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
