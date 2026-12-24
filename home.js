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

    if (typeof APP_CONFIG === 'undefined' || !APP_CONFIG.modules) return;
    for (const [moduleId, isEnabled] of Object.entries(APP_CONFIG.modules)) {
        if (isEnabled === false) {
            const el = document.querySelector(`[data-module="${moduleId}"]`);
            if (el) el.style.display = 'none';
        }
    }
});
