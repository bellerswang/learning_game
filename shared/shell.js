(function (root) {
    'use strict';

    const DEFAULT_HOME = '../../index.html';

    function resolveBackAction(options) {
        const opts = options || {};
        if (opts.playing) return { type: 'picker' };
        return { type: 'home', url: opts.homeUrl || DEFAULT_HOME };
    }

    function $(id) {
        return typeof document === 'undefined' ? null : document.getElementById(id);
    }

    const state = {
        homeUrl: DEFAULT_HOME,
        playing: false,
        onPicker: null
    };

    function setTitle(text) {
        const el = $('shell-title');
        if (el && text) el.textContent = text;
    }

    function setProgress(text) {
        const el = $('shell-progress');
        if (!el) return;
        el.textContent = text || '';
        el.hidden = !text;
    }

    function setPlaying(playing) {
        state.playing = Boolean(playing);
    }

    function goBack() {
        const action = resolveBackAction({ playing: state.playing, homeUrl: state.homeUrl });
        if (action.type === 'picker') {
            if (typeof state.onPicker === 'function') state.onPicker();
            return action;
        }
        if (typeof window !== 'undefined') window.location.href = action.url;
        return action;
    }

    function init(options) {
        const opts = options || {};
        state.homeUrl = opts.homeUrl || DEFAULT_HOME;
        state.onPicker = typeof opts.onPicker === 'function' ? opts.onPicker : null;
        state.playing = Boolean(opts.playing);

        if (opts.title) setTitle(opts.title);
        if (opts.progress) setProgress(opts.progress);

        const back = $('shell-back');
        if (back) {
            back.hidden = opts.showBack === false;
            back.addEventListener('click', goBack);
        }
        return api;
    }

    const api = {
        resolveBackAction,
        init,
        setTitle,
        setProgress,
        setPlaying,
        goBack
    };

    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    }
    root.LearningShell = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
