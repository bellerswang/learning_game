document.addEventListener('DOMContentLoaded', () => {
    if (window.LearningShell) {
        window.LearningShell.init({
            title: 'Magic Learning Toolbox',
            showBack: false,
            homeUrl: 'index.html'
        });
    }

    const overlay = document.getElementById('parent-overlay');
    const openBtn = document.getElementById('parent-open');
    const closeBtn = document.getElementById('parent-close');

    function setOpen(open) {
        overlay.hidden = !open;
        if (open) closeBtn.focus();
        else if (openBtn) openBtn.focus();
    }

    openBtn.addEventListener('click', () => setOpen(true));
    closeBtn.addEventListener('click', () => setOpen(false));
    overlay.addEventListener('click', (event) => {
        if (event.target === overlay) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !overlay.hidden) setOpen(false);
    });

    document.getElementById('update-app').addEventListener('click', async () => {
        try {
            if (window.caches) {
                const keys = await caches.keys();
                await Promise.all(keys.map((key) => caches.delete(key)));
            }
            if (navigator.serviceWorker) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((reg) => reg.unregister()));
            }
        } catch (_) { /* refresh anyway */ }
        window.location.reload();
    });

    renderPacoWidget();
    window.addEventListener('storage', renderPacoWidget);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) renderPacoWidget();
    });

    if (typeof APP_CONFIG === 'undefined' || !APP_CONFIG.modules) return;
    for (const [moduleId, isEnabled] of Object.entries(APP_CONFIG.modules)) {
        if (isEnabled === false) {
            const el = document.querySelector(`[data-module="${moduleId}"]`);
            if (el) el.style.display = 'none';
        }
    }
});

function renderPacoWidget() {
    const widget = document.getElementById('paco-widget');
    if (!widget || !window.PetState) return;
    const store = window.PetRewards && window.PetRewards.getStore
        ? window.PetRewards.getStore()
        : window.PetState.createPetStore();
    let state = store.load();
    const arrived = window.PetState.maybeArriveFromTrip(state);
    if (arrived.arrived) {
        state = store.save(arrived.state);
    }
    const view = window.PetState.companionView(state);
    const sprite = document.getElementById('paco-widget-sprite');
    const name = document.getElementById('paco-widget-name');
    const coins = document.getElementById('paco-widget-coins');
    const energy = document.getElementById('paco-widget-energy');
    const status = document.getElementById('paco-widget-status');
    const beret = document.getElementById('paco-widget-beret');
    const flight = document.getElementById('paco-widget-flight');
    const mail = document.getElementById('paco-widget-mail');
    if (sprite) {
        sprite.src = view.spriteSrc;
        sprite.alt = `${view.name} the Barcelona monk parakeet`;
    }
    if (name) name.textContent = view.name;
    if (coins) coins.textContent = `🪙 ${view.coins}`;
    if (energy) energy.textContent = `⚡ ${view.energyLabel}`;
    if (beret) beret.hidden = !view.wearingBeret || view.traveling || view.sleepy;
    if (flight) flight.hidden = !view.traveling;
    if (mail) mail.hidden = !view.unreadMail;
    if (status) {
        status.textContent = view.unreadMail
            ? 'New Postcard! Open Paco\'s balcony.'
            : view.traveling
                ? `Paco is flying to ${view.cityTitle}!`
                : view.sleepy
                    ? 'Paco is sleepy. Come and say hello.'
                    : 'Visit May\'s monk parakeet, feed snacks, and play.';
    }
}
